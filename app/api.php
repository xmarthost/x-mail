<?php
namespace XMail;

ini_set('display_errors', '0');
ini_set('memory_limit', '256M');
set_time_limit(180);
require __DIR__ . '/lib/App.php';

const READ = ['boot', 'tick', 'list', 'thread', 'quote', 'subs', 'pics'];
const WRITE = ['flag', 'move', 'delete', 'empty', 'snooze', 'unsnooze', 'draft', 'discard', 'send', 'unschedule', 'upload', 'settings', 'contact', 'folder', 'cat', 'readall', 'mute', 'filter', 'pad', 'picture', 'attach'];

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

$a = (string)($_GET['a'] ?? '');
$app = null;
try {
    if (in_array($a, ['att', 'raw', 'upfile'], true)) {
        $app = new App();
        if ($a === 'upfile') {
            $m = $app->store->upMeta((string)($_GET['id'] ?? ''));
            if (!$m) throw new \RuntimeException('File not found');
            $name = $m['name']; $type = $m['type']; $data = (string)file_get_contents($app->store->upPath($m['id']));
        } elseif ($a === 'raw') {
            $data = $app->mail()->raw((string)$_GET['f'], (int)$_GET['u']);
            $name = 'message.eml'; $type = isset($_GET['view']) ? 'text/plain' : 'application/octet-stream';
        } else {
            [$p, $data] = $app->mail()->part((string)$_GET['f'], (int)$_GET['u'], (string)$_GET['p']);
            $name = $p['name']; $type = $p['type'];
        }
        // Only types that cannot run script may open in the page's origin. Everything else is a download.
        $safe = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf', 'text/plain'];
        $inline = in_array($type, $safe, true) && ($a !== 'att' || isset($_GET['in']));
        header('Content-Type: ' . ($inline ? $type . ($type === 'text/plain' ? '; charset=utf-8' : '') : 'application/octet-stream'));
        $ascii = preg_replace('/[^A-Za-z0-9._ -]/', '_', $name);
        header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename=\"$ascii\"; filename*=UTF-8''" . rawurlencode($name));
        header("Content-Security-Policy: default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'" . ($type === 'application/pdf' ? '' : '; sandbox'));
        header('Content-Length: ' . strlen($data));
        echo $data;
        $app->done();
        exit;
    }
    header('Content-Type: application/json; charset=utf-8');
    if (!in_array($a, READ, true) && !in_array($a, WRITE, true)) { http_response_code(404); exit('{"error":"Unknown action"}'); }
    // The custom header cannot be sent cross-site, which backs up cPanel's own session token in the URL.
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_XMAIL'] ?? '') !== '1') { http_response_code(405); exit('{"error":"Bad request"}'); }
    $in = $a === 'upload' ? $_GET : json_decode((string)file_get_contents('php://input') ?: '{}', true);
    if (!is_array($in)) throw new \RuntimeException('Bad request');
    $app = new App();
    $r = $app->$a($in);
    $out = json_encode((object)$r, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (strlen($out) > 2000 && function_exists('gzencode') && strpos($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '', 'gzip') !== false && !ini_get('zlib.output_compression')) {
        header('Content-Encoding: gzip'); $out = gzencode($out, 4);
    }
    echo $out;
} catch (ImapAuthError $e) {
    http_response_code(401); header('Content-Type: application/json'); echo json_encode(['error' => $e->getMessage(), 'auth' => true]);
} catch (\RuntimeException $e) {
    http_response_code(422); header('Content-Type: application/json'); echo json_encode(['error' => $e->getMessage()], JSON_INVALID_UTF8_SUBSTITUTE);
} catch (\Throwable $e) {
    error_log('X Mail: ' . $e->getMessage() . ' at ' . basename($e->getFile()) . ':' . $e->getLine());
    http_response_code(500); header('Content-Type: application/json'); echo '{"error":"Something went wrong. Please try again."}';
}
if ($app) $app->done();
