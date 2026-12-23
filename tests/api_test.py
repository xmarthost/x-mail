"""End-to-end API test. Start tests/docker-compose.yml and run tests/seed.php first."""
import json, time, urllib.request, urllib.parse, urllib.error, re, sys
B = 'http://127.0.0.1:18080/'; MP = 'http://127.0.0.1:18025/api/v1/'
ok = bad = 0
def check(name, cond, info=''):
    global ok, bad
    if cond: ok += 1
    else: bad += 1; print('FAIL', name, str(info)[:600])
def call(a, d=None, raw=None, hdr=True):
    r = urllib.request.Request(B + 'api.php?a=' + a, data=raw if raw is not None else json.dumps(d or {}).encode(), method='POST')
    r.add_header('Content-Type', 'application/octet-stream' if raw is not None else 'application/json')
    if hdr: r.add_header('X-XMail', '1')
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return x.status, json.loads(x.read())
    except urllib.error.HTTPError as e:
        b = e.read()
        try: return e.code, json.loads(b)
        except ValueError: return e.code, {'error': b.decode('utf8', 'replace')}
def get(q):
    try:
        with urllib.request.urlopen(B + 'api.php?' + q, timeout=30) as x: return x.status, dict(x.headers), x.read()
    except urllib.error.HTTPError as e: return e.code, dict(e.headers), e.read()
def lst(**k): s, r = call('list', k); assert s == 200, r; return r
def find(sub, **k): return next((r for r in lst(**k)['rows'] if sub in r['subj']), None)
def mails():
    with urllib.request.urlopen(MP + 'messages?limit=50') as x: return json.loads(x.read())['messages']

check('no header is refused', call('boot', hdr=False)[0] == 405)
check('unknown action', call('__construct')[0] == 404)
b = call('boot')[1]; F = lambda role: next((f['id'] for f in call('tick')[1]['folders'] if f['role'] == role), None)

r = find('Website launch', f='INBOX'); s, t = call('thread', {'f': 'INBOX', 'u': r['u']}); m = t['msgs']
check('thread merges Sent', [x['f'] for x in m] == ['INBOX', 'INBOX.Sent', 'INBOX'], [x['f'] for x in m])
check('attachments', [a['name'] for a in m[2]['atts']] == ['Launch checklist.pdf', 'فہرست.png'], m[2]['atts'])
u = re.search(r'src="(api\.php\?a=att[^"]+)"', m[2]['html']); check('inline image', bool(u), m[2]['html'])
s, h, d = get(u.group(1).split('?')[1].replace('&amp;', '&')); check('inline bytes', d[:4] == b'\x89PNG' and h['Content-Type'] == 'image/png', h)
s, h, d = get(f"a=att&f=INBOX&u={m[2]['u']}&p={m[2]['atts'][1]['p']}"); check('download disposition', h['Content-Disposition'].startswith('attachment') and d[:4] == b'\x89PNG', h)
check('attachment traversal', get('a=att&f=INBOX&u=1&p=1;x')[0] == 422)
s, h, d = get(f"a=raw&view=1&f=INBOX&u={m[2]['u']}"); check('raw', b'Message-ID' in d and 'sandbox' in h['Content-Security-Policy'], h)

x = find('XSS', f='INBOX'); html = call('thread', {'f': 'INBOX', 'u': x['u']})[1]['msgs'][0]['html']
low = html.lower()
check('sanitizer', not any(w in low for w in ['<script', 'onerror=', 'onload', 'javascript:', '<svg', '<iframe', '<form', '<input', 'api.php', 'evil.test', '<math']), html)
check('sanitizer keeps text', 'Text stays readable' in html)
n = find('This week', f='INBOX'); nm = call('thread', {'f': 'INBOX', 'u': n['u']})[1]['msgs'][0]
check('remote images held', nm['remote'] == 2 and 'src="http' not in nm['html'].replace('data-xsrc', '') and nm['unsub'] == 'https://deals.test/u?1', nm)
o = find('caf', f='INBOX'); om = call('thread', {'f': 'INBOX', 'u': o['u']})[1]['msgs'][0]
check('latin1 text', 'Déjà vu &lt;b&gt;' in om['html'] and 'href="https://example.com/a?b=1&amp;c=2"' in om['html'], om['html'])

