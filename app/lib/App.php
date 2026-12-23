<?php
namespace XMail;

foreach (['Imap', 'Mime', 'Html', 'Smtp', 'Store', 'Mail', 'Pics'] as $f) require_once __DIR__ . "/$f.php";

/** Session, settings and the actions behind api.php. */
final class App
{
    public const DEFAULTS = ['name' => '', 'address' => '', 'sigs' => [], 'sigNew' => 0, 'sigReply' => 0, 'undo' => 10, 'theme' => 'auto', 'density' => 'default', 'images' => 'always',
        'trusted' => [], 'page' => 50, 'templates' => [], 'labels' => [], 'keys' => true, 'notify' => false, 'swipe' => true,
        'tabs' => ['promotions', 'social', 'updates'], 'cats' => [], 'filters' => [], 'blocked' => [], 'pane' => 'none', 'markers' => false, 'inbox' => 'default', 'conv' => true, 'snippets' => true, 'hover' => true,
        'btnText' => false, 'replyAll' => false, 'sendArchive' => false, 'autoContacts' => true, 'advance' => 'list', 'font' => '', 'fontSize' => '', 'fontColor' => '', 'wall' => '', 'full' => false, 'pics' => true, 'sendPic' => true];

    public array $cfg; public string $user; private string $login; private string $pass;
    public Store $store; private ?Mail $mail = null; private array $set;

    public static function config(): array
    {
        $c = ['imap_host' => '127.0.0.1', 'imap_port' => 143, 'imap_ssl' => false, 'smtp_host' => '127.0.0.1', 'smtp_ports' => [587, 25], 'sendmail' => '/usr/sbin/sendmail',
            'brand' => 'X Mail', 'max_message_mb' => 25, 'pictures' => true];
        $f = defined('XMAIL_CONFIG') ? XMAIL_CONFIG : '/var/cpanel/xmail/config.json';
        $j = json_decode((string)@file_get_contents($f), true);
        return is_array($j) ? array_merge($c, array_intersect_key($j, $c)) : $c;
    }

    public function __construct()
    {
        // cpsrvd authenticates the visitor and passes the mailbox login to PHP. Nothing is taken from the request itself.
        $u = (string)($_SERVER['REMOTE_USER'] ?? ''); $p = (string)($_SERVER['REMOTE_PASSWORD'] ?? getenv('REMOTE_PASSWORD') ?: '');
        if ($u === '' || $p === '' || !preg_match('/^[^\s\/\\\\\x00-\x1f]{1,254}$/', $u)) throw new ImapAuthError('Please open X Mail from cPanel Webmail');
        $this->cfg = self::config(); $this->user = $u; $this->pass = $p; $this->login = $u;
        // One-click sessions ("Check Email") carry a temporary password: KEY[::cpses::]SECRET, with login user/KEY.
        if (($i = strpos($p, '[::cpses::]')) !== false) $this->login = $u . '/' . substr($p, 0, $i);
        $this->store = new Store((string)($_SERVER['HOME'] ?? getenv('HOME') ?: ''), $u);
        $this->set = array_merge(self::DEFAULTS, $this->store->read('settings'));
    }

    public function mail(): Mail
    {
        if (!$this->mail) {
            $i = new Imap($this->cfg['imap_host'], (int)$this->cfg['imap_port'], (bool)$this->cfg['imap_ssl']);
            $i->login($this->login, $this->pass);
            $this->mail = new Mail($i, $this->store);
        }
        return $this->mail;
    }

    public function done(): void { if ($this->mail) $this->mail->imap->close(); }

    public function address(): string
    {
        // A mailbox can only send as itself. The main cPanel account has no address of its own, so it may set one.
        if (strpos($this->user, '@')) return $this->user;
        return filter_var($this->set['address'], FILTER_VALIDATE_EMAIL) ? $this->set['address'] : $this->user . '@' . (gethostname() ?: 'localhost');
    }

    // ---- actions ----

