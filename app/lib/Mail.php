<?php
namespace XMail;

/** Mailbox operations used by the API. */
final class Mail
{
    private ?array $folders = null;
    private const HDR = 'BODY.PEEK[HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID REFERENCES IN-REPLY-TO LIST-UNSUBSCRIBE)]';
    public const BACK = '$XMailBack';
    public const DONE = '$XMailSorted';
    public const IMPORTANT = '$Important';
    /** Inbox tabs. A message without any of these keywords is Primary. */
    public const CATS = ['promotions' => '$XPromotions', 'social' => '$XSocial', 'updates' => '$XUpdates', 'forums' => '$XForums'];
    private const NAMES = [
        'drafts' => ['drafts', 'draft'], 'sent' => ['sent', 'sent items', 'sent messages', 'sent mail'],
        'trash' => ['trash', 'deleted items', 'deleted messages', 'bin'], 'junk' => ['spam', 'junk', 'junk e-mail', 'bulk mail'],
        'archive' => ['archive', 'archives'], 'snoozed' => ['snoozed'], 'scheduled' => ['scheduled'],
    ];
    private const CREATE = ['drafts' => 'Drafts', 'sent' => 'Sent', 'trash' => 'Trash', 'junk' => 'spam', 'archive' => 'Archive', 'snoozed' => 'Snoozed', 'scheduled' => 'Scheduled'];

    public function __construct(public Imap $imap, private Store $store) {}

    // ---- folders ----

    public function folders(bool $fresh = false): array
    {
        if ($this->folders !== null && !$fresh) return $this->folders;
        $f = $this->imap->folders();
        $role = ['INBOX' => 'inbox'];
        $byName = [];
        foreach ($f as $id => $x) {
            $p = explode($x['sep'] ?: '.', (string)$id);
            // Only top-level folders (below the INBOX prefix, if any) can be special folders.
            if (count($p) === 1 || (count($p) === 2 && strtoupper($p[0]) === 'INBOX')) $byName[strtolower(self::dec(end($p)))] = $id;
        }
        foreach (self::NAMES as $r => $names) {
            $hit = null;
            // cPanel delivers spam to a folder named "spam", so a matching name wins for junk.
            if ($r !== 'junk') foreach ($f as $id => $x) if (in_array('\\' . $r, $x['flags'], true) && !isset($role[$id])) { $hit = $id; break; }
            if ($hit === null) foreach ($names as $n) if (isset($byName[$n]) && !isset($role[$byName[$n]])) { $hit = $byName[$n]; break; }
            if ($hit === null && $r === 'junk') foreach ($f as $id => $x) if (in_array('\\junk', $x['flags'], true)) { $hit = $id; break; }
            if ($hit !== null) $role[$hit] = $r;
        }
        $out = [];
        foreach ($f as $id => $x) {
            $p = explode($x['sep'] ?: '.', (string)$id);
            if (count($p) > 1 && strtoupper($p[0]) === 'INBOX') array_shift($p);
            $x['role'] = $role[$id] ?? '';
            $x['name'] = $x['role'] === 'inbox' ? 'Inbox' : implode('/', array_map([self::class, 'dec'], $p));
            unset($x['flags']);
            $out[(string)$id] = $x;
        }
        return $this->folders = $out;
    }

    private static function dec(string $s): string { return (string)mb_convert_encoding($s, 'UTF-8', 'UTF7-IMAP'); }

    public function role(string $role, bool $create = true): ?string
    {
        foreach ($this->folders() as $id => $x) if ($x['role'] === $role) return (string)$id;
        return $create ? $this->create(self::CREATE[$role] ?? throw new \RuntimeException('Unknown folder')) : null;
    }

    public function folderId(string $id): string
    {
        if (!isset($this->folders()[$id])) throw new \RuntimeException('This folder no longer exists');
        return $id;
    }

    public function create(string $name): string
    {
        $all = $this->folders();
        $sep = $all['INBOX']['sep'] ?? '.';
        $pre = false;
        foreach ($all as $id => $x) if (stripos((string)$id, 'INBOX' . $sep) === 0) $pre = true;
        $parts = array_filter(array_map('trim', explode('/', $name)), 'strlen');
        foreach ($parts as $p) if (mb_strlen($p) > 80 || preg_match('/[\x00-\x1f%*"\\\\]/', $p) || strpos($p, $sep) !== false) throw new \RuntimeException("Folder names cannot contain \" % * \\ or $sep");
        if (!$parts) throw new \RuntimeException('Enter a folder name');
        $path = implode($sep, array_map(fn($p) => mb_convert_encoding($p, 'UTF7-IMAP', 'UTF-8'), $parts));
        $try = $pre || count($all) > 1 ? [$pre ? "INBOX$sep$path" : $path] : [$path, "INBOX$sep$path"];
        foreach ($try as $i => $id) {
            try { $this->imap->cmd(['CREATE ', $this->imap->str($id)]); break; }
            catch (ImapError $e) { if ($i === count($try) - 1) throw $e; }
        }
        try { $this->imap->cmd(['SUBSCRIBE ', $this->imap->str($id)]); } catch (ImapError $e) {}
        $this->folders = null;
        return $id;
    }

