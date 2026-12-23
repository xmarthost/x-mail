<?php
namespace XMail;

class ImapError extends \RuntimeException {}
class ImapAuthError extends ImapError {}

/** Small dependency-free IMAP4rev1 client. The PHP imap extension is not needed. */
final class Imap
{
    private $s;
    private int $tag = 0;
    public array $caps = [];
    public ?string $selected = null;
    public array $box = [];

    public function __construct(string $host, int $port, bool $ssl = false, int $timeout = 30)
    {
        // The server certificate never matches "127.0.0.1", so it is only checked for remote hosts.
        $local = in_array($host, ['127.0.0.1', '::1', 'localhost'], true);
        $ctx = stream_context_create(['ssl' => ['verify_peer' => !$local, 'verify_peer_name' => !$local]]);
        $s = @stream_socket_client(($ssl ? 'ssl' : 'tcp') . "://$host:$port", $no, $err, 10, STREAM_CLIENT_CONNECT, $ctx);
        if (!$s) throw new ImapError("Mail server is not reachable ($err)");
        stream_set_timeout($s, $timeout);
        $this->s = $s;
        $greet = $this->readResponse()[0];
        if (!preg_match('/^\* (OK|PREAUTH)/i', $greet)) throw new ImapError('Mail server refused the connection');
    }

    public function login(string $user, string $pass): void
    {
        [$st, $text] = $this->run(['LOGIN ', $this->str($user), ' ', $this->str($pass)], $un);
        if ($st !== 'OK') throw new ImapAuthError('Mail server rejected the login');
        if (preg_match('/\[CAPABILITY ([^\]]+)\]/i', $text, $m)) {
            $this->caps = explode(' ', strtoupper($m[1]));
        } else {
            foreach ($this->cmd(['CAPABILITY']) as $u) {
                if (strtoupper((string)($u[0] ?? '')) === 'CAPABILITY') $this->caps = array_map('strtoupper', array_slice($u, 1));
            }
        }
    }

    public function has(string $cap): bool { return in_array(strtoupper($cap), $this->caps, true); }

    public function close(): void
    {
        if ($this->s) { @fwrite($this->s, "ZZ LOGOUT\r\n"); @fclose($this->s); $this->s = null; }
    }

    /** Encode a string argument: quoted when it is simple, otherwise a literal. */
    public function str(string $v)
    {
        if (preg_match('/[^\x20-\x7e]/', $v) || strlen($v) > 900) return ['lit' => $v];
        return '"' . addcslashes($v, '"\\') . '"';
    }

    /** Run a command and return parsed untagged responses. Throws on NO and BAD. */
    public function cmd(array $parts, ?string &$okText = null): array
    {
        [$st, $text] = $this->run($parts, $un);
        $okText = $text;
        if ($st !== 'OK') throw new ImapError(trim(preg_replace('/^\[[^\]]*\]\s*/', '', $text)) ?: 'Mail server error');
        return $un;
    }

    private function run(array $parts, ?array &$un): array
    {
        $tag = 'X' . (++$this->tag);
        $buf = "$tag ";
        foreach ($parts as $p) {
            if (is_array($p)) {
                $plus = $this->has('LITERAL+');
                $buf .= '{' . strlen($p['lit']) . ($plus ? '+' : '') . "}\r\n";
                if (!$plus) {
                    $this->write($buf);
                    $buf = '';
                    $r = $this->readResponse()[0];
                    if ($r === '' || $r[0] !== '+') throw new ImapError('Mail server refused the data');
                }
                $buf .= $p['lit'];
            } else {
                if (strpbrk($p, "\r\n") !== false) throw new ImapError('Invalid character in request');
                $buf .= $p;
            }
        }
        $this->write($buf . "\r\n");
        $un = [];
        while (true) {
            [$line, $lits] = $this->readResponse();
            if (strncmp($line, "$tag ", strlen($tag) + 1) === 0) {
                $rest = substr($line, strlen($tag) + 1);
                $sp = strpos($rest, ' ');
                return $sp === false ? [strtoupper($rest), ''] : [strtoupper(substr($rest, 0, $sp)), substr($rest, $sp + 1)];
            }
            if (strncmp($line, '* ', 2) === 0) {
                $body = substr($line, 2);
                if (preg_match('/^(OK|NO|BAD|BYE|PREAUTH)\b\s*(.*)$/is', $body, $m)) { $un[] = [strtoupper($m[1]), $m[2]]; continue; }
                $pos = 0;
                $un[] = $this->parse($body, $lits, $pos);
            }
        }
    }

    private function write(string $d): void
    {
        for ($o = 0, $n = strlen($d); $o < $n; $o += $w) {
            $w = @fwrite($this->s, $o ? substr($d, $o) : $d);
            if (!$w) throw new ImapError('Connection to the mail server was lost');
        }
    }