    public function boot(): array
    {
        $this->store->cleanUploads();
        return ['user' => $this->address(), 'main' => !strpos($this->user, '@'), 'brand' => $this->cfg['brand'], 'max' => (int)$this->cfg['max_message_mb'],
            'set' => $this->set, 'contacts' => $this->contacts(),
            'pic' => Pics::data($this->store->read('picture')['big'] ?? '', 60000), 'pad' => $this->store->read('pad', ['tasks' => [], 'notes' => []]), 'quota' => $this->mail()->quota()] + $this->tick();
    }

    public function tick(): array
    {
        $this->due();
        $m = $this->mail(); $more = false;
        // Sorting is a convenience. A problem here must never keep someone out of their mail.
        try { $more = $m->sortNew($this->set); } catch (\RuntimeException $e) { error_log('X Mail sorting: ' . $e->getMessage()); }
        return ['more' => $more, 'folders' => array_values($m->folders()), 'jobs' => array_map(fn($j) => ['id' => $j['id'], 't' => $j['type'], 'due' => $j['due'], 'mid' => $j['mid'] ?? '',
            'failed' => !empty($j['failed']), 'error' => $j['error'] ?? ''], array_values($this->store->jobs()))];
    }

    public function list(array $i): array
    {
        $m = $this->mail(); $page = max(0, (int)($i['page'] ?? 0)); $size = min(100, max(10, (int)$this->set['page']));
        $q = trim((string)($i['q'] ?? ''));
        if ($q !== '') {
            [$c, $f, $any] = $m->query(mb_substr($q, 0, 500), $this->set['labels']);
            return $f !== null ? $m->listFolder($f, $c, $page, $size) : $m->listAll($c, $page, $size, $any);
        }
        if (!empty($i['important'])) return $m->listAll(['KEYWORD ' . Mail::IMPORTANT], $page, $size);
        if (!empty($i['purchases'])) return $m->listAll(['UNDRAFT NOT FROM ', $m->imap->str($this->address()), ' OR OR OR OR SUBJECT "invoice" SUBJECT "receipt" SUBJECT "your order" SUBJECT "payment" SUBJECT "purchase"'], $page, $size);
        if (!empty($i['label'])) return $m->listAll(['KEYWORD ' . $this->labelId($i['label'])], $page, $size);
        if (!empty($i['starred'])) return $m->listAll(['FLAGGED'], $page, $size);
        if (!empty($i['all'])) return $m->listAll(['UNDRAFT'], $page, $size);
        $f = (string)($i['f'] ?? 'INBOX'); $c = !empty($i['unread']) ? 'UNSEEN' : 'ALL';
        $imp = 'KEYWORD ' . Mail::IMPORTANT . ' UNSEEN'; $sec = ['important' => [$imp], 'unread' => ['UNSEEN'], 'starred' => ['FLAGGED'], 'priority' => [$imp, 'FLAGGED']][$this->set['inbox']] ?? null;
        if ($f === 'INBOX' && $sec) return $m->listFolder($f, [$c], $page, $size, !$this->set['conv'], $sec);
        $on = array_intersect_key(Mail::CATS, array_flip($this->set['tabs']));
        if ($f !== 'INBOX' || !$on || empty($i['cat'])) return $m->listFolder($f, [$c], $page, $size, !$this->set['conv']);
        $c .= isset($on[$i['cat']]) ? ' KEYWORD ' . $on[$i['cat']] : implode('', array_map(fn($k) => " UNKEYWORD $k", $on));
        $r = $m->listFolder($f, [$c], $page, $size, !$this->set['conv']);
        $r['tabs'] = $m->tabs($on);
        return $r;
    }

    public function thread(array $i): array { return ['msgs' => $this->mail()->thread((string)$i['f'], self::uids($i['u']), !$this->set['conv'])]; }

