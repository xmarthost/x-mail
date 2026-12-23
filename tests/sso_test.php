<?php
// One-click login: cPanel passes KEY[::cpses::]SECRET and the login becomes mailbox/KEY.
define('XMAIL_CONFIG', __DIR__ . '/config.json');
require __DIR__ . '/../app/lib/App.php';
$_SERVER['REMOTE_USER'] = 'info@demo.test'; $_SERVER['HOME'] = '/home/demo';
$go = function (string $p) { $_SERVER['REMOTE_PASSWORD'] = $p; try { return count((new XMail\App())->tick()['folders']) > 0; } catch (XMail\ImapAuthError $e) { return false; } };
$r = [$go('abc123[::cpses::]zzz') === true, $go('wrong[::cpses::]zzz') === false, $go('bad') === false, $go('') === false];
echo in_array(false, $r, true) ? 'FAIL ' . json_encode($r) . "\n" : "sso ok\n"; exit((int)in_array(false, $r, true));