for q, sub in [('from:sara', 'Website'), ('subject:"launch plan" has:attachment', 'Website'), ('کتاب', 'آرڈر'), ('in:Clients renewal', 'Contract'), ('is:unread from:deals', 'This week'), ('newer_than:1d "Déjà"', 'caf')]:
    check('search ' + q, find(sub, q=q), lst(q=q))
check('search negative', not find('Website', q='from:sara -subject:launch')); check('search hides spam', not lst(q='from:prize')['rows']); check('search in spam', find('You won', q='in:spam from:prize'))
check('search injection', call('list', {'q': 'a"\r\nX LOGOUT\r\n)('})[0] == 200)
check('paging', len(lst(f='INBOX', page=1)['rows']) == lst(f='INBOX')['total'] - 50); check('unread filter', all(r['unread'] for r in lst(f='INBOX', unread=True)['rows']))

s, r = call('settings', {'name': 'Demo Störe', 'labels': [{'name': 'Orders', 'color': '#16a34a'}], 'sigs': [{'name': 'Main', 'html': '<b>Demo</b><script>x</script>'}]}); lab = r['set']['labels'][0]['id']
check('signature cleaned', r['set']['sigs'][0]['html'] == '<b>Demo</b>', r['set']['sigs'])
it = [{'f': o['f'], 'u': o['u']}]
check('label', call('flag', {'items': it, 'add': [lab, 'star']})[0] == 200 and lab in find('caf', label=lab)['labels']); check('label search', find('caf', q='label:orders')); check('starred', find('caf', starred=1))
check('bad flag refused', call('flag', {'items': it, 'add': ['\\Deleted']})[0] == 422)
order = [x['subj'] for x in lst(f='INBOX')['rows']]; s, r = call('move', {'items': it, 'to': 'archive'}); check('archive', s == 200 and find('caf', f=F('archive')) and not find('caf', f='INBOX'), r)
s, r2 = call('move', {'items': [{'f': r['items'][0]['f'], 'u': r['items'][0]['u']}], 'to': r['items'][0]['from']}); check('undo keeps place', [x['subj'] for x in lst(f='INBOX')['rows']] == order); check('undo', find('caf', f='INBOX') and find('caf', label=lab), r2)
check('delete needs trash', call('delete', {'items': [{'f': 'INBOX', 'u': [1]}]})[0] == 422)

