<?php
namespace XMail;

/**
 * Sender pictures: another mailbox of this account, then Gravatar, then the company's BIMI logo.
 * Lookups run on the server, so senders and picture hosts never see the reader. Results, including
 * "none", are cached per cPanel account for two weeks.
 */
final class Pics
{
    private const FREE = '/^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|zoho|yandex|mail)\./';
    private string $dir;

    public function __construct(private Store $store)
    {
        $this->dir = dirname($store->queue) . '/pics';
        if (!is_dir($this->dir)) @mkdir($this->dir, 0700);
    }

    /** Accept only small, real bitmaps. */
    public static function data(string $b64, int $max): string
    {
        $b = base64_decode(preg_replace('/\s+/', '', $b64), true);
        if ($b === false || $b === '' || strlen($b) > $max) return '';
        $i = @getimagesizefromstring($b);
        return $i && in_array($i['mime'], ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true) && $i[0] <= 512 && $i[1] <= 512 ? "data:{$i['mime']};base64," . base64_encode($b) : '';
    }

    /** @return array<string,string> address => data URI, or '' when there is none */
    public function find(array $list): array
    {
        $out = []; $ask = []; $t0 = microtime(true);
        foreach (array_slice(array_unique(array_map(fn($a) => strtolower(trim((string)$a)), $list)), 0, 60) as $a) {
            if (!filter_var($a, FILTER_VALIDATE_EMAIL)) continue;
            $own = json_decode((string)@file_get_contents(dirname($this->store->dir) . '/' . basename(Store::slug($a)) . '/picture.json'), true);
            if (!empty($own['big'])) { $out[$a] = self::data($own['big'], 60000); continue; }
            $f = $this->file($a);
            if (is_file($f) && filemtime($f) > time() - 14 * 86400) $out[$a] = (string)file_get_contents($f);
            else $ask[] = $a;
        }
        $ask = array_slice($ask, 0, 30);
        if ($ask && function_exists('curl_multi_init')) {
            $url = [];
            foreach ($ask as $a) $url[$a] = 'https://gravatar.com/avatar/' . hash('sha256', $a) . '?s=80&d=404&r=g';
            foreach ($this->fetch($url) as $a => [$code, $body]) {
                $p = $code === 200 ? self::data(base64_encode($body), 60000) : '';
                if ($p !== '') { $this->keep($a, $p); $out[$a] = $p; unset($url[$a]); } elseif ($code !== 404) unset($url[$a]); // no answer: try again later
            }
            $dom = [];
            foreach (array_keys($url) as $a) { $d = substr(strrchr($a, '@'), 1); preg_match(self::FREE, $d) ? $this->keep($a, '') : $dom[$d][] = $a; }
            foreach ($dom as $d => $as) {
                if (microtime(true) - $t0 > 5) break;
                $logo = $this->bimi((string)$d);
                foreach ($as as $a) { $this->keep($a, $logo); $out[$a] = $logo; }
            }
        }
        return $out;
    }

    private function file(string $a): string { return "$this->dir/" . sha1($a); }
    private function keep(string $a, string $v): void { try { Store::put($this->file($a), $v); } catch (\RuntimeException $e) {} }

    private function fetch(array $urls, array $pin = []): array
    {
        $mh = curl_multi_init(); $hs = []; $out = [];
        foreach ($urls as $k => $u) {
            $c = curl_init($u); $buf = '';
            curl_setopt_array($c, [CURLOPT_TIMEOUT => 4, CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_RESOLVE => $pin, CURLOPT_USERAGENT => 'X Mail',
                CURLOPT_PROXY => '', CURLOPT_WRITEFUNCTION => function ($c, $d) use (&$out, $k) { $out[$k][1] = ($out[$k][1] ?? '') . $d; return strlen($out[$k][1]) > 100000 ? 0 : strlen($d); }]);
            curl_multi_add_handle($mh, $c); $hs[$k] = $c;
        }
        do { $s = curl_multi_exec($mh, $run); if ($run) curl_multi_select($mh, 0.5); } while ($run && $s === CURLM_OK);
        $r = [];
        foreach ($hs as $k => $c) { $r[$k] = [(int)curl_getinfo($c, CURLINFO_RESPONSE_CODE), $out[$k][1] ?? '']; curl_multi_remove_handle($mh, $c); }
        curl_multi_close($mh);
        return $r;
    }

    private function bimi(string $d): string
    {
        $p = explode('.', $d); $org = implode('.', array_slice($p, preg_match('/^(co|com|org|net|gov|edu|ac)$/', $p[count($p) - 2] ?? '') ? -3 : -2));
        $txt = function (string $n, string $v) { foreach (@dns_get_record($n, DNS_TXT) ?: [] as $r) if (stripos($r['txt'] ?? '', $v) === 0) return $r['txt']; return ''; };
        // BIMI requires an enforced DMARC policy, otherwise anyone could borrow the logo with a forged address.
        if (!preg_match('/;\s*p\s*=\s*(quarantine|reject)/i', $txt("_dmarc.$org", 'v=DMARC1'))) return '';
        $b = $txt("default._bimi.$d", 'v=BIMI1') ?: ($d !== $org ? $txt("default._bimi.$org", 'v=BIMI1') : '');
        if (!preg_match('#;\s*l\s*=\s*(https://([a-z0-9.-]+)/[^\s;"<>]*)#i', $b, $m)) return '';
        // The address comes from the sender's DNS: allow public hosts only, and connect to the exact address that was checked.
        $ip = gethostbyname($m[2]);
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) || preg_match('/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./', $ip)) return '';
        [$code, $svg] = $this->fetch(['x' => $m[1]], ["$m[2]:443:$ip"])['x'];
        // Shown through <img> only, where browsers run no script and load nothing external.
        return $code === 200 && strlen($svg) < 40000 && stripos($svg, '<svg') !== false ? 'data:image/svg+xml;base64,' . base64_encode($svg) : '';
    }
}
