<?php
namespace XMail;

/** Decoding of incoming messages and building of outgoing ones. */
final class Mime
{
    public static function utf8(string $s, ?string $cs): string
    {
        $cs = strtolower(trim((string)$cs, " \"'"));
        if ($cs === '' || $cs === 'us-ascii' || $cs === 'utf-8' || $cs === 'utf8') {
            if (mb_check_encoding($s, 'UTF-8')) return $s;
            $cs = in_array($cs, ['utf-8', 'utf8'], true) ? 'utf-8' : 'windows-1252';
        }
        if ($cs === 'iso-8859-1') $cs = 'windows-1252';
        if ($cs === 'ks_c_5601-1987') $cs = 'cp949';
        if ($cs === 'gb2312') $cs = 'gbk';
        $r = @iconv($cs, 'UTF-8//IGNORE', $s);
        if ($r === false || $r === '') {
            try { $r = mb_convert_encoding($s, 'UTF-8', $cs); } catch (\Throwable $e) { $r = false; }
        }
        return mb_scrub(is_string($r) && $r !== '' ? $r : $s, 'UTF-8');
    }

    public static function body(string $s, ?string $enc): string
    {
        switch (strtolower((string)$enc)) {
            case 'base64': return (string)base64_decode(preg_replace('/[^A-Za-z0-9+\/=]/', '', $s));
            case 'quoted-printable': return quoted_printable_decode($s);
        }
        return $s;
    }

    /** Decode RFC 2047 encoded words. */
    public static function header(string $s): string
    {
        $s = preg_replace('/\r?\n[ \t]+/', ' ', $s);
        $s = preg_replace('/(\?=)\s+(=\?)/', '$1$2', $s);
        $out = preg_replace_callback('/(?:=\?[^?\s]+\?[bq]\?[^?]*\?=)+/i', function ($m) {
            preg_match_all('/=\?([^?]+)\?([bq])\?([^?]*)\?=/i', $m[0], $w, PREG_SET_ORDER);
            $r = ''; $raw = ''; $cur = null;
            foreach ($w as $x) {
                $cs = strtolower(explode('*', $x[1])[0]);
                $d = strtolower($x[2]) === 'b' ? base64_decode($x[3]) : quoted_printable_decode(str_replace('_', ' ', $x[3]));
                if ($cur !== null && $cur !== $cs) { $r .= self::utf8($raw, $cur); $raw = ''; }
                $cur = $cs; $raw .= $d;
            }
            return $r . self::utf8($raw, $cur);
        }, $s);
        return trim(self::utf8($out ?? $s, 'utf-8'));
    }

    public static function parseHeaders(string $raw): array
    {
        $h = [];
        foreach (preg_split('/\r?\n(?![ \t])/', rtrim($raw)) as $l) {
            $p = strpos($l, ':');
            if ($p) $h[strtolower(trim(substr($l, 0, $p)))][] = trim(substr($l, $p + 1));
        }
        return $h;
    }

    /** @return array<array{n:string,a:string}> */
    public static function addresses(?string $s): array
    {
        $out = []; $cur = ''; $q = false; $ang = false; $dep = 0;
        $s = preg_replace('/\r?\n[ \t]*/', ' ', (string)$s);
        for ($i = 0, $n = strlen($s); $i <= $n; $i++) {
            $c = $i < $n ? $s[$i] : ',';
            if ($i < $n) {
                if ($c === '\\' && $q) { $cur .= $c . ($s[++$i] ?? ''); continue; }
                if ($c === '"') $q = !$q;
                elseif (!$q && $c === '<') $ang = true;
                elseif (!$q && $c === '>') $ang = false;
                elseif (!$q && $c === '(') $dep++;
                elseif (!$q && $c === ')') $dep = max(0, $dep - 1);
                if ($q || $ang || $dep || ($c !== ',' && $c !== ';')) { $cur .= $c; continue; }
            }
            $t = trim($cur); $cur = '';
            if ($t === '') continue;
            if (preg_match('/^(.*)<([^<>]*)>\s*(?:\(.*\))?$/s', $t, $m)) { $name = trim($m[1]); $a = trim($m[2]); }
            elseif (preg_match('/^(\S+@\S+)\s*(?:\((.*)\))?$/s', $t, $m)) { $a = $m[1]; $name = $m[2] ?? ''; }
            else continue;
            if (strlen($name) > 1 && $name[0] === '"' && substr($name, -1) === '"') $name = stripslashes(substr($name, 1, -1));
            $name = trim(self::header($name), " \t\"'");
            if ($a === '') continue;
            $out[] = ['n' => strcasecmp($name, $a) ? $name : '', 'a' => self::utf8($a, 'utf-8')];
        }
        return $out;
    }