blob = bytes(range(256)) * 9000
s, up = call('upload&name=' + urllib.parse.quote('رسید 1.bin') + '&type=application/x-test', raw=blob[:1048576]); p = 1048576
while p < len(blob): s, up = call(f"upload&id={up['id']}&at={p}", raw=blob[p:p + 1048576]); p += 1048576
check('chunked upload', up.get('size') == len(blob), up); check('upload path check', call('upload&id=../../x&at=0', raw=b'x')[0] == 422)
s, im = call('upload&name=a.png&type=image/png&inline=1', raw=d if d[:4] == b'\x89PNG' else get(u.group(1).split('?')[1].replace('&amp;', '&'))[2])
msg = {'to': [{'n': 'Zoë "Z" Ali', 'a': 'zoe@client.test'}], 'bcc': [{'n': '', 'a': 'hidden@client.test'}], 'subject': 'Résumé کی فائل ' + 'x' * 60, 'html': '<p>Hello\n.</p><p>.dot line</p><img src="api.php?a=upfile&amp;id=' + im['id'] + '">', 'files': [up['id']]}
s, dr = call('draft', msg); check('draft', s == 200 and dr['uid'], dr)
s, q = call('quote', {'f': F('drafts'), 'u': dr['uid'], 'attach': 1, 'img': 1}); check('draft reopens', q['files'][0]['size'] == len(blob) and q['bcc'][0]['a'] == 'hidden@client.test' and 'a=upfile' in q['html'] and q['to'][0]['n'] == 'Zoë "Z" Ali', {k: v for k, v in q.items()})
before = len(mails()); s, r = call('send', {**msg, 'uid': dr['uid']}); check('send', s == 200 and not r['warn'], r)
ms = mails(); check('delivered', len(ms) == before + 1); mm = ms[0]
check('subject and names', mm['Subject'] == msg['subject'] and mm['From']['Name'] == 'Demo Störe' and mm['To'][0]['Name'] == 'Zoë "Z" Ali', mm)
# Bcc removal is checked in unit.php because Mailpit adds a Bcc header of its own.
full = json.loads(urllib.request.urlopen(MP + 'message/' + mm['ID']).read()); check('attachment intact', full['Attachments'][0]['Size'] == len(blob) and full['Attachments'][0]['FileName'] == 'رسید 1.bin' and len(full['Inline']) == 1, full['Attachments'])
check('draft removed, sent saved', not lst(f=F('drafts'))['rows'] and find('Résumé', f=F('sent')))
check('header injection', call('send', {'to': [{'a': 'a@b.test\r\nBcc: z@z.test'}], 'subject': 'x', 'html': ''})[0] == 422)
call('send', {'to': [{'a': 'a@b.test', 'n': 'q\r\nBcc: z@z.test'}], 'subject': 'inj\r\nBcc: z@z.test', 'html': 'x'}); check('subject injection', len(mails()[0]['Bcc'] or []) == 0 and len(mails()[0]['To']) == 1, mails()[0])
check('contacts learned', any(c['a'] == 'zoe@client.test' for c in call('boot')[1]['contacts']))

now = int(time.time()); before = len(mails())
s, r = call('send', {'to': [{'a': 'later@client.test'}], 'subject': 'Later one', 'html': 'x', 'at': now + 3}); s2, r2 = call('send', {'to': [{'a': 'never@client.test'}], 'subject': 'Cancelled one', 'html': 'x', 'at': now + 900})
check('scheduled listed', len(lst(f=F('scheduled'))['rows']) == 2 and len(mails()) == before, r)
c = find('Cancelled', f=F('scheduled')); s, r = call('unschedule', {'mid': c['mid']}); check('unschedule to drafts', s == 200 and find('Cancelled', f=F('drafts')), r)
k = find('order #4205', f='INBOX'); s, r = call('snooze', {'items': [{'f': 'INBOX', 'u': k['u']}], 'until': now + 3}); check('snooze', s == 200 and find('#4205', f=F('snoozed')) and not find('#4205', f='INBOX', page=1), r)
check('snooze in past', call('snooze', {'items': it, 'until': now - 9999})[0] == 422)
time.sleep(4); t = call('tick')[1]
check('scheduled sent', len(mails()) == before + 1 and mails()[0]['Subject'] == 'Later one' and find('Later one', f=F('sent')) and not lst(f=F('scheduled'))['rows'], t['jobs'])
w = find('#4205', f='INBOX'); check('snooze returned unread on top', w and w['unread'] and lst(f='INBOX')['rows'][0]['subj'] == w['subj'], w); check('queue empty', t['jobs'] == [], t['jobs'])

s, r = call('folder', {'op': 'create', 'name': 'Projects/کام'}); new = next((f for f in r.get('folders', []) if f['name'] == 'Projects/کام'), None); check('folder create', new, r)
if new:
    call('move', {'items': [{'f': 'INBOX', 'u': [2]}], 'to': new['id']}); s, r = call('folder', {'op': 'rename', 'f': new['id'], 'name': 'Work'}); w = next((f for f in r['folders'] if f['name'] == 'Projects/Work'), None); check('folder rename', w and w['total'] == 1, r)
    s, r = call('folder', {'op': 'delete', 'f': w['id']}); check('folder delete keeps mail in Trash', s == 200 and lst(f=F('trash'))['total'] >= 1, r)