    private function userFolder(string $id): string
    {
        if ($this->folders()[$this->folderId($id)]['role'] !== '') throw new \RuntimeException('System folders cannot be changed');
        return $id;
    }

    public function rename(string $id, string $name): void
    {
        $x = $this->folders()[$this->userFolder($id)];
        $name = trim($name);
        if ($name === '' || preg_match('/[\x00-\x1f%*"\\\\\/]/', $name) || strpos($name, $x['sep']) !== false) throw new \RuntimeException('This name cannot be used');
        $p = explode($x['sep'], $id); $p[count($p) - 1] = mb_convert_encoding($name, 'UTF7-IMAP', 'UTF-8');
        $new = implode($x['sep'], $p);
        $this->imap->cmd(['RENAME ', $this->imap->str($id), ' ', $this->imap->str($new)]);
        try { $this->imap->cmd(['UNSUBSCRIBE ', $this->imap->str($id)]); $this->imap->cmd(['SUBSCRIBE ', $this->imap->str($new)]); } catch (ImapError $e) {}
        $this->folders = null;
    }

    public function remove(string $id): void
    {
        $x = $this->folders()[$this->userFolder($id)];
        if ($x['total'] > 0) {
            $this->imap->select($id);
            $u = $this->imap->search(['ALL']);
            if ($u) $this->imap->move($u, $this->role('trash'));
        }
        $this->imap->cmd(['CLOSE']); $this->imap->selected = null;
        $this->imap->cmd(['DELETE ', $this->imap->str($id)]);
        try { $this->imap->cmd(['UNSUBSCRIBE ', $this->imap->str($id)]); } catch (ImapError $e) {}
        $this->folders = null;
    }

    // ---- search ----

    /** Translate a Gmail-style query. Returns [criteria, folder|null, wants spam/trash]. */
    public function query(string $q, array $labels): array
    {
        $c = []; $folder = null; $any = false;
        preg_match_all('/(-?)(?:([a-z_]+):)?(?:"([^"]*)"|(\S+))/iu', $q, $m, PREG_SET_ORDER | PREG_UNMATCHED_AS_NULL);
        $s = fn($v) => $this->imap->str($v);
        $size = function ($v) { return preg_match('/^(\d+)([kmg]?)b?$/i', $v, $x) ? (int)$x[1] * ['' => 1, 'k' => 1024, 'm' => 1048576, 'g' => 1073741824][strtolower($x[2])] : 0; };
        $date = function ($v) { $t = strtotime(str_replace('/', '-', $v)); return $t ? date('d-M-Y', $t) : null; };
        $age = function ($v) { return preg_match('/^(\d+)([dwmy])$/i', $v, $x) ? date('d-M-Y', strtotime("-{$x[1]} " . ['d' => 'days', 'w' => 'weeks', 'm' => 'months', 'y' => 'years'][strtolower($x[2])])) : null; };
        foreach ($m as $t) {
            $op = strtolower((string)$t[2]); $v = trim((string)($t[3] ?? $t[4])); $k = null;
            if ($v === '') continue;
            switch ($op) {
                case 'from': $k = ['FROM ', $s($v)]; break;
                case 'to': $k = ['OR TO ', $s($v), ' CC ', $s($v)]; break;
                case 'cc': $k = ['CC ', $s($v)]; break;
                case 'bcc': $k = ['BCC ', $s($v)]; break;
                case 'subject': $k = ['SUBJECT ', $s($v)]; break;
                case 'filename': $k = ['OR HEADER Content-Type ', $s($v), ' BODY ', $s($v)]; break;
                case 'larger': $k = ['LARGER ' . $size($v)]; break;
                case 'smaller': $k = ['SMALLER ' . $size($v)]; break;
                case 'after': case 'newer': if ($d = $date($v)) $k = ["SINCE $d"]; break;
                case 'before': case 'older': if ($d = $date($v)) $k = ["BEFORE $d"]; break;
                case 'newer_than': if ($d = $age($v)) $k = ["SINCE $d"]; break;
                case 'older_than': if ($d = $age($v)) $k = ["BEFORE $d"]; break;
                case 'has': if (strtolower($v) === 'attachment') $k = ['OR KEYWORD $HasAttachment HEADER Content-Type "multipart/mixed"']; break;
                case 'is':
                    $k = ['unread' => ['UNSEEN'], 'read' => ['SEEN'], 'starred' => ['FLAGGED'], 'answered' => ['ANSWERED'], 'important' => ['KEYWORD ' . self::IMPORTANT]][strtolower($v)] ?? null; break;
                case 'category':
                    $v = strtolower($v);
                    $k = $v === 'primary' ? [implode(' ', array_map(fn($x) => "UNKEYWORD $x", self::CATS))] : ['KEYWORD ' . (self::CATS[$v] ?? 'xl_none')]; break;
                case 'label':
                    foreach ($labels as $l) if (mb_strtolower($l['name']) === mb_strtolower($v)) $k = ['KEYWORD ' . $l['id']];
                    if ($k) break; // otherwise treat it as a folder name
                case 'in':
                    if (strtolower($v) === 'anywhere') { $any = true; continue 2; }
                    foreach ($this->folders() as $id => $x) {
                        if (mb_strtolower($x['name']) === mb_strtolower($v) || $x['role'] === strtolower($v === 'spam' ? 'junk' : $v)) $folder = (string)$id;
                    }
                    if ($folder === null) $k = ['UID 1:1 UID 2:2']; // matches nothing
                    if ($k === null) continue 2;
                    break;
                case '': $k = ['TEXT ', $s($v)]; break;
                default: $k = ['TEXT ', $s("$op:$v")];
            }
            if ($k === null) continue;
            if ($c) $c[] = ' ';
            if ($t[1] === '-') $c[] = 'NOT ';
            $c[] = '('; array_push($c, ...$k); $c[] = ')';
        }
        return [$c ?: ['ALL'], $folder, $any];
    }

