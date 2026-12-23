<?php
// Fills the test mailbox with invented messages.
require __DIR__ . '/../app/lib/App.php';
use XMail\{Imap, Mime};
$i = new Imap('dovecot', 143); $i->login('info@demo.test', 'test-pass');
$dir = sys_get_temp_dir(); $im = "$dir/p.png";
file_put_contents($im, file_get_contents(__DIR__ . '/../app/assets/icon-192.png')); file_put_contents("$dir/i.pdf", "%PDF-1.4\n% demo\n%%EOF\n");
$me = ['n' => 'Demo Store', 'a' => 'info@demo.test'];
$put = function (string $f, array $m, int $ago, array $flags = []) use ($i, $me) {
    static $n = 0; $n++;
    $m += ['to' => [$me], 'mid' => "<seed$n@demo.test>"];
    $raw = preg_replace('/^Date: .*$/m', 'Date: ' . date('r', time() - $ago), Mime::build($m), 1);
    $i->append($f, str_replace("\r\r", "\r", $raw), $flags, time() - $ago); return $m['mid'];
};
$p = fn($n, $a) => ['n' => $n, 'a' => $a];
for ($k = 60; $k > 0; $k--) $put('INBOX', ['from' => $p("Customer $k", "c$k@shop.test"), 'subject' => "Question about order #" . (4200 + $k), 'html' => "<p>Hello, could you tell me when order " . (4200 + $k) . " will arrive? Thank you.</p>"], 86400 * (3 + $k), $k % 4 ? ['\\Seen'] : []);
$put('INBOX', ['from' => $p('Bilal Ahmed', 'bilal@books.test'), 'subject' => 'آپ کے آرڈر کے بارے میں', 'html' => '<p dir="rtl">السلام علیکم، کیا یہ کتاب دستیاب ہے؟ شکریہ۔</p>'], 90000, ['\\Seen']);
$put('INBOX', ['from' => $p('Weekly Deals', 'news@deals.test'), 'subject' => 'This week: 20% off all plans', 'extra' => ['List-Unsubscribe' => '<https://deals.test/u?1>'],
    'html' => '<style>.h{background:#123;color:#fff;padding:20px}</style><table width="700" cellpadding="0"><tr><td class="h"><h1>Weekly deals</h1></td></tr><tr><td style="padding:16px"><img src="https://deals.test/banner.png" width="600" alt="Banner"><p>Save 20% on every plan until Sunday.</p></td></tr></table><img src="https://deals.test/pixel.gif" width="1" height="1">'], 30000);
$put('INBOX', ['from' => $p('Evil <b>Tester</b>', 'x@evil.test'), 'subject' => '<img src=x onerror=alert(1)> XSS check',
    'html' => '<script>parent.HACK=1</script><img src=x onerror="parent.HACK=1"><a href="javascript:parent.HACK=1">bad link</a><svg onload="parent.HACK=1"></svg><iframe src="https://evil.test"></iframe><form action="https://evil.test"><input name=q></form><img src="api.php?a=boot"><p style="background:url(https://evil.test/t.gif);position:fixed">Text stays readable</p><math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=parent.HACK=1&gt;">'], 25000, ['\\Seen']);
$a = $put('INBOX', ['from' => $p('Sara Khan', 'sara@studio.test'), 'subject' => 'Website launch plan', 'html' => '<p>Hi,</p><p>The new site is ready for review. Can we go live on Monday?</p><p>Sara</p>'], 14000, ['\\Seen']);
$b = $put('INBOX.Sent', ['from' => $me, 'to' => [$p('Sara Khan', 'sara@studio.test')], 'subject' => 'Re: Website launch plan', 'irt' => $a, 'refs' => [$a], 'html' => '<p>Monday works. Please send the final banner too.</p>'], 9000, ['\\Seen']);
$put('INBOX', ['from' => $p('Sara Khan', 'sara@studio.test'), 'to' => [$me, $p('Omar Ali', 'omar@studio.test')], 'subject' => 'Re: Website launch plan', 'irt' => $b, 'refs' => [$a, $b],
    'html' => '<p>Here is the final banner, with the checklist attached.</p><p><img src="cid:ban@x" width="120"></p><p>Thanks,<br>Sara</p><div>On Tue, Demo Store wrote:</div><blockquote><p>Monday works. Please send the final banner too.</p></blockquote>',
    'files' => [['name' => 'banner.png', 'type' => 'image/png', 'path' => $im, 'cid' => 'ban@x'], ['name' => 'Launch checklist.pdf', 'type' => 'application/pdf', 'path' => "$dir/i.pdf"], ['name' => 'فہرست.png', 'type' => 'image/png', 'path' => $im]]], 1200);
$i->append('INBOX', "From: =?ISO-8859-1?Q?Andr=E9?= <andre@old.test>\r\nTo: info@demo.test\r\nSubject: =?UTF-8?B?2KfYsdiv?=\r\n =?UTF-8?B?2Ygg?= caf=?ISO-8859-1?Q?=E9?=\r\nDate: " . date('r', time() - 5000) . "\r\nMessage-ID: <old1@old.test>\r\nContent-Type: text/plain; charset=iso-8859-1\r\nContent-Transfer-Encoding: 8bit\r\n\r\nD\xe9j\xe0 vu <b>not bold</b> https://example.com/a?b=1&c=2.\r\n", []);
$i->cmd(['CREATE "INBOX.Clients"']); $put('INBOX.Clients', ['from' => $p('Noor Traders', 'hello@noor.test'), 'subject' => 'Contract renewal', 'html' => '<p>Please find the renewal terms below.</p>'], 200000);
$put('INBOX.spam', ['from' => $p('Prize Desk', 'win@prize.test'), 'subject' => 'You won', 'html' => '<p>Claim now</p>'], 40000);
echo "seeded\n";