check('system folder locked', call('folder', {'op': 'delete', 'f': 'INBOX.Sent'})[0] == 422)
check('empty trash', call('empty', {'f': F('trash')})[0] == 200 and lst(f=F('trash'))['total'] == 0); check('empty inbox refused', call('empty', {'f': 'INBOX'})[0] == 422)
# ---- tabs, filters, block, mute, important, pictures, tasks ----
import base64, subprocess
def deliver(frm, subj, extra='', body='hello'):
    raw = f'From: {frm}\r\nTo: info@demo.test\r\nSubject: {subj}\r\nMessage-ID: <{abs(hash(subj + frm + extra))}@t.test>\r\n{extra}\r\n{body}\r\n'
    subprocess.run(['docker', 'exec', '-i', 'xmail-test-dovecot-1', 'doveadm', 'save', '-u', 'info@demo.test', '-m', 'INBOX'], input=raw.encode(), check=True)
cat = lambda c: [x['subj'] for x in lst(f='INBOX', cat=c)['rows']]
U = 'List-Unsubscribe: <https://x.test/u>\r\n'
deliver('shop@brand.test', 'Big summer sale', U); deliver('notify@facebookmail.com', 'New friend request', U); deliver('no-reply@bank.test', 'Payment received'); deliver('dev@lists.test', 'Patch review', 'List-Id: <dev.lists.test>\r\nList-Post: <mailto:dev@lists.test>\r\n'); deliver('friend@home.test', 'Dinner tonight')
call('tick'); check('tab promotions', 'Big summer sale' in cat('promotions'), cat('promotions')); check('tab social', cat('social') == ['New friend request'], cat('social')); check('tab updates', 'Payment received' in cat('updates'), cat('updates'))
P = cat('primary'); check('tab primary', 'Dinner tonight' in P and 'Patch review' in P and 'Big summer sale' not in P, P[:6])
r = find('Big summer', f='INBOX'); call('cat', {'items': [{'f': 'INBOX', 'u': r['u']}], 'cat': 'primary'}); call('settings', {'always': {'a': 'shop@brand.test', 'cat': 'primary'}}); deliver('shop@brand.test', 'Second sale', U); call('tick')
check('move to tab, and always', 'Big summer sale' in cat('primary') and 'Second sale' in cat('primary'), cat('promotions'))
check('filter needs a match', call('filter', {'q': ' ', 'archive': 1})[0] == 422); check('filter needs an action', call('filter', {'q': 'from:x'})[0] == 422)
check('filter saved', call('filter', {'q': 'from:boss@work.test subject:report', 'label': lab, 'star': True, 'archive': True})[0] == 200); call('settings', {'block': 'spammer@bad.test'})
deliver('boss@work.test', 'Weekly report'); deliver('boss@work.test', 'Lunch'); deliver('spammer@bad.test', 'Buy now'); call('tick')
w = find('Weekly report', f=F('archive')); check('filter ran', w and w['star'] and lab in w['labels'] and find('Lunch', f='INBOX') and not find('Weekly report', f='INBOX'), w); check('blocked to spam', find('Buy now', f=F('junk')) and not find('Buy now', f='INBOX'))
call('move', {'items': [{'f': w['f'], 'u': w['u']}], 'to': 'inbox'}); call('tick'); check('moved back stays', find('Weekly report', f='INBOX'))
deliver('chat@home.test', 'Noisy thread', 'Message-ID: <noisy@t.test>\r\n'); call('tick'); z = find('Noisy', f='INBOX'); call('mute', {'items': [{'f': 'INBOX', 'u': z['u']}]}); mid = z['mid']
deliver('chat@home.test', 'Re: Noisy thread', f'In-Reply-To: {mid}\r\nReferences: {mid}\r\n'); call('tick'); check('mute', not find('Noisy', f='INBOX') and len([x for x in lst(f=F('archive'))['rows'] if 'Noisy' in x['subj']]) == 1, lst(f=F('archive'))['rows'][:2])
r = find('Lunch', f='INBOX'); call('flag', {'items': [{'f': 'INBOX', 'u': r['u']}], 'add': ['important']}); check('important', find('Lunch', important=1)['imp'] and find('Lunch', q='is:important')); check('category search', find('Payment', q='category:updates')); check('purchases', find('Payment received', purchases=1))
check('mark all read', call('readall', {'f': 'INBOX', 'cat': 'social'})[1]['n'] == 1 and any(x['unread'] for x in lst(f='INBOX')['rows']))
check('subscriptions', any(x['a'] == 'shop@brand.test' and x['c'] == 2 and x['unsub'] for x in call('subs')[1]['subs'])); s, r = call('attach', {'f': 'INBOX', 'u': find('Lunch', f='INBOX')['u'][-1]}); check('forward as attachment', r['file']['name'] == 'Lunch.eml', r)
png = base64.b64encode(open('app/assets/icon-64.png', 'rb').read()).decode(); s, r = call('picture', {'big': png, 'small': png}); check('own picture', s == 200 and r['pic'].startswith('data:image/png'), r); check('bad picture refused', call('picture', {'big': base64.b64encode(b'<svg onload=1>').decode(), 'small': png})[0] == 422)
call('send', {'to': [{'a': 'p@q.test'}], 'subject': 'With picture', 'html': 'x'}); r = find('With picture', f=F('sent')); check('picture travels', call('thread', {'f': r['f'], 'u': r['u']})[1]['msgs'][0]['pic'].startswith('data:image/png'))
s, r = call('pics', {'a': ['info@demo.test', '../../etc@x.test', 'nobody@example.invalid']}); check('picture lookup', s == 200 and r['pics'].get('info@demo.test', '').startswith('data:'), str(r)[:200])
s, r = call('pad', {'tasks': [{'t': 'Call', 'link': 'javascript:alert(1)'}], 'notes': []}); check('tasks', r['pad']['tasks'][0]['link'] == '' and call('boot')[1]['pad']['tasks'][0]['t'] == 'Call')
call('settings', {'conv': False}); check('single message view', all(x['n'] == 1 for x in lst(f='INBOX')['rows'])); call('settings', {'conv': True, 'tabs': []}); check('tabs off', 'tabs' not in lst(f='INBOX', cat='primary'))
call('settings', {'tabs': ['promotions', 'social', 'updates']}); r = lst(f='INBOX', cat='primary')['tabs']; check('tab preview', set(r) == {'promotions', 'social', 'updates'} and all('n' in x for x in r.values()) and '\u2014' in r['updates']['t'], r)
for t, n in (('unread', 2), ('starred', 2), ('important', 2), ('priority', 3)):
    call('settings', {'inbox': t}); r = lst(f='INBOX', cat='primary'); g = [x['g'] for x in r['rows']]; check('inbox type ' + t, len(r['secs']) == n and g == sorted(g) and sum(r['secs']) == r['total'] and 'tabs' not in r, r.get('secs'))