    public function listFolder(string $folder, array $crit, int $page, int $size, bool $flat = false, array $sec = []): array
    {
        $b = $this->imap->select($this->folderId($folder), true);
        if (!$b['exists']) return ['rows' => [], 'total' => 0];
        $role = $this->folders()[$folder]['role'];
        $flat = $flat || in_array($role, ['drafts', 'scheduled'], true);
        $th = $flat ? array_map(fn($u) => [$u], $this->imap->search($crit)) : $this->imap->threads($crit);
        // Order by arrival time, which survives a move and its undo. UIDs do not.
        if (($order = $this->imap->newest($crit)) !== null) {
            $rank = array_flip($order); $best = [];
            foreach ($th as $k => $t) { $r = PHP_INT_MAX; foreach ($t as $u) $r = min($r, $rank[$u] ?? PHP_INT_MAX); $best[$k] = $r; }
            // Mail back from snooze stays on top until it is read.
            if ($role === 'inbox') {
                $top = array_flip($this->imap->search(['KEYWORD ' . self::BACK . ' UNSEEN']));
                if ($top) foreach ($th as $k => $t) if (array_intersect_key(array_flip($t), $top)) $best[$k] = -1;
            }
            asort($best); $sorted = [];
            foreach ($best as $k => $_) $sorted[] = $th[$k];
            $th = $sorted;
        } else usort($th, fn($a, $b) => end($b) <=> end($a));
        $total = count($th); $gr = []; $secs = [];
        if ($sec) { // "Unread first" and the other inbox types: matching conversations move to the top, order inside a group stays
            $sets = array_map(fn($c) => array_flip($this->imap->search([$c])), $sec); $g = array_fill(0, count($sec) + 1, []);
            foreach ($th as $t) { $n = count($sec); $k = array_flip($t); foreach ($sets as $x => $set) if (array_intersect_key($k, $set)) { $n = $x; break; } $g[$n][] = $t; }
            $th = array_merge(...$g); $secs = array_map('count', $g);
            foreach ($g as $n => $l) foreach ($l as $t) $gr[end($t)] = $n;
        }
        $th = array_slice($th, $page * $size, $size);
        $uids = [];
        foreach ($th as &$t) { $t = array_slice($t, -60); array_push($uids, ...$t); }
        unset($t);
        $meta = $this->meta($folder, $uids);
        $rows = [];
        foreach ($th as $t) if ($r = $this->row($folder, $t, $meta, $role)) $rows[] = $r + ($gr ? ['g' => $gr[end($t)]] : []);
        return ['rows' => $rows, 'total' => $total] + ($secs ? ['secs' => $secs] : []);
    }

    /** Unread count and newest unread message for each category tab. */
    public function tabs(array $on): array
    {
        $this->imap->select('INBOX', true); $out = []; $last = [];
        foreach ($on as $k => $w) { $u = $this->imap->search(["UNSEEN KEYWORD $w"]); $out[$k] = ['n' => count($u), 't' => '']; if ($u) $last[max($u)] = $k; }
        foreach ($last ? $this->imap->fetch(array_keys($last), 'UID BODY.PEEK[HEADER.FIELDS (FROM SUBJECT)]') : [] as $uid => $r) if (isset($last[$uid])) {
            $h = Mime::parseHeaders((string)($r['BODY[HEADER.FIELDS]'] ?? '')); $a = Mime::addresses($h['from'][0] ?? '')[0] ?? ['n' => '', 'a' => ''];
            $out[$last[$uid]]['t'] = mb_substr(($a['n'] ?: $a['a']) . ' — ' . Mime::header($h['subject'][0] ?? ''), 0, 90);
        }
        return $out;
    }