    private function readResponse(): array
    {
        $line = ''; $lits = [];
        while (true) {
            $l = '';
            do {
                $c = fgets($this->s, 65536);
                if ($c === false) throw new ImapError('Connection to the mail server was lost');
                $l .= $c;
            } while (substr($c, -1) !== "\n");
            $l = rtrim($l, "\r\n");
            if (preg_match('/~?\{(\d+)\}$/', $l, $m)) {
                $line .= substr($l, 0, -strlen($m[0])) . "\0" . count($lits) . "\0";
                $need = (int)$m[1]; $chunks = [];
                while ($need > 0) {
                    $c = fread($this->s, min($need, 262144));
                    if ($c === false || $c === '') throw new ImapError('Connection to the mail server was lost');
                    $chunks[] = $c; $need -= strlen($c);
                }
                $lits[] = implode('', $chunks);
                continue;
            }
            return [$line . $l, $lits];
        }
    }

    private function parse(string $s, array $lits, int &$i): array
    {
        $out = []; $n = strlen($s);
        while ($i < $n) {
            $c = $s[$i];
            if ($c === ' ') { $i++; }
            elseif ($c === '(') { $i++; $out[] = $this->parse($s, $lits, $i); }
            elseif ($c === ')') { $i++; return $out; }
            elseif ($c === "\0") { $e = strpos($s, "\0", $i + 1); $out[] = $lits[(int)substr($s, $i + 1, $e - $i - 1)]; $i = $e + 1; }
            elseif ($c === '"') {
                $v = ''; $i++;
                while ($i < $n && $s[$i] !== '"') {
                    if ($s[$i] === '\\') $i++;
                    $k = strcspn($s, '"\\', $i + 1) + 1;
                    $v .= substr($s, $i, $k); $i += $k;
                }
                $i++; $out[] = $v;
            } else {
                $st = $i;
                while ($i < $n && strpos(" ()\"\0", $s[$i]) === false) {
                    if ($s[$i] === '[') { $e = strpos($s, ']', $i); $i = $e === false ? $n : $e; }
                    $i++;
                }
                $a = substr($s, $st, $i - $st);
                $out[] = strcasecmp($a, 'NIL') === 0 ? null : $a;
            }
        }
        return $out;
    }

    public function select(string $folder, bool $ro = false): array
    {
        $key = ($ro ? 'r:' : 'w:') . $folder;
        if ($this->selected === $key || $this->selected === 'w:' . $folder) return $this->box;
        $this->selected = null;
        $un = $this->cmd([$ro ? 'EXAMINE ' : 'SELECT ', $this->str($folder)]);
        $b = ['exists' => 0, 'uidvalidity' => 0, 'uidnext' => 0];
        foreach ($un as $u) {
            if (($u[0] ?? '') === 'OK' && preg_match('/\[(UIDVALIDITY|UIDNEXT) (\d+)\]/i', $u[1], $m)) $b[strtolower($m[1])] = (int)$m[2];
            elseif (is_string($u[1] ?? null) && strtoupper($u[1]) === 'EXISTS') $b['exists'] = (int)$u[0];
        }
        $this->selected = $key;
        return $this->box = $b;
    }

    public static function set(array $uids): string
    {
        $uids = array_values(array_unique(array_filter(array_map('intval', $uids), fn($u) => $u > 0)));
        if (!$uids) throw new ImapError('No messages selected');
        sort($uids);
        $out = [];
        for ($i = 0, $n = count($uids); $i < $n; $i = $j + 1) {
            $j = $i;
            while ($j + 1 < $n && $uids[$j + 1] === $uids[$j] + 1) $j++;
            $out[] = $i === $j ? $uids[$i] : $uids[$i] . ':' . $uids[$j];
        }
        return implode(',', $out);
    }

    /** @return array<int,array<string,mixed>> keyed by UID */
    public function fetch(array $uids, string $items): array
    {
        if (!$uids) return [];
        $res = [];
        foreach (array_chunk($uids, 400) as $chunk) {
            foreach ($this->cmd(['UID FETCH ' . self::set($chunk) . " ($items)"]) as $u) {
                if (strtoupper((string)($u[1] ?? '')) !== 'FETCH') continue;
                $row = [];
                for ($i = 0, $a = $u[2]; $i + 1 < count($a); $i += 2) {
                    $row[preg_replace('/ \(.*?\)/', '', strtoupper((string)$a[$i]))] = $a[$i + 1];
                }
                if (isset($row['UID'])) $res[(int)$row['UID']] = ($res[(int)$row['UID']] ?? []) + $row;
            }
        }
        return $res;
    }

    public function search(array $crit): array
    {
        $r = [];
        foreach ($this->cmd(array_merge(['UID SEARCH CHARSET UTF-8 '], $crit)) as $u) {
            if (strtoupper((string)($u[0] ?? '')) === 'SEARCH') $r = array_merge($r, array_map('intval', array_slice($u, 1)));
        }
        return $r;
    }