    public function flag(array $i): array
    {
        $ok = ['read' => '\\Seen', 'star' => '\\Flagged', 'important' => Mail::IMPORTANT];
        $map = fn($l) => array_map(fn($x) => $ok[$x] ?? $this->labelId($x), (array)$l);
        $this->mail()->flag(self::items($i), $map($i['add'] ?? []), $map($i['del'] ?? []));
        return [];
    }

    public function move(array $i): array
    {
        $new = $this->mail()->move(self::items($i), (string)$i['to']);
        return ['items' => $new];
    }

    /** Move conversations to another inbox tab, optionally for every later message of the sender too. */
    public function cat(array $i): array
    {
        $c = (string)$i['cat']; $m = $this->mail(); $it = self::items($i);
        $m->flag($it, isset(Mail::CATS[$c]) ? [Mail::CATS[$c]] : [], array_values(array_diff(Mail::CATS, [Mail::CATS[$c] ?? ''])));
        return [];
    }

    public function readall(array $i): array
    {
        $m = $this->mail(); $f = $m->folderId((string)$i['f']); $m->imap->select($f);
        $on = array_intersect_key(Mail::CATS, array_flip($this->set['tabs'])); $c = 'UNSEEN';
        if ($f === 'INBOX' && !empty($i['cat'])) $c .= isset($on[$i['cat']]) ? ' KEYWORD ' . $on[$i['cat']] : implode('', array_map(fn($k) => " UNKEYWORD $k", $on));
        if ($u = $m->imap->search([$c])) $m->imap->store($u, '+', ['\\Seen']);
        return ['n' => count($u)];
    }

    public function mute(array $i): array
    {
        $m = $this->mail(); $mu = $this->store->read('muted');
        foreach (self::items($i) as $it) foreach ($m->thread($it['f'], $it['u']) as $x) if ($x['mid'] !== '') $mu[] = $x['mid'];
        $this->store->write('muted', array_slice(array_values(array_unique($mu)), -2000));
        return ['items' => $m->move(self::items($i), 'archive')];
    }

    public function filter(array $i): array
    {
        $l = $this->set['filters']; $m = $this->mail();
        if (isset($i['del'])) array_splice($l, (int)$i['del'], 1);
        else {
            $q = trim(mb_substr((string)($i['q'] ?? ''), 0, 400));
            if ($q === '' || $m->query($q, $this->set['labels'])[0] === ['ALL']) throw new \RuntimeException('Say which messages this filter is for');
            $f = ['q' => $q, 'label' => (string)($i['label'] ?? ''), 'cat' => (string)($i['cat'] ?? '')];
            foreach (['read', 'star', 'imp', 'archive', 'trash'] as $k) $f[$k] = !empty($i[$k]);
            if ($f['label'] !== '') $this->labelId($f['label']);
            if ($f['label'] === '' && $f['cat'] === '' && !array_filter([$f['read'], $f['star'], $f['imp'], $f['archive'], $f['trash']])) throw new \RuntimeException('Choose what the filter should do');
            if (isset($i['at'], $l[(int)$i['at']])) $l[(int)$i['at']] = $f; else $l[] = $f;
            if (count($l) > 50) throw new \RuntimeException('You can have up to 50 filters');
            if (!empty($i['apply'])) { $m->imap->select('INBOX'); if ($u = $m->imap->search(['ALL'])) $m->filter($f, $u, $this->set['labels']); }
        }
        $this->set['filters'] = $l; $this->store->write('settings', $this->set);
        return ['set' => $this->set];
    }

    public function pics(array $i): array
    {
        if (!$this->cfg['pictures'] || !$this->set['pics']) return ['pics' => new \stdClass()];
        return ['pics' => (object)(new Pics($this->store))->find((array)($i['a'] ?? []))];
    }

    /** The user's own picture: a large one for X Mail and a tiny one that travels in a header. */
    public function picture(array $i): array
    {
        $p = empty($i['del']) ? ['big' => (string)($i['big'] ?? ''), 'small' => (string)($i['small'] ?? '')] : [];
        if ($p && (Pics::data($p['big'], 60000) === '' || Pics::data($p['small'], 6000) === '')) throw new \RuntimeException('This picture cannot be used. Try a JPG or PNG file.');
        $this->store->write('picture', $p);
        return ['pic' => $p ? Pics::data($p['big'], 60000) : ''];
    }