    /** Facts our own mail server recorded on arrival. Lines a sender could have written are ignored. */
    private static function trust(string $raw, array $h): array
    {
        $rc = $h['received'] ?? []; while ($rc && preg_match('/\bwith LMTP/i', $rc[0])) array_shift($rc);
        $top = preg_split('/^Received:/mi', $raw, 2)[0]; $s = '';
        if (!empty($h['received']) && preg_match('/\bdkim=pass\b[^;]*?header\.(?:d=|i=[^@\s;]*@)([a-z0-9.-]+)/is', $top, $m)) $s = strtolower($m[1]);
        $by = preg_match('/@([a-z0-9.-]+)>?\s*$/i', $h['return-path'][0] ?? '', $m) ? strtolower($m[1]) : '';
        return ['tls' => $rc && preg_match('/\bwith (?:utf8)?e?smtps|\bTLS/i', $rc[0]) === 1, 'signed' => $s, 'by' => $by, 'list' => mb_substr(Mime::header($h['list-id'][0] ?? ''), 0, 200)];
    }

    /** Search several folders and merge by date. */
    public function listAll(array $crit, int $page, int $size, bool $any = false): array
    {
        $hits = []; $total = 0; $need = ($page + 1) * $size;
        foreach ($this->folders() as $id => $x) {
            if (!$x['sel'] || !$x['total'] || (!$any && in_array($x['role'], ['trash', 'junk'], true))) continue;
            $this->imap->select((string)$id, true);
            $u = $this->imap->search($crit);
            if (!$u) continue;
            $total += count($u); sort($u);
            foreach ($this->imap->fetch(array_slice($u, -$need), 'UID INTERNALDATE') as $uid => $d) $hits[] = [strtotime((string)$d['INTERNALDATE']) ?: 0, (string)$id, $uid];
        }
        usort($hits, fn($a, $b) => $b[0] <=> $a[0]);
        $hits = array_slice($hits, $page * $size, $size);
        $by = []; foreach ($hits as $h) $by[$h[1]][] = $h[2];
        $meta = [];
        foreach ($by as $f => $u) { $this->imap->select((string)$f, true); $meta[$f] = $this->meta((string)$f, $u); }
        $rows = [];
        foreach ($hits as [, $f, $u]) if ($r = $this->row($f, [$u], $meta[$f], $this->folders()[$f]['role'])) $rows[] = $r;
        return ['rows' => $rows, 'total' => $total];
    }

    private function meta(string $folder, array $uids): array
    {
        if (!$uids) return [];
        $pv = $this->imap->has('PREVIEW') ? ' PREVIEW' : ($this->imap->has('PREVIEW=FUZZY') ? ' PREVIEW (FUZZY)' : '');
        $items = 'UID FLAGS INTERNALDATE BODYSTRUCTURE ' . self::HDR;
        try { $res = $this->imap->fetch($uids, $items . $pv); }
        catch (ImapError $e) { if ($pv === '') throw $e; $res = $this->imap->fetch($uids, $items); $pv = ''; }
        $out = []; $need = [];
        foreach ($res as $uid => $r) {
            $h = Mime::parseHeaders((string)($r['BODY[HEADER.FIELDS]'] ?? ''));
            $parts = Mime::parts($r['BODYSTRUCTURE'] ?? []);
            $sn = $r['PREVIEW'] ?? null;
            if (is_array($sn)) $sn = end($sn);
            $m = $this->head($h, $r); $m['unsub'] = self::unsub($h['list-unsubscribe'] ?? []);
            $m['att'] = (bool)array_filter($parts, fn($p) => !$p['text'] && !($p['cid'] !== '' && strpos($p['type'], 'image/') === 0 && $p['parent'] === 'related'));
            $m['files'] = array_slice(array_column(array_filter($parts, fn($p) => !$p['text'] && $p['cid'] === ''), 'name'), 0, 4);
            $m['snip'] = is_string($sn) ? trim(mb_scrub($sn, 'UTF-8')) : '';
            if ($pv === '' && ($t = array_values(array_filter($parts, fn($p) => $p['text'])))) $need[$t[0]['num']][$uid] = $t[0];
            $out[$uid] = $m;
        }
        foreach ($need as $num => $ps) {
            foreach ($this->imap->fetch(array_keys($ps), "UID BODY.PEEK[$num]<0.1500>") as $uid => $r) {
                foreach ($r as $k => $v) if (strpos($k, 'BODY[') === 0 && is_string($v)) {
                    $p = $ps[$uid]; $v = Mime::utf8(Mime::body($v, $p['enc']), $p['cs']);
                    if ($p['type'] === 'text/html') $v = Mime::htmlToText($v);
                    $out[$uid]['snip'] = trim(mb_substr(preg_replace('/\s+/u', ' ', $v) ?? '', 0, 180));
                }
            }
        }
        return $out;
    }