    private static function params($p): array
    {
        $r = []; $cont = [];
        if (!is_array($p)) return $r;
        for ($i = 0; $i + 1 < count($p); $i += 2) {
            $k = strtolower((string)$p[$i]); $v = (string)$p[$i + 1];
            if (preg_match('/^([^*]+)\*(?:(\d+)(\*)?)?$/', $k, $m)) {
                $cont[$m[1]][(int)($m[2] ?? 0)] = [$v, !isset($m[2]) || $m[2] === '' || !empty($m[3])];
            } else $r[$k] = self::header($v);
        }
        foreach ($cont as $k => $parts) {
            ksort($parts); $cs = 'utf-8'; $val = '';
            foreach ($parts as $i => [$v, $enc]) {
                if ($i === 0 && $enc && preg_match("/^([^']*)'[^']*'(.*)$/s", $v, $m)) { $cs = $m[1]; $v = $m[2]; }
                $val .= $enc ? rawurldecode($v) : $v;
            }
            $r[$k] = self::utf8($val, $cs);
        }
        return $r;
    }

    /** Flatten BODYSTRUCTURE into leaf parts. */
    public static function parts($bs, string $num = '', string $parent = '', int $alt = 0): array
    {
        if (!is_array($bs) || !$bs) return [];
        if (is_array($bs[0])) {
            $sub = 'mixed'; $kids = [];
            foreach ($bs as $x) { if (is_array($x) && $sub === 'mixed') $kids[] = $x; else { $sub = strtolower((string)$x); break; } }
            $out = [];
            foreach ($kids as $i => $k) {
                foreach (self::parts($k, ($num === '' ? '' : "$num.") . ($i + 1), $sub, $sub === 'alternative' ? $i + 1 : $alt) as $p) $out[] = $p;
            }
            return $out;
        }
        $type = strtolower((string)$bs[0]); $st = strtolower((string)($bs[1] ?? 'plain'));
        $di = $type === 'text' ? 9 : ($type === 'message' && $st === 'rfc822' ? 11 : 8);
        $disp = is_array($bs[$di] ?? null) ? $bs[$di] : [];
        $par = self::params($bs[2] ?? null); $dp = self::params($disp[1] ?? null);
        $name = $dp['filename'] ?? $par['name'] ?? '';
        $d = strtolower((string)($disp[0] ?? ''));
        $isText = $type === 'text' && in_array($st, ['plain', 'html'], true) && $d !== 'attachment' && $name === '';
        if ($name === '' && !$isText) $name = $st === 'rfc822' ? 'message.eml' : ($st === 'calendar' ? 'invite.ics' : 'attachment');
        return [['num' => $num === '' ? '1' : $num, 'type' => "$type/$st", 'cs' => $par['charset'] ?? '', 'cid' => trim((string)($bs[3] ?? ''), '<> '),
            'enc' => strtolower((string)($bs[5] ?? '')), 'size' => (int)($bs[6] ?? 0), 'name' => $name, 'text' => $isText, 'inline' => $d === 'inline', 'parent' => $parent]];
    }

    /** Pick the body parts to show: HTML when an alternative offers it, else plain text. */
    public static function textParts(array $parts): array
    {
        $t = array_values(array_filter($parts, fn($p) => $p['text']));
        $hasHtml = (bool)array_filter($t, fn($p) => $p['type'] === 'text/html');
        return array_values(array_filter($t, fn($p) => !($hasHtml && $p['type'] === 'text/plain' && $p['parent'] === 'alternative')));
    }

