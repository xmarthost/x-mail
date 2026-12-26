<?php
// Checks that need no server. Mailpit adds its own Bcc header, so the Bcc check lives here.
require __DIR__ . '/../app/lib/App.php';
use XMail\{Mime, Smtp, Html};
$n = 0; $t = function (string $k, bool $c) use (&$n) { if (!$c) { $n++; echo "FAIL $k\n"; } };
$b = array_map(fn($i) => ['n' => "Person $i", 'a' => "hidden$i@x.test"], range(1, 9));
$m = Mime::build(['from' => ['n' => '', 'a' => 'a@b.test'], 'to' => [['n' => '', 'a' => 'c@d.test']], 'bcc' => $b, 'subject' => 's', 'html' => "Bcc: body text stays<br>x", 'mid' => '<1@x>']);
$t('bcc present in saved copy', substr_count($m, 'hidden') === 9);
$s = Smtp::stripBcc($m);
$t('bcc stripped before sending', strpos($s, 'hidden') === false && strpos($s, 'Bcc: body text stays') !== false && strpos($s, "\r\nSubject: s\r\n") !== false);
$t('address parsing', Mime::addresses('"Khan, Ali" <a@b.c>, x@y.z (Zed), Team: d@e.f;')[0] === ['n' => 'Khan, Ali', 'a' => 'a@b.c']);
foreach (['<a href="java&#10;script:alert(1)">x</a>', '<a href=" jAvAsCrIpT:alert(1)">x</a>', '<img src="data:image/svg+xml;base64,PHN2Zz4=">', '<div style="background:u\\72l(//e.test/x)">x</div>',
    '<style>@import "//e.test/x";a{b:url(//e.test)}</style><b>y</b>', '<a href="data:text/html,x">x</a>', '<base href="//e.test">', '<style>@im@import;port "//e.test/x";</style>', '<style>@@importimport "//e.test/x";</style>', '<svg><style><img src=x onerror=alert(1)></style></svg>', '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>', '<form action="//e.test"><input name=x></form>', '<meta http-equiv=refresh content="0;//e.test">'] as $x)
    $t("sanitize $x", !preg_match('/alert|svg|url\s*\(|src=|href=|data:text|refresh|@import/i', (new Html())->clean($x)));
$css = (new Html())->clean('<style>.a{min-height:100vh;color:red}.b{height:calc(100dvh - 40px)!important}.w-10vh{line-height:3vh;margin-top:-1.5vh}@media(min-height:300px){.c{width:50vw;height:20px}}</style><div style="max-height:90svh;padding:5vh 2px">x</div>');
$t('window heights', !preg_match('/\d[sld]?vh\s*[;})!]/i', $css) && str_contains($css, '.a{min-height:auto;color:red}') && str_contains($css, '.b{height:auto}') && str_contains($css, '.w-10vh{line-height:21px;margin-top:-10.5px}') && str_contains($css, '@media(min-height:300px){.c{width:50vw;height:20px}}') && str_contains($css, 'max-height:auto;padding:35px 2px'));
echo $n ? "$n failed\n" : "unit ok\n"; exit($n ? 1 : 0);