    private function head(array $h, array $r): array
    {
        $fl = array_map('strval', $r['FLAGS'] ?? []); $lf = array_map('strtolower', $fl);
        return [
            'subj' => Mime::header($h['subject'][0] ?? ''), 'from' => Mime::addresses($h['from'][0] ?? ''),
            'to' => Mime::addresses(implode(',', $h['to'] ?? [])), 'cc' => Mime::addresses(implode(',', $h['cc'] ?? [])),
            'date' => strtotime(preg_replace('/\(.*\)/', '', $h['date'][0] ?? '')) ?: (strtotime((string)($r['INTERNALDATE'] ?? '')) ?: 0),
            'mid' => self::ids($h['message-id'][0] ?? '')[0] ?? '', 'refs' => self::ids(($h['references'][0] ?? '') . ' ' . ($h['in-reply-to'][0] ?? '')),
            'seen' => in_array('\\seen', $lf, true), 'star' => in_array('\\flagged', $lf, true), 'answered' => in_array('\\answered', $lf, true),
            'draft' => in_array('\\draft', $lf, true), 'imp' => in_array(strtolower(self::IMPORTANT), $lf, true),
            'cat' => (string)array_search(array_values(array_intersect(array_map('strtolower', self::CATS), $lf))[0] ?? '-', array_map('strtolower', self::CATS), true), 'labels' => array_values(array_filter($fl, fn($f) => stripos($f, 'xl_') === 0)),
        ];
    }

    private static function ids(string $s): array { preg_match_all('/<[^<>\s"\\\\]{1,300}>/', $s, $m); return array_values(array_unique($m[0])); }

    private function row(string $folder, array $uids, array $meta, string $role): ?array
    {
        $ms = array_values(array_intersect_key($meta, array_flip($uids)));
        if (!$ms) return null;
        usort($ms, fn($a, $b) => $a['date'] <=> $b['date']);
        $last = end($ms); $ppl = [];
        $out = in_array($role, ['sent', 'drafts', 'scheduled'], true);
        foreach ($out ? [$last] : $ms as $m) foreach ($out ? $m['to'] : array_slice($m['from'], 0, 1) as $a) $ppl[strtolower($a['a'])] = $a + ['u' => !$m['seen']];
        return ['f' => $folder, 'u' => $uids, 'subj' => $ms[0]['subj'], 'ppl' => array_slice(array_values($ppl), 0, 6), 'out' => $out, 'date' => $last['date'],
            'unread' => (bool)array_filter($ms, fn($m) => !$m['seen']), 'star' => (bool)array_filter($ms, fn($m) => $m['star']), 'n' => count($ms),
            'unsub' => $last['unsub'], 'snip' => $last['snip'], 'att' => (bool)array_filter($ms, fn($m) => $m['att']), 'mid' => $last['mid'], 'imp' => (bool)array_filter($ms, fn($m) => $m['imp']), 'cat' => $last['cat'],
            'files' => array_slice(array_merge(...array_column($ms, 'files')), 0, 4),
            'labels' => array_values(array_unique(array_merge(...array_column($ms, 'labels'))))];
    }

    // ---- reading ----

    /** Full conversation, including replies kept in Sent or the inbox. */
    public function thread(string $folder, array $uids, bool $single = false): array
    {
        $this->imap->select($this->folderId($folder));
        $msgs = $this->open($folder, $uids);
        if (!$msgs) throw new \RuntimeException('This message was moved or deleted');
        $role = $this->folders()[$folder]['role'];
        if (!$single && !in_array($role, ['drafts', 'scheduled', 'junk', 'trash'], true)) {
            usort($msgs, fn($a, $b) => $a['date'] <=> $b['date']);
            $root = $msgs[0]['refs'][0] ?? $msgs[0]['mid'];
            $have = array_flip(array_filter(array_column($msgs, 'mid')));
            if ($root !== '') foreach (array_unique([$folder, 'INBOX', (string)$this->role('sent', false)]) as $f) {
                if ($f === '' || !isset($this->folders()[$f])) continue;
                $this->imap->select($f, true);
                $q = $this->imap->str($root);
                $u = array_diff(array_slice($this->imap->search(['OR HEADER References ', $q, ' HEADER Message-ID ', $q]), -50), $f === $folder ? $uids : []);
                foreach ($u ? $this->open($f, $u) : [] as $m) if ($m['mid'] === '' || !isset($have[$m['mid']])) { $msgs[] = $m; $have[$m['mid']] = 1; }
            }
        }
        usort($msgs, fn($a, $b) => $a['date'] <=> $b['date']);
        return $msgs;
    }

