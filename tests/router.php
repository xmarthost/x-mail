<?php
// Stands in for cpsrvd: it supplies the logged-in mailbox the way cPanel does. For tests only.
define('XMAIL_CONFIG', '/src/tests/config.json');
$_SERVER['REMOTE_USER'] = 'info@demo.test';
$_SERVER['REMOTE_PASSWORD'] = 'test-pass';
$_SERVER['HOME'] = '/home/demo';
$p = preg_replace('#^/cpsess\d+/3rdparty/xmail/#', '/', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if ($p === '/' || $p === '/index.php') { require '/src/app/index.php'; return; }
if ($p === '/api.php') { require '/src/app/api.php'; return; }
$f = realpath('/src/app' . $p);
if (!$f || strpos($f, '/src/app/assets/') !== 0) { http_response_code(404); return; }
header('Content-Type: ' . (['js' => 'text/javascript', 'css' => 'text/css', 'svg' => 'image/svg+xml', 'png' => 'image/png'][pathinfo($f, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
readfile($f);