    public static function htmlToText(string $h): string
    {
        $h = preg_replace('#<(style|script|head|title)\b.*?</\1\s*>#is', '', $h) ?? $h;
        $h = preg_replace('/\s+/u', ' ', $h) ?? $h;
        $h = preg_replace('#<a\b[^>]*href="(https?:[^"]+)"[^>]*>(.*?)</a>#is', '$2 <$1>', $h) ?? $h;
        $h = preg_replace_callback('#<([^<>]{0,2000}?)>#', function ($m) {
            if (preg_match('/^https?:/', $m[1])) return '&lt;' . $m[1] . '&gt;';
            if (preg_match('#^(br|/p|/div|/tr|/h[1-6]|/ul|/ol|/blockquote)\b#i', $m[1])) return "\n";
            return stripos($m[1], 'li') === 0 && !preg_match('/^link/i', $m[1]) ? "\n- " : '';
        }, $h) ?? $h;
        $h = html_entity_decode($h, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $h = str_replace("\u{a0}", ' ', $h);
        return trim(preg_replace(["/[ \t]+\n/", "/\n[ \t]+/", "/\n{3,}/"], ["\n", "\n", "\n\n"], $h));
    }

    public static function enc(string $s): string
    {
        $s = trim(preg_replace('/[\r\n\0]+/', ' ', $s));
        if (!preg_match('/[^\x20-\x7e]/', $s) && strpos($s, '=?') === false) return $s;
        $out = [];
        foreach (mb_str_split($s, 14, 'UTF-8') as $c) $out[] = '=?UTF-8?B?' . base64_encode($c) . '?=';
        return implode("\r\n ", $out);
    }

    public static function addrHeader(array $list): string
    {
        $o = [];
        foreach ($list as $x) {
            $n = trim(preg_replace('/[\r\n\0]+/', ' ', $x['n'] ?? ''));
            if ($n === '') $o[] = $x['a'];
            else $o[] = (preg_match('/[^\x20-\x7e]/', $n) ? self::enc($n) : '"' . addcslashes($n, '"\\') . '"') . " <{$x['a']}>";
        }
        return implode(",\r\n ", $o);
    }

    private static function param(string $k, string $v): string
    {
        $v = str_replace(["\r", "\n", "\0", '"', '\\'], '', $v);
        if (!preg_match('/[^\x20-\x7e]/', $v)) return "$k=\"$v\"";
        return "$k*=UTF-8''" . rawurlencode($v);
    }

    private static function wrap(string $sub, array $parts): string
    {
        $b = '=_xm_' . bin2hex(random_bytes(12));
        $r = "Content-Type: multipart/$sub; boundary=\"$b\"\r\n\r\n";
        foreach ($parts as $p) $r .= "--$b\r\n$p\r\n";
        return $r . "--$b--\r\n";
    }

    /**
     * Build a complete message.
     * $m: from, replyTo, to, cc, bcc (address lists), subject, html, mid, irt, refs, extra (header => value),
     *     files [['name','type','path','cid'?]]
     */
    public static function build(array $m): string
    {
        $h = ['Date: ' . date('r'), 'From: ' . self::addrHeader([$m['from']])];
        foreach (['to' => 'To', 'cc' => 'Cc', 'bcc' => 'Bcc', 'replyTo' => 'Reply-To'] as $k => $n) if (!empty($m[$k])) $h[] = "$n: " . self::addrHeader($m[$k]);
        $h[] = 'Subject: ' . self::enc($m['subject'] ?? '');
        $h[] = 'Message-ID: ' . $m['mid'];
        if (!empty($m['irt'])) $h[] = 'In-Reply-To: ' . $m['irt'];
        if (!empty($m['refs'])) $h[] = 'References: ' . implode("\r\n ", $m['refs']);
        foreach ($m['extra'] ?? [] as $k => $v) $h[] = "$k: $v";
        $h[] = 'User-Agent: X Mail'; $h[] = 'MIME-Version: 1.0';

        $text = fn(string $t, string $b) => "Content-Type: text/$t; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n"
            . quoted_printable_encode(preg_replace('/\r\n|\r|\n/', "\r\n", $b));
        $file = function (array $f) {
            $type = preg_match('#^[a-z0-9.+-]+/[a-z0-9.+-]+$#i', $f['type']) && stripos($f['type'], 'multipart/') !== 0 ? $f['type'] : 'application/octet-stream';
            if (stripos($type, 'message/') === 0) $type = 'application/octet-stream';
            $r = "Content-Type: $type; " . self::param('name', $f['name']) . "\r\nContent-Transfer-Encoding: base64\r\n";
            if (!empty($f['cid'])) $r .= "Content-ID: <{$f['cid']}>\r\n";
            return $r . 'Content-Disposition: ' . (empty($f['cid']) ? 'attachment' : 'inline') . '; ' . self::param('filename', $f['name'])
                . "\r\n\r\n" . chunk_split(base64_encode((string)file_get_contents($f['path'])));
        };
        $inl = array_filter($m['files'] ?? [], fn($f) => !empty($f['cid']));
        $att = array_filter($m['files'] ?? [], fn($f) => empty($f['cid']));
        $html = $text('html', '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' . $m['html'] . '</body></html>');
        if ($inl) $html = self::wrap('related', array_merge([$html], array_map($file, $inl)));
        $body = self::wrap('alternative', [$text('plain', self::htmlToText($m['html'])), $html]);
        if ($att) $body = self::wrap('mixed', array_merge([$body], array_map($file, $att)));
        return implode("\r\n", $h) . "\r\n" . $body;
    }
}