    private function open(string $folder, array $uids): array
    {
        $out = []; $known = null;
        foreach ($this->imap->fetch(array_slice($uids, -80), 'UID FLAGS INTERNALDATE RFC822.SIZE BODYSTRUCTURE BODY.PEEK[HEADER]') as $uid => $r) {
            $h = Mime::parseHeaders((string)($r['BODY[HEADER]'] ?? ''));
            $parts = Mime::parts($r['BODYSTRUCTURE'] ?? []);
            [$html, $remote, $used] = $this->render($folder, $uid, $parts, false);
            $hd = $this->head($h, $r); $tr = self::trust((string)($r['BODY[HEADER]'] ?? ''), $h); $a = strtolower(Mime::addresses($h['from'][0] ?? '')[0]['a'] ?? '');
            // A From address can be forged, so a picture needs a valid signature of that domain, or a person this mailbox has written to.
            $dom = substr((string)strrchr($a, '@'), 1); $tr['ok'] = $dom !== '' && $tr['signed'] !== '' && ($dom === $tr['signed'] || str_ends_with($dom, '.' . $tr['signed']));
            $known ??= $this->store->read('contacts');
            $out[] = $hd + $tr + ['f' => $folder, 'u' => $uid, 'size' => (int)($r['RFC822.SIZE'] ?? 0),
                'bcc' => Mime::addresses(implode(',', $h['bcc'] ?? [])), 'replyTo' => Mime::addresses($h['reply-to'][0] ?? ''),
                'html' => $html, 'remote' => $remote, 'unsub' => self::unsub($h['list-unsubscribe'] ?? []),
                'pic' => $this->folders()[$folder]['role'] === 'junk' || !($tr['ok'] || isset($known[$a]) || $this->folders()[$folder]['role'] === 'sent') ? '' : Pics::data($h['x-xmail-picture'][0] ?? '', 6000),
                'atts' => array_values(array_map(fn($p) => ['p' => $p['num'], 'name' => $p['name'], 'type' => $p['type'], 'size' => self::size($p)],
                    array_filter($parts, fn($p) => !$p['text'] && !isset($used[$p['num']]))))];
        }
        return $out;
    }

    private static function size(array $p): int { return $p['enc'] === 'base64' ? (int)($p['size'] * 0.73) : $p['size']; }

    /** @return array{0:string,1:int,2:array} html, remote image count, inline parts used */
    private function render(string $folder, int $uid, array $parts, bool $compose, array $cidUrl = [], bool $img = true): array
    {
        $tp = Mime::textParts($parts);
        if (!$tp) return ['', 0, []];
        $r = $this->imap->fetch([$uid], 'UID ' . implode(' ', array_map(fn($p) => "BODY.PEEK[{$p['num']}]<0.2097152>", $tp)))[$uid] ?? [];
        $urls = $cidUrl; $nums = [];
        foreach ($parts as $p) if ($p['cid'] !== '') {
            $nums[$p['cid']] = $p['num'];
            if (!$compose) $urls[$p['cid']] = 'api.php?a=att&in=1&f=' . rawurlencode($folder) . "&u=$uid&p={$p['num']}";
        }
        $html = ''; $remote = 0; $used = [];
        foreach ($tp as $p) {
            $b = (string)($r["BODY[{$p['num']}]<0>"] ?? $r["BODY[{$p['num']}]"] ?? '');
            $b = Mime::utf8(Mime::body($b, $p['enc']), $p['cs']);
            if ($p['type'] === 'text/html') {
                $s = new Html($compose, $urls, $img);
                $html .= $s->clean($b); $remote += $s->remote;
                foreach ($nums as $cid => $n) if (stripos($b, "cid:$cid") !== false || stripos($b, 'cid:' . rawurlencode((string)$cid)) !== false) $used[$n] = 1;
            } else $html .= Html::fromText($b);
        }
        return [$html, $remote, $used];
    }

    /** Prepare a message for the composer: safe HTML plus its files copied to the upload area. */
    public function quote(string $folder, int $uid, bool $attach, bool $img): array
    {
        $this->imap->select($this->folderId($folder), true);
        $r = $this->imap->fetch([$uid], 'UID FLAGS BODYSTRUCTURE BODY.PEEK[HEADER]')[$uid] ?? null;
        if (!$r) throw new \RuntimeException('This message was moved or deleted');
        $parts = Mime::parts($r['BODYSTRUCTURE']);
        [, , $used] = $this->render($folder, $uid, $parts, false);
        $files = []; $urls = [];
        foreach ($parts as $p) {
            $inl = isset($used[$p['num']]);
            if ($p['text'] || (!$inl && !$attach)) continue;
            $u = $this->store->upload($p['name'], $p['type'], $this->part($folder, $uid, $p['num'])[1], $inl);
            if ($inl) $urls[$p['cid']] = 'api.php?a=upfile&id=' . $u['id']; else $files[] = $u;
        }
        [$html] = $this->render($folder, $uid, $parts, true, $urls, $img);
        $h = Mime::parseHeaders((string)$r['BODY[HEADER]']);
        return ['html' => $html, 'files' => $files, 'bcc' => Mime::addresses(implode(',', $h['bcc'] ?? [])), 'irt' => self::ids($h['in-reply-to'][0] ?? '')[0] ?? ''] + $this->head($h, $r);
    }

    /** @return array{0:array,1:string} part info and decoded bytes */
    public function part(string $folder, int $uid, string $num): array
    {
        if (!preg_match('/^\d+(\.\d+)*$/', $num)) throw new \RuntimeException('Invalid attachment');
        $this->imap->select($this->folderId($folder), true);
        $r = $this->imap->fetch([$uid], "UID BODYSTRUCTURE BODY.PEEK[$num]")[$uid] ?? null;
        foreach ($r ? Mime::parts($r['BODYSTRUCTURE']) : [] as $p) if ($p['num'] === $num) return [$p, Mime::body((string)$r["BODY[$num]"], $p['enc'])];
        throw new \RuntimeException('Attachment not found');
    }