    public function subs(): array { return ['subs' => $this->mail()->subscriptions()]; }

    /** Tasks and notes of the side panel. */
    public function pad(array $i): array
    {
        $s = fn($v, $n) => mb_substr((string)$v, 0, $n); $p = ['tasks' => [], 'notes' => []];
        foreach (array_slice((array)($i['tasks'] ?? []), 0, 500) as $t) $p['tasks'][] = ['t' => $s($t['t'] ?? '', 500), 'due' => $s($t['due'] ?? '', 10), 'done' => !empty($t['done']), 'link' => preg_match('/^#[^\s"<>]{1,400}$/', (string)($t['link'] ?? '')) ? $t['link'] : ''];
        foreach (array_slice((array)($i['notes'] ?? []), 0, 200) as $t) $p['notes'][] = ['t' => $s($t['t'] ?? '', 200), 'b' => $s($t['b'] ?? '', 20000)];
        $this->store->write('pad', $p);
        return ['pad' => $p];
    }

    public function delete(array $i): array { $this->mail()->delete(self::items($i)); return []; }
    public function empty(array $i): array { $this->mail()->emptyFolder((string)$i['f']); return []; }

    public function snooze(array $i): array
    {
        $due = self::due_time($i['until'] ?? 0); $m = $this->mail(); $to = $m->role('snoozed');
        foreach (self::items($i) as $it) {
            if ($it['f'] === $to) throw new \RuntimeException('This conversation is already snoozed');
            $mids = array_filter(array_column(array_filter($m->thread($it['f'], $it['u']), fn($x) => $x['f'] === $it['f']), 'mid'));
            $m->move([$it], $to);
            foreach (array_unique($mids) as $mid) $this->store->addJob(['type' => 'snooze', 'due' => $due, 'mid' => $mid, 'folder' => $to, 'to' => 'INBOX']);
        }
        return [];
    }

    public function unsnooze(array $i): array
    {
        $m = $this->mail(); $jobs = $this->store->jobs();
        foreach (self::items($i) as $it) {
            $mids = array_column($m->thread($it['f'], $it['u']), 'mid');
            $m->move([$it], 'inbox');
            foreach ($jobs as $id => $j) if ($j['type'] === 'snooze' && in_array($j['mid'], $mids, true)) Store::finish($this->store->queue, $id);
        }
        return [];
    }

    private static function due_time($t): int
    {
        $t = (int)$t;
        if ($t < time() - 60 || $t > time() + 5 * 366 * 86400) throw new \RuntimeException('Pick a time in the future');
        return $t;
    }

    /** Finish due jobs while the user is online. The cron worker does the same when nobody is. */
    private function due(): void
    {
        foreach ($this->store->jobs() as $id => $j) {
            if ($j['due'] > time() || !empty($j['failed']) || !Store::claim($this->store->queue, $id)) continue;
            try {
                $m = $this->mail();
                if ($j['type'] === 'snooze') {
                    if ($u = $m->findByMid($m->role('snoozed'), $j['mid'])) { $m->flag([['f' => $j['folder'], 'u' => $u]], [Mail::BACK], ['\\Seen']); $m->move([['f' => $j['folder'], 'u' => $u]], 'inbox'); }
                } else {
                    $eml = (string)file_get_contents("{$this->store->queue}/$id.eml");
                    if ($eml === '') throw new \RuntimeException('The scheduled message is missing');
                    Smtp::send($this->cfg, $this->login, $this->pass, $j['from'], $j['rcpt'], $eml);
                    try { if ($u = $m->findByMid($m->role('scheduled'), $j['mid'])) $m->move([['f' => $m->role('scheduled'), 'u' => $u]], 'sent'); } catch (\Throwable $e) {}
                }
                Store::finish($this->store->queue, $id);
            } catch (\Throwable $e) { Store::retry($this->store->queue, $id, $e->getMessage()); }
        }
    }

