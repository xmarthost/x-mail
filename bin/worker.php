<?php
/**
 * Root cron, once a minute: returns snoozed mail and sends scheduled mail for people who are offline.
 * It opens an account only when that account has queued jobs, so idle servers do almost nothing.
 * All files belong to customers, so root only lists names and hands the rest to due.php as the owner.
 * Everything that comes back is treated as untrusted and checked before doveadm runs.
 */
const PHP = '/usr/local/cpanel/3rdparty/bin/php';
$lock = fopen('/var/run/xmail-worker.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) exit(0);

function run(array $cmd, ?int &$rc = null): string
{
    $p = proc_open($cmd, [['file', '/dev/null', 'r'], ['pipe', 'w'], ['file', '/dev/null', 'w']], $io, '/');
    if (!$p) { $rc = 1; return ''; }
    $o = stream_get_contents($io[1], 1048576); fclose($io[1]); $rc = proc_close($p);
    return (string)$o;
}

$users = [];
foreach (file('/etc/passwd', FILE_IGNORE_NEW_LINES) ?: [] as $l) {
    $x = explode(':', $l);
    if (count($x) >= 6 && (int)$x[2] >= 500 && is_file("/var/cpanel/users/$x[0]")) $users[$x[0]] = $x[5];
}
$owner = null;
foreach ($users as $u => $home) {
    $u = (string)$u; $q = "$home/.xmail/queue";
    if (!is_dir($q) || is_link("$home/.xmail") || is_link($q) || !($d = @opendir($q))) continue;
    $has = false;
    while (($f = readdir($d)) !== false) if (preg_match('/^[a-f0-9]{24}\.(json|run)$/', $f)) { $has = true; break; }
    closedir($d);
    if (!$has) continue;
    $as = ['/usr/bin/timeout', '120', '/usr/sbin/runuser', '-u', $u, '--', PHP, __DIR__ . '/due.php', $q];
    foreach (explode("\n", trim(run($as))) as $line) {
        $j = json_decode($line, true);
        if (!is_array($j) || !is_string($j['id'] ?? null) || !preg_match('/^[a-f0-9]{24}$/', $j['id'])) continue;
        $box = is_string($j['box'] ?? null) ? strtolower($j['box']) : ''; $mid = is_string($j['mid'] ?? null) ? $j['mid'] : ''; $ok = false;
        if ($owner === null) {
            $owner = [];
            foreach (file('/etc/userdomains', FILE_IGNORE_NEW_LINES) ?: [] as $l) if (preg_match('/^(\S+):\s*(\S+)$/', $l, $m)) $owner[strtolower($m[1])] = $m[2];
        }
        // An account may only touch its own mailboxes.
        $mine = $box === strtolower($u) || (preg_match('/^[a-z0-9_][a-z0-9._+-]{0,63}@([a-z0-9.-]+)$/D', $box, $m) && ($owner[$m[1]] ?? '') === $u);
        if ($mine && preg_match('/^<[^<>\s"\\\\]{1,300}>$/D', $mid)) {
            $rc = 0;
            $adm = function (string ...$a) use (&$rc) { return run(array_merge(['/usr/bin/timeout', '60', '/usr/bin/doveadm'], $a), $rc); };
            $pre = preg_grep('/^INBOX\./', explode("\n", $adm('mailbox', 'list', '-u', $box))) ? 'INBOX.' : '';
            $find = ['mailbox', $pre . (($j['type'] ?? '') === 'send' ? 'Scheduled' : 'Snoozed'), 'header', 'message-id', $mid];
            if (($j['type'] ?? '') === 'send') { $adm('move', '-u', $box, $pre . 'Sent', ...$find); $ok = true; } // already sent, so never retry
            else { $adm('flags', 'remove', '-u', $box, '\Seen', ...$find); $adm('flags', 'add', '-u', $box, '$XMailBack', ...$find); $adm('move', '-u', $box, 'INBOX', ...$find); $ok = $rc === 0; }
        }
        run(array_merge($as, [$ok ? 'ok' : 'no', $j['id']]));
    }
}