    public function raw(string $folder, int $uid): string
    {
        $this->imap->select($this->folderId($folder), true);
        $r = $this->imap->fetch([$uid], 'UID BODY.PEEK[]')[$uid] ?? null;
        if (!$r) throw new \RuntimeException('This message was moved or deleted');
        return (string)$r['BODY[]'];
    }

    // ---- changes. $items = [['f' => folder, 'u' => [uids]], ...] ----

    public function flag(array $items, array $add, array $del): void
    {
        foreach ($items as $i) {
            $this->imap->select($this->folderId($i['f']));
            if ($add) $this->imap->store($i['u'], '+', $add);
            if ($del) $this->imap->store($i['u'], '-', $del);
        }
    }

    /** Returns the items at their new place, which lets the client offer Undo. */
    public function move(array $items, string $to): array
    {
        $to = isset(self::CREATE[$to]) ? $this->role($to) : ($to === 'inbox' ? 'INBOX' : $this->folderId($to));
        $new = [];
        foreach ($items as $i) {
            if ($i['f'] === $to) continue;
            $this->imap->select($this->folderId($i['f']));
            $u = $this->imap->move($i['u'], $to);
            if ($u) $new[] = ['f' => $to, 'u' => $u, 'from' => $i['f']];
        }
        return $new;
    }

    public function delete(array $items): void
    {
        foreach ($items as $i) {
            if (!in_array($this->folders()[$this->folderId($i['f'])]['role'], ['trash', 'junk', 'drafts', 'scheduled'], true)) throw new \RuntimeException('Move the message to Trash first');
            $this->imap->select($i['f']);
            $this->imap->store($i['u'], '+', ['\\Deleted']);
            $this->imap->expunge($i['u']);
        }
    }

    public function emptyFolder(string $id): void
    {
        if (!in_array($this->folders()[$this->folderId($id)]['role'], ['trash', 'junk'], true)) throw new \RuntimeException('Only Trash and Spam can be emptied');
        $this->imap->select($id);
        if ($u = $this->imap->search(['ALL'])) $this->delete([['f' => $id, 'u' => $u]]);
    }

    /** Newest-first senders of mailing lists in the inbox, with how to leave each one. */
    public function subscriptions(): array
    {
        $this->imap->select('INBOX', true);
        $u = $this->imap->search(['HEADER List-Unsubscribe ""']); rsort($u); $out = [];
        foreach (array_reverse($this->imap->fetch(array_slice($u, 0, 1000), 'UID INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM LIST-UNSUBSCRIBE)]'), true) as $r) {
            $h = Mime::parseHeaders((string)$r['BODY[HEADER.FIELDS]']); $a = Mime::addresses($h['from'][0] ?? '')[0] ?? null;
            if (!$a) continue;
            $k = strtolower($a['a']); $out[$k] ??= $a + ['c' => 0, 'date' => strtotime((string)$r['INTERNALDATE']) ?: 0, 'unsub' => self::unsub($h['list-unsubscribe'] ?? [])]; $out[$k]['c']++;
        }
        return array_values($out);
    }

    private static function unsub(array $h): string
    {
        $un = ['', ''];
        foreach ($h as $l) if (preg_match_all('/<([^>]+)>/', $l, $m)) foreach ($m[1] as $x) {
            if (preg_match('#^https://#i', $x)) $un[0] = $x; elseif (stripos($x, 'mailto:') === 0) $un[1] = $x;
        }
        return $un[0] ?: $un[1];
    }

    public function quota(): array
    {
        if (!$this->imap->has('QUOTA')) return [];
        try {
            foreach ($this->imap->cmd(['GETQUOTAROOT "INBOX"']) as $u) if (strtoupper((string)($u[0] ?? '')) === 'QUOTA') {
                for ($i = 0; $i + 2 < count($u[2]); $i += 3) if (strtoupper((string)$u[2][$i]) === 'STORAGE' && (int)$u[2][$i + 2] > 0) return ['used' => (int)$u[2][$i + 1], 'max' => (int)$u[2][$i + 2]];
            }
        } catch (ImapError $e) {}
        return [];
    }