call('settings', {'inbox': 'unread'}); r = lst(f='INBOX'); check('unread really first', all(x['unread'] == (x['g'] == 0) for x in r['rows'])); call('settings', {'inbox': 'bad'}); check('bad inbox type ignored', call('boot')[1]['set']['inbox'] == 'unread'); call('settings', {'inbox': 'default'})
def head(subj, top, rest=''):
    raw = f'{top}From: A <a@send.test>\r\nTo: info@demo.test\r\nSubject: {subj}\r\n{rest}\r\nx\r\n'; subprocess.run(['docker', 'exec', '-i', 'xmail-test-dovecot-1', 'doveadm', 'save', '-u', 'info@demo.test', '-m', 'INBOX'], input=raw.encode(), check=True)
    x = find(subj, f='INBOX'); return call('thread', {'f': 'INBOX', 'u': x['u']})[1]['msgs'][-1]
AR = 'Authentication-Results: srv.test; dkim=pass header.d=send.test header.s=x\r\n'; RC = 'Received: from a by srv.test with esmtps (TLS1.3) id 1; Wed, 23 Dec 2026 10:00:00 +0000\r\n'
m = head('Trusted head', 'Received: from srv by srv with LMTP id 2; Wed, 23 Dec 2026 10:00:01 +0000\r\n' + RC, 'Return-Path: <b@mail.send.test>\r\n'); check('delivery facts', m['tls'] and m['by'] == 'mail.send.test' and m['signed'] == '', {k: m[k] for k in ('tls', 'by', 'signed')})
check('signed-by', head('Signed head', AR + RC)['signed'] == 'send.test'); check('forged signed-by ignored', head('Forged head', RC + AR)['signed'] == ''); check('forged without Received ignored', head('Forged two', AR)['signed'] == '')
PH = 'X-XMail-Picture: ' + png + '\r\n'
check('unverified sender picture hidden', head('Pic forged', RC, PH)['pic'] == ''); check('verified sender picture shown', head('Pic signed', AR + RC, PH)['pic'].startswith('data:image/png'))
check('signature of another domain is not enough', head('Pic other', AR.replace('send.test', 'evil.test') + RC, PH)['pic'] == '')
call('contact', {'a': 'a@send.test', 'n': 'A'}); check('known person picture shown', head('Pic known', RC, PH)['pic'].startswith('data:image/png'))
import urllib.error
def raw(path, d=None, h={}):
    try: r = urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:18080/' + path, d, h)); return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e: return e.code, e.headers, e.read()
