<?php
namespace XMail;

/**
 * Per-mailbox files under ~/.xmail of the owning cPanel account.
 * No database, so cPanel backups and account transfers carry everything along.
 */
final class Store
{
    public string $dir; public string $queue;

    public function __construct(string $home, public string $box)
    {
        if ($home === '' || $home[0] !== '/' || !is_dir($home)) throw new \RuntimeException('Home folder was not found');
        $root = rtrim($home, '/') . '/.xmail';
        $this->dir = "$root/box/" . self::slug($box);
        $this->queue = "$root/queue";
        foreach ([$root, "$root/box", $this->dir, "$this->dir/up", $this->queue] as $d) {
            if (!is_dir($d) && !@mkdir($d, 0700) && !is_dir($d)) throw new \RuntimeException('Settings folder could not be created (is the disk quota full?)');
        }
    }

    public static function slug(string $box): string
    {
        return preg_replace('/[^a-z0-9@._+-]/', '_', strtolower($box)) . '-' . substr(sha1(strtolower($box)), 0, 8);
    }

    public function read(string $n, array $def = []): array
    {
        $j = @file_get_contents("$this->dir/$n.json");
        $v = $j === false ? null : json_decode($j, true);
        return is_array($v) ? $v : $def;
    }

    public function write(string $n, array $v): void { self::put("$this->dir/$n.json", json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)); }

    public static function put(string $f, string $data): void
    {
        $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (@file_put_contents($t, $data) !== strlen($data) || !@chmod($t, 0600) || !@rename($t, $f)) {
            @unlink($t);
            throw new \RuntimeException('Could not save (is the disk quota full?)');
        }
    }

    public function upPath(string $id): string
    {
        if (!preg_match('/^[a-f0-9]{32}$/', $id)) throw new \RuntimeException('Invalid file');
        return "$this->dir/up/$id";
    }

    public function upload(string $name, string $type, string $data, bool $inline = false): array
    {
        $id = bin2hex(random_bytes(16));
        self::put($this->upPath($id), $data);
        $m = ['id' => $id, 'name' => $name, 'type' => $type, 'size' => strlen($data), 'inline' => $inline];
        self::put($this->upPath($id) . '.json', json_encode($m, JSON_INVALID_UTF8_SUBSTITUTE));
        return $m;
    }

    public function upMeta(string $id): ?array
    {
        $j = @file_get_contents($this->upPath($id) . '.json');
        return $j === false ? null : json_decode($j, true);
    }

    public function cleanUploads(): void
    {
        foreach (glob("$this->dir/up/*") ?: [] as $f) if (@filemtime($f) < time() - 3 * 86400) @unlink($f);
    }

    // ---- queue of snoozed and scheduled messages, shared with the cron worker ----

    public function addJob(array $j, ?string $eml = null): string
    {
        $id = bin2hex(random_bytes(12));
        if ($eml !== null) self::put("$this->queue/$id.eml", $eml);
        self::put("$this->queue/$id.json", json_encode(['id' => $id, 'box' => $this->box] + $j, JSON_THROW_ON_ERROR));
        return $id;
    }

    public function jobs(): array
    {
        $r = [];
        foreach (glob("$this->queue/*.json") ?: [] as $f) {
            $j = json_decode((string)@file_get_contents($f), true);
            if (is_array($j) && ($j['box'] ?? '') === $this->box && ($j['id'] ?? '') === basename($f, '.json')) $r[$j['id']] = $j;
        }
        return $r;
    }

    public static function claim(string $queue, string $id): bool { return @rename("$queue/$id.json", "$queue/$id.run") && @touch("$queue/$id.run"); }
    public static function finish(string $queue, string $id): void { @unlink("$queue/$id.run"); @unlink("$queue/$id.json"); @unlink("$queue/$id.eml"); }

    public static function retry(string $queue, string $id, string $err): void
    {
        $j = json_decode((string)@file_get_contents("$queue/$id.run"), true);
        if (!is_array($j)) { self::finish($queue, $id); return; }
        $j['tries'] = ($j['tries'] ?? 0) + 1;
        $j['error'] = substr($err, 0, 300);
        if ($j['tries'] >= 5) $j['failed'] = true; else $j['due'] = time() + 300 * $j['tries'];
        self::put("$queue/$id.run", json_encode($j, JSON_INVALID_UTF8_SUBSTITUTE));
        @rename("$queue/$id.run", "$queue/$id.json");
    }
}
