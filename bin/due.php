<?php
/**
 * Runs as the mailbox owner, never as root. Handles this account's due jobs.
 *   due.php <queue> held <list>  send due messages, print the mailbox moves still needed as JSON lines
 *   due.php <queue> ok|no <id>   finish or retry one job
 */
require __DIR__ . '/../app/lib/App.php';
use XMail\{App, Smtp, Store};

$q = (string)($argv[1] ?? '');
if (!is_dir($q)) exit(0);
$held = ($argv[2] ?? '') === 'held' ? array_flip(explode(',', $argv[3] ?? '')) : [];
if (isset($argv[3]) && $argv[2] !== 'held') {
    if (!preg_match('/^[a-f0-9]{24}$/', $argv[3])) exit(1);
    $argv[2] === 'ok' ? Store::finish($q, $argv[3]) : Store::retry($q, $argv[3], 'The message could not be moved');
    exit(0);
}
// A run that died half way: snoozes are safe to repeat, a send is not, because it may already have gone out.
foreach (glob("$q/*.run") ?: [] as $f) {
    if (@filemtime($f) > time() - 900) continue;
    $j = json_decode((string)@file_get_contents($f), true); $id = basename($f, '.run');
    if (is_array($j) && ($j['type'] ?? '') === 'send') { $j['failed'] = true; $j['error'] = 'Sending was interrupted. Check Sent before trying again.'; Store::put($f, json_encode($j)); }
    @rename($f, "$q/$id.json");
}
/** Mailboxes that were deleted, or whose login the owner suspended, must not send any more. */
function active(string $q, string $box): ?bool
{
    if (!preg_match('/^([^@\/]+)@([a-z0-9.-]+)$/iD', $box, $m)) return true;
    $d = dirname($q, 2) . '/etc/' . strtolower($m[2]); $re = '/^' . preg_quote(strtolower($m[1]), '/') . ':([^:]*)/mi';
    $p = @file_get_contents("$d/passwd"); if ($p === false) return true;
    if (!preg_match($re, $p)) return false;
    return preg_match($re, (string)@file_get_contents("$d/shadow"), $s) && ($s[1] !== '' && strpbrk($s[1][0], '!*')) ? null : true;
}
$cfg = App::config(); $n = 0;
foreach (glob("$q/*.json") ?: [] as $f) {
    $id = basename($f, '.json'); $j = json_decode((string)@file_get_contents($f), true);
    if (!preg_match('/^[a-f0-9]{24}$/', $id) || !is_array($j) || !empty($j['failed']) || ($j['due'] ?? PHP_INT_MAX) > time()) continue;
    $box = strtolower((string)(is_string($j['box'] ?? null) ? $j['box'] : '')); $send = ($j['type'] ?? '') === 'send'; $act = $send ? active($q, $box) : true;
    if ($send && (isset($held[$box]) || $act === null)) continue; // waits
    if (++$n > 50) break;
    if (!Store::claim($q, $id)) continue;
    try {
        if ($j['type'] === 'send') {
            if (!$act) throw new RuntimeException('This mailbox no longer exists');
            $eml = (string)@file_get_contents("$q/$id.eml");
            if ($eml === '') throw new RuntimeException('The scheduled message is missing');
            Smtp::sendmail($cfg['sendmail'], $j['from'], $j['rcpt'], $eml);
        }
        echo json_encode(['id' => $id, 'type' => $j['type'], 'box' => $j['box'], 'mid' => $j['mid']]), "\n";
    } catch (Throwable $e) { Store::retry($q, $id, $e->getMessage()); }
}
