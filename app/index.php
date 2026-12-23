<?php
// Changes with every update, so browsers never mix old and new files.
$v = substr(md5(@filemtime(__DIR__ . '/assets/app.js') . @filemtime(__DIR__ . '/assets/app.css') . @file_get_contents(__DIR__ . '/VERSION')), 0, 10);
$img = "img-src 'self' data: blob: http: https:";
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; $img; connect-src 'self'; font-src 'self'; manifest-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="robots" content="noindex">
<title>X Mail</title>
<link rel="icon" type="image/svg+xml" href="assets/logo.svg?v=<?= $v ?>">
<link rel="icon" type="image/png" href="assets/icon-192.png?v=<?= $v ?>">
<link rel="apple-touch-icon" href="assets/icon-192.png?v=<?= $v ?>">
<link rel="stylesheet" href="assets/app.css?v=<?= $v ?>">
</head>
<body>
<div id="app"><div class="splash"><span role="img" aria-label="X Mail"><img src="assets/mark.svg?v=<?= $v ?>" alt="">Mail</span><i></i></div></div>
<noscript>X Mail needs JavaScript.</noscript>
<script src="assets/app.js?v=<?= $v ?>" defer></script>
</body>
</html>