    /**
     * Sort new inbox mail into tabs, then apply block list, filters and muted conversations.
     * Each message is handled once (keyword DONE), so moving something back to the inbox sticks.
     */
    public function sortNew(array $set): bool
    {
        $this->imap->selected = null; $b = $this->imap->select('INBOX');
        $st = $this->store->read('rules');
        if (($st['v'] ?? 0) !== $b['uidvalidity']) {
            // First run: sort the newest 1000 into tabs. Filters only ever apply to mail that arrives later.
            $all = $this->imap->search(['ALL']); sort($all);
            $st = ['v' => $b['uidvalidity'], 'floor' => $all ? end($all) : 0, 'last' => count($all) > 1000 ? $all[count($all) - 1001] : 0];
        }
        if ($b['uidnext'] && $b['uidnext'] - 1 <= $st['last']) return false;
        $new = array_values(array_filter($this->imap->search(['UID ' . ($st['last'] + 1) . ':* UNKEYWORD ' . self::DONE]), fn($u) => $u > $st['last']));
        sort($new); $more = count($new) > 300; $new = array_slice($new, 0, 300);
        if ($new) {
            $by = []; $refs = []; $from = [];
            foreach ($this->imap->fetch($new, 'UID BODY.PEEK[HEADER.FIELDS (FROM SUBJECT REFERENCES IN-REPLY-TO LIST-ID LIST-POST LIST-UNSUBSCRIBE PRECEDENCE AUTO-SUBMITTED)]') as $uid => $r) {
                $h = Mime::parseHeaders((string)$r['BODY[HEADER.FIELDS]']); $from[$uid] = strtolower(Mime::addresses($h['from'][0] ?? '')[0]['a'] ?? '');
                $refs[$uid] = self::ids(($h['references'][0] ?? '') . ($h['in-reply-to'][0] ?? ''));
                if ($c = $set['cats'][$from[$uid]] ?? self::classify($from[$uid], $h)) $by[$c][] = $uid;
            }
            foreach ($by as $c => $u) if (isset(self::CATS[$c])) $this->imap->store($u, '+', [self::CATS[$c]]);
            $this->imap->store($new, '+', [self::DONE]);
            $live = array_values(array_filter($new, fn($u) => $u > $st['floor']));
            $take = function (array $u, string $to) use (&$live) { if ($u) { $this->move([['f' => 'INBOX', 'u' => $u]], $to); $live = array_values(array_diff($live, $u)); $this->imap->select('INBOX'); } };
            if ($live) $take(array_values(array_filter($live, fn($u) => in_array($from[$u] ?? '', $set['blocked'], true))), 'junk');
            foreach ($set['filters'] as $f) { if (!$live) break; $live = array_values(array_diff($live, $this->filter($f, $live, $set['labels']))); }
            if ($live && ($mu = $this->store->read('muted'))) $take(array_values(array_filter($live, fn($u) => array_intersect($refs[$u] ?? [], $mu))), 'archive');
        }
        $st['last'] = $more ? end($new) : max($st['last'], $b['uidnext'] - 1, $new ? end($new) : 0);
        $this->store->write('rules', $st);
        return $more;
    }

    /** Apply one filter to inbox messages. Returns the UIDs that left the inbox. */
    public function filter(array $f, array $uids, array $labels): array
    {
        [$c] = $this->query($f['q'], $labels);
        $this->imap->select('INBOX');
        $hit = $this->imap->search(array_merge(['UID ' . Imap::set($uids) . ' '], $c));
        if (!$hit) return [];
        $add = array_values(array_intersect($f['label'] ? [$f['label']] : [], array_column($labels, 'id')));
        if ($f['read']) $add[] = '\\Seen';
        if ($f['star']) $add[] = '\\Flagged';
        if ($f['imp']) $add[] = self::IMPORTANT;
        if ($add) $this->imap->store($hit, '+', $add);
        if (isset(self::CATS[$f['cat']])) { $this->imap->store($hit, '-', array_values(self::CATS)); $this->imap->store($hit, '+', [self::CATS[$f['cat']]]); }
        if (!$f['trash'] && !$f['archive']) return [];
        $this->move([['f' => 'INBOX', 'u' => $hit]], $f['trash'] ? 'trash' : 'archive');
        return $hit;
    }

    private static function classify(string $a, array $h): string
    {
        [$l, $d] = explode('@', $a . '@'); $s = Mime::header($h['subject'][0] ?? ''); $list = isset($h['list-unsubscribe']);
        if (preg_match('/(^|\.)(facebook(mail)?|instagram|twitter|x|linkedin|pinterest|tiktok|snapchat|reddit(mail)?|quora|discord(app)?|youtube|threads|whatsapp|tumblr|meetup|nextdoor|vk)\.(com|net)$/', $d)) return 'social';
        if (isset($h['list-post']) || (isset($h['list-id']) && preg_match('/list/i', $h['precedence'][0] ?? '') && !preg_match('/^(news|no-?reply|info|marketing|offers?)/', $l))) return 'forums';
        $tx = preg_match('/\b(order|invoice|receipt|payment|paid|confirm\w*|shipp\w*|deliver\w*|ticket|statement|verif\w*|password|security|login|sign-?in|renew\w*|expir\w*|account|billing|subscription|booking|reservation|backup|alert)\b/i', $s);
        $auto = isset($h['auto-submitted']) && stripos($h['auto-submitted'][0], 'no') !== 0;
        $robot = preg_match('/^(no-?_?reply|do-?not-?reply|notif\w*|alerts?|billing|invoices?|accounts?|updates?|security|mailer-daemon|postmaster|system|root|cron|cpanel|automated)\b/', $l);
        if (($tx && ($list || $robot)) || $auto || ($robot && !$list)) return 'updates';
        return $list || preg_match('/bulk/i', $h['precedence'][0] ?? '') ? 'promotions' : '';
    }

    public function findByMid(string $folder, string $mid): array
    {
        $this->imap->select($folder);
        return $this->imap->search(['HEADER Message-ID ', $this->imap->str($mid)]);
    }
}