    // ---- composing ----

    /** @return array{0:array,1:string[],2:string} message, recipients, raw source */
    private function compose(array $d, bool $draft): array
    {
        $rcpt = []; $lists = [];
        foreach (['to', 'cc', 'bcc'] as $k) {
            $lists[$k] = [];
            foreach ((array)($d[$k] ?? []) as $x) {
                $a = trim((string)($x['a'] ?? ''));
                if (preg_match('/^(.+)@([^@]+)$/', $a, $mm) && preg_match('/[^\x20-\x7e]/', $mm[2]) && function_exists('idn_to_ascii')) $a = $mm[1] . '@' . idn_to_ascii($mm[2]);
                if (!filter_var($a, FILTER_VALIDATE_EMAIL)) { if ($draft) continue; throw new \RuntimeException("\"$a\" is not a valid address"); }
                $lists[$k][] = ['n' => (string)($x['n'] ?? ''), 'a' => $a]; $rcpt[strtolower($a)] = $a;
            }
        }
        if (!$draft && !$rcpt) throw new \RuntimeException('Add at least one recipient');
        $files = []; $size = 0;
        $html = (new Html(true))->clean((string)($d['html'] ?? ''));
        $html = preg_replace_callback('/src="api\.php\?a=upfile&(?:amp;)?id=([a-f0-9]{32})"/', function ($m) use (&$files) {
            if (!($u = $this->store->upMeta($m[1]))) return 'src=""';
            $files[$m[1]] = ['cid' => $m[1] . '@xmail', 'path' => $this->store->upPath($m[1])] + $u;
            return 'src="cid:' . $m[1] . '@xmail"';
        }, $html);
        foreach ((array)($d['files'] ?? []) as $id) {
            $u = $this->store->upMeta((string)$id);
            if (!$u) throw new \RuntimeException('An attachment is no longer available. Please attach it again.');
            $files[$id] = ['path' => $this->store->upPath((string)$id)] + $u;
        }
        foreach ($files as $f) $size += (int)@filesize($f['path']);
        if ($size > $this->cfg['max_message_mb'] * 1048576) throw new \RuntimeException("Attachments are larger than {$this->cfg['max_message_mb']} MB");
        $idre = '/^<[^<>\s"\\\\]{1,300}>$/D'; $from = $this->address();
        $m = $lists + ['from' => ['n' => $this->set['name'], 'a' => $from], 'subject' => mb_substr((string)($d['subject'] ?? ''), 0, 900), 'html' => $html, 'files' => $files,
            'mid' => '<' . bin2hex(random_bytes(16)) . '@' . substr(strrchr($from, '@'), 1) . '>', 'irt' => preg_match($idre, (string)($d['irt'] ?? '')) ? $d['irt'] : '',
            'refs' => array_slice(array_values(array_filter((array)($d['refs'] ?? []), fn($r) => is_string($r) && preg_match($idre, $r))), -20)];
        $pic = $this->set['sendPic'] ? (string)($this->store->read('picture')['small'] ?? '') : '';
        if ($pic !== '') $m['extra']['X-XMail-Picture'] = trim(chunk_split($pic, 74, "\r\n "));
        if (!empty($d['receipt'])) $m['extra']['Disposition-Notification-To'] = "<$from>";
        if (!empty($d['important'])) $m['extra'] = ($m['extra'] ?? []) + ['X-Priority' => '1', 'Importance' => 'high'];
        return [$m, array_values($rcpt), Mime::build($m)];
    }

    public function draft(array $d): array
    {
        [, , $raw] = $this->compose($d, true); $m = $this->mail(); $f = $m->role('drafts');
        $uid = $m->imap->append($f, $raw, ['\\Seen', '\\Draft']);
        $this->dropDraft($d, $f);
        return ['uid' => $uid];
    }