check('no cross-site calls', raw('api.php?a=settings', b'{}')[0] == 405 and raw('api.php?a=boot')[0] == 405)
check('internal methods closed', all(raw('api.php?a=' + a, b'{}', {'X-XMail': '1'})[0] == 404 for a in ('mail', 'done', 'config', '__construct', 'due', 'address', 'compose')))
evil = ['../../../../etc/passwd', '../settings', 'a' * 31 + '/', '0' * 32 + '/../x']
check('file paths refused', all(raw('api.php?a=upfile&id=' + urllib.parse.quote(b))[0] in (404, 422) for b in evil) and call('send', {'to': [{'a': 'x@y.test'}], 'html': 'x', 'files': [evil[0]]})[0] == 422)
check('IMAP commands not injected', all(call('list', {'f': f})[0] == 422 for f in ('INBOX\r\nX LOGOUT', '"', '../x')) and call('list', {'q': 'from:"a\r\nX1 DELETE INBOX"'})[0] == 200 and call('list', {'f': 'INBOX'})[0] == 200)
check('recipient and header injection refused', call('send', {'to': [{'a': 'x@y.test>\r\nRCPT TO:<z@y.test'}], 'html': 'x'})[0] == 422)
call('send', {'to': [{'a': 'x@y.test', 'n': 'N\r\nBcc: z@y.test'}], 'subject': 'Inj\r\nBcc: z@y.test', 'html': 'x', 'irt': '<a@b>\n', 'refs': ['<c@d>\r\nX-Bad: 1']}); r = find('Inj', f=F('sent')); s, _, b = raw(f"api.php?a=raw&f={urllib.parse.quote(r['f'])}&u={r['u'][-1]}"); check('mail headers not injected', s == 200 and b'\nBcc:' not in b and b'X-Bad' not in b and b'\nMIME-Version' in b.split(b'\r\n\r\n')[0], b[:500])
s, h, _ = raw('api.php?a=upload&name=x.svg&type=image/svg%2Bxml', b'<svg onload=alert(1)>', {'X-XMail': '1'}); i = json.loads(_)['id']; s, h, _ = raw('api.php?a=upfile&id=' + i); check('SVG and HTML only download', h['Content-Type'] == 'application/octet-stream' and 'attachment' in h['Content-Disposition'] and 'sandbox' in h['Content-Security-Policy'] and h['X-Content-Type-Options'] == 'nosniff')
print(f'{ok} passed, {bad} failed'); sys.exit(bool(bad))