    /** @return int[][] one UID list per conversation */
    public function threads(array $crit): array
    {
        $alg = $this->has('THREAD=REFS') ? 'REFS' : ($this->has('THREAD=REFERENCES') ? 'REFERENCES' : null);
        if (!$alg) return array_map(fn($u) => [$u], $this->search($crit));
        $out = [];
        foreach ($this->cmd(array_merge(["UID THREAD $alg UTF-8 "], $crit)) as $u) {
            if (strtoupper((string)($u[0] ?? '')) !== 'THREAD') continue;
            foreach (array_slice($u, 1) as $t) {
                $flat = [];
                array_walk_recursive($t, function ($v) use (&$flat) { $flat[] = (int)$v; });
                sort($flat);
                if ($flat) $out[] = $flat;
            }
        }
        return $out;
    }

    public function store(array $uids, string $op, array $flags): void
    {
        foreach ($flags as $f) if (!preg_match('/^\\\\?[A-Za-z0-9_$-]+$/', $f)) throw new ImapError('Invalid flag');
        $this->cmd(['UID STORE ' . self::set($uids) . ' ' . ($op === '-' ? '-' : '+') . 'FLAGS.SILENT (' . implode(' ', $flags) . ')']);
    }

    /** Move messages. Returns the new UIDs when the server reports them. */
    public function move(array $uids, string $to): array
    {
        $set = self::set($uids);
        if ($this->has('MOVE')) {
            $un = $this->cmd(["UID MOVE $set ", $this->str($to)], $ok);
        } else {
            $un = $this->cmd(["UID COPY $set ", $this->str($to)], $ok);
            $this->store($uids, '+', ['\\Deleted']);
            $this->expunge($uids);
        }
        $txt = $ok;
        foreach ($un as $u) if (($u[0] ?? '') === 'OK') $txt .= ' ' . $u[1];
        return preg_match('/\[COPYUID \d+ \S+ (\S+?)\]/i', $txt, $m) ? self::expand($m[1]) : [];
    }

    public static function expand(string $set): array
    {
        $r = [];
        foreach (explode(',', $set) as $p) {
            $x = array_map('intval', explode(':', $p));
            $r = array_merge($r, isset($x[1]) ? range($x[0], $x[1]) : [$x[0]]);
        }
        return $r;
    }

    public function expunge(array $uids): void
    {
        // Without UIDPLUS a plain EXPUNGE could remove messages another client marked, so leave them flagged.
        if ($this->has('UIDPLUS')) $this->cmd(['UID EXPUNGE ' . self::set($uids)]);
    }

    /** UIDs by arrival, newest first, or null when the server cannot sort. */
    public function newest(array $crit): ?array
    {
        if (!$this->has('SORT')) return null;
        $r = [];
        foreach ($this->cmd(array_merge(['UID SORT (REVERSE ARRIVAL) UTF-8 '], $crit)) as $u) {
            if (strtoupper((string)($u[0] ?? '')) === 'SORT') array_push($r, ...array_map('intval', array_slice($u, 1)));
        }
        return $r;
    }

    public function append(string $folder, string $msg, array $flags = ['\\Seen'], ?int $date = null): int
    {
        $this->cmd(['APPEND ', $this->str($folder), ' (' . implode(' ', $flags) . ') ' . ($date ? '"' . date('d-M-Y H:i:s O', $date) . '" ' : ''), ['lit' => $msg]], $ok);
        return preg_match('/\[APPENDUID \d+ (\d+)\]/i', $ok, $m) ? (int)$m[1] : 0;
    }

    public function folders(): array
    {
        $ext = $this->has('LIST-STATUS') && $this->has('SPECIAL-USE');
        $un = $this->cmd($ext ? ['LIST "" "*" RETURN (SPECIAL-USE STATUS (MESSAGES UNSEEN))'] : ['LIST "" "*"']);
        $f = [];
        foreach ($un as $u) {
            $k = strtoupper((string)($u[0] ?? ''));
            if ($k === 'LIST') {
                $fl = array_map('strtolower', $u[1]);
                if (in_array('\\nonexistent', $fl, true)) continue;
                $f[(string)$u[3]] = ['id' => (string)$u[3], 'sep' => (string)($u[2] ?? '.'), 'flags' => $fl, 'total' => 0, 'unread' => 0,
                    'sel' => !in_array('\\noselect', $fl, true)];
            }
        }
        $stat = $un;
        if (!$ext) {
            $stat = [];
            foreach ($f as $id => $x) if ($x['sel']) $stat = array_merge($stat, $this->cmd(['STATUS ', $this->str((string)$id), ' (MESSAGES UNSEEN)']));
        }
        foreach ($stat as $u) {
            if (strtoupper((string)($u[0] ?? '')) !== 'STATUS' || !isset($f[(string)$u[1]])) continue;
            for ($i = 0; $i + 1 < count($u[2]); $i += 2) {
                $f[(string)$u[1]][strtoupper($u[2][$i]) === 'UNSEEN' ? 'unread' : 'total'] = (int)$u[2][$i + 1];
            }
        }
        return $f;
    }
}