    private function dropDraft(array $d, ?string $f = null): void
    {
        if (!($u = (int)($d['uid'] ?? 0))) return;
        $f ??= $this->mail()->role('drafts');
        try { $this->mail()->delete([['f' => $f, 'u' => [$u]]]); } catch (ImapError $e) {}
    }

    public function discard(array $d): array { $this->dropDraft($d); return []; }

    public function send(array $d): array
    {
        [$msg, $rcpt, $raw] = $this->compose($d, false); $m = $this->mail(); $warn = '';
        if (!empty($d['at'])) {
            $due = self::due_time($d['at']);
            $m->imap->append($m->role('scheduled'), $raw);
            $this->store->addJob(['type' => 'send', 'due' => $due, 'mid' => $msg['mid'], 'from' => $msg['from']['a'], 'rcpt' => $rcpt], $raw);
        } else {
            Smtp::send($this->cfg, $this->login, $this->pass, $msg['from']['a'], $rcpt, $raw);
            // The message is out. Problems after this point must not look like a failed send.
            try { $m->imap->append($m->role('sent'), $raw); } catch (\Throwable $e) { $warn = 'Sent, but a copy could not be saved in Sent.'; }
        }
        try {
            $this->dropDraft($d);
            if (!empty($d['re']['f'])) $m->flag([['f' => $d['re']['f'], 'u' => [(int)$d['re']['u']]]], ['\\Answered'], []);
            if ($this->set['autoContacts']) $this->remember(array_merge($msg['to'], $msg['cc'], $msg['bcc']));
        } catch (\Throwable $e) {}
        return ['warn' => $warn, 'contacts' => $this->contacts()];
    }

    public function unschedule(array $i): array
    {
        $m = $this->mail(); $mid = (string)$i['mid'];
        foreach ($this->store->jobs() as $id => $j) if ($j['type'] === 'send' && $j['mid'] === $mid) {
            if (!Store::claim($this->store->queue, $id)) throw new \RuntimeException('This message is being sent right now');
            $f = $m->role('scheduled'); $new = 0;
            if ($u = $m->findByMid($f, $mid)) { $m->flag([['f' => $f, 'u' => $u]], ['\\Draft'], []); $new = $m->move([['f' => $f, 'u' => $u]], 'drafts')[0]['u'][0] ?? 0; }
            Store::finish($this->store->queue, $id);
            return ['f' => $m->role('drafts'), 'u' => $new];
        }
        throw new \RuntimeException('This message was already sent');
    }

    public function quote(array $i): array { return $this->mail()->quote((string)$i['f'], (int)$i['u'], !empty($i['attach']), !empty($i['img'])); }

    /** Copy a whole message to the upload area, to forward it as a file. */
    public function attach(array $i): array
    {
        $raw = $this->mail()->raw((string)$i['f'], (int)$i['u']); $h = Mime::parseHeaders(substr($raw, 0, 65536));
        $n = trim(preg_replace('#[\\\\/:*?"<>|\x00-\x1f]+#', ' ', Mime::header($h['subject'][0] ?? '')));
        return ['file' => $this->store->upload(mb_substr($n ?: 'message', 0, 80) . '.eml', 'message/rfc822', $raw)];
    }

    /** Upload in small raw chunks, which works whatever PHP's upload limits are. */
    public function upload(array $g): array
    {
        $id = (string)($g['id'] ?? ''); $data = (string)file_get_contents('php://input');
        if ($id === '') {
            $name = trim(mb_substr(basename(str_replace('\\', '/', mb_scrub((string)($g['name'] ?? '')))), 0, 200)) ?: 'file';
            return $this->store->upload($name, substr((string)($g['type'] ?? ''), 0, 100), $data, !empty($g['inline']));
        }
        $p = $this->store->upPath($id); $m = $this->store->upMeta($id);
        if (!$m) throw new \RuntimeException('Upload was interrupted');
        if (filesize($p) !== (int)($g['at'] ?? -1)) throw new \RuntimeException('Upload was interrupted');
        if (filesize($p) + strlen($data) > $this->cfg['max_message_mb'] * 1048576) throw new \RuntimeException("Files can be up to {$this->cfg['max_message_mb']} MB");
        if (file_put_contents($p, $data, FILE_APPEND) !== strlen($data)) throw new \RuntimeException('Could not save (is the disk quota full?)');
        clearstatcache(); $m['size'] = filesize($p);
        Store::put("$p.json", json_encode($m));
        return $m;
    }

    // ---- settings, labels, contacts, folders ----

    public function settings(array $i): array
    {
        $s = $this->set;
        foreach (['name' => 100, 'address' => 200] as $k => $n) if (isset($i[$k])) $s[$k] = mb_substr(trim(preg_replace('/[\r\n]+/', ' ', (string)$i[$k])), 0, $n);
        if (isset($i['sigs'])) $s['sigs'] = array_map(fn($t) => ['name' => mb_substr(trim((string)$t['name']), 0, 60) ?: 'Signature', 'html' => (new Html(true))->clean(mb_substr((string)$t['html'], 0, 200000))], array_slice(array_values((array)$i['sigs']), 0, 20));
        foreach (['sigNew', 'sigReply'] as $k) { if (isset($i[$k])) $s[$k] = (int)$i[$k]; if ($s[$k] >= count($s['sigs'])) $s[$k] = $s['sigs'] ? 0 : -1; if ($s[$k] < -1 || (isset($i['sigs']) && !$this->set['sigs'] && $s['sigs'])) $s[$k] = 0; }
        if (isset($i['tabs'])) $s['tabs'] = array_values(array_intersect(array_keys(Mail::CATS), (array)$i['tabs']));
        if (isset($i['always']['a'], $i['always']['cat']) && filter_var($i['always']['a'], FILTER_VALIDATE_EMAIL)) $s['cats'] = array_slice([strtolower($i['always']['a']) => (string)$i['always']['cat']] + $s['cats'], 0, 1000, true);
        if (isset($i['block']) && filter_var($i['block'], FILTER_VALIDATE_EMAIL)) $s['blocked'] = array_slice(array_values(array_unique(array_merge($s['blocked'], [strtolower($i['block'])]))), -1000);
        if (isset($i['unblock'])) $s['blocked'] = array_values(array_diff($s['blocked'], [strtolower((string)$i['unblock'])]));
        foreach (['fontColor' => '/^(#[0-9a-f]{6})?$/i', 'font' => '/^[A-Za-z ,-]{0,60}$/', 'fontSize' => '/^[1-7]?$/', 'wall' => '/^[a-z]{0,12}$/'] as $k => $re) if (isset($i[$k]) && preg_match($re, (string)$i[$k])) $s[$k] = (string)$i[$k];
        foreach (['theme' => ['auto', 'light', 'dark'], 'density' => ['default', 'comfortable', 'compact'], 'inbox' => ['default', 'important', 'unread', 'starred', 'priority'], 'pane' => ['none', 'right', 'below'], 'advance' => ['list', 'next'], 'images' => ['ask', 'always'], 'undo' => [0, 5, 10, 20, 30], 'page' => [25, 50, 100]] as $k => $ok)
            if (isset($i[$k]) && in_array($i[$k], $ok, true)) $s[$k] = $i[$k];
        foreach (['keys', 'notify', 'swipe', 'markers', 'conv', 'snippets', 'hover', 'btnText', 'replyAll', 'sendArchive', 'autoContacts', 'full', 'pics', 'sendPic'] as $k) if (isset($i[$k])) $s[$k] = (bool)$i[$k];
        if (isset($i['trust']) && filter_var($i['trust'], FILTER_VALIDATE_EMAIL)) $s['trusted'] = array_slice(array_values(array_unique(array_merge($s['trusted'], [strtolower($i['trust'])]))), -500);
        if (isset($i['templates'])) $s['templates'] = array_map(fn($t) => ['name' => mb_substr((string)$t['name'], 0, 100), 'subject' => mb_substr((string)($t['subject'] ?? ''), 0, 300),
            'html' => (new Html(true))->clean((string)$t['html'])], array_slice(array_values((array)$i['templates']), 0, 100));
        if (isset($i['labels'])) {
            $l = [];
            foreach (array_slice((array)$i['labels'], 0, 14) as $x) {
                $n = trim(mb_substr((string)$x['name'], 0, 40)); if ($n === '') continue;
                $id = preg_match('/^xl_[a-z0-9]{6}$/', (string)($x['id'] ?? '')) ? $x['id'] : 'xl_' . substr(bin2hex(random_bytes(3)), 0, 6);
                $l[] = ['id' => $id, 'name' => $n, 'color' => preg_match('/^#[0-9a-f]{6}$/i', (string)($x['color'] ?? '')) ? $x['color'] : '#00806a', 'hide' => !empty($x['hide'])];
            }
            $s['labels'] = $l;
        }
        if (isset($i['labels']) && count((array)$i['labels']) > 14) throw new \RuntimeException('You can have up to 14 labels. Use folders for more.');
        $this->store->write('settings', $s); $this->set = $s;
        return ['set' => $s];
    }

    private function labelId(string $x): string
    {
        foreach ($this->set['labels'] as $l) if ($l['id'] === $x) return $x;
        throw new \RuntimeException('This label no longer exists');
    }

    private function contacts(): array { return array_values($this->store->read('contacts')); }

    private function remember(array $l): void
    {
        $c = $this->store->read('contacts');
        foreach ($l as $x) {
            $k = strtolower($x['a']); $o = $c[$k] ?? ['n' => '', 'a' => $x['a'], 'c' => 0];
            if ($o['n'] === '') $o['n'] = $x['n'];
            $o['c']++; $c[$k] = $o;
        }
        $this->store->write('contacts', array_slice($c, -3000, null, true));
    }

    public function contact(array $i): array
    {
        $c = $this->store->read('contacts');
        if (!empty($i['del'])) unset($c[strtolower((string)$i['del'])]);
        else {
            $a = trim((string)($i['a'] ?? ''));
            if (!filter_var($a, FILTER_VALIDATE_EMAIL)) throw new \RuntimeException('Enter a valid email address');
            if (!empty($i['old']) && strcasecmp($i['old'], $a)) unset($c[strtolower($i['old'])]);
            $k = strtolower($a);
            $c[$k] = ['n' => mb_substr(trim((string)($i['n'] ?? '')), 0, 120), 'a' => $a, 'c' => $c[$k]['c'] ?? 0, 'p' => mb_substr(trim((string)($i['p'] ?? '')), 0, 40)];
        }
        $this->store->write('contacts', $c);
        return ['contacts' => array_values($c)];
    }

    public function folder(array $i): array
    {
        $m = $this->mail();
        switch ($i['op'] ?? '') {
            case 'create': $m->create((string)$i['name']); break;
            case 'rename': $m->rename((string)$i['f'], (string)$i['name']); break;
            case 'delete': $m->remove((string)$i['f']); break;
            default: throw new \RuntimeException('Unknown action');
        }
        return ['folders' => array_values($m->folders(true))];
    }

    // ---- input helpers ----

    private static function uids($u): array
    {
        $u = array_values(array_filter(array_map('intval', (array)$u), fn($x) => $x > 0));
        if (!$u || count($u) > 5000) throw new \RuntimeException('No messages selected');
        return $u;
    }

    private static function items(array $i): array
    {
        $r = [];
        foreach ((array)($i['items'] ?? []) as $x) $r[(string)$x['f']] = array_merge($r[(string)$x['f']] ?? [], self::uids($x['u']));
        if (!$r) throw new \RuntimeException('No messages selected');
        return array_map(fn($f, $u) => ['f' => (string)$f, 'u' => $u], array_keys($r), $r);
    }
}
