"""Tidy demo data for screenshots. Run after a fresh seed."""
import json, urllib.request
def call(a, d=None):
    r = urllib.request.Request('http://127.0.0.1:18080/api.php?a=' + a, json.dumps(d or {}).encode(), {'X-XMail': '1', 'Content-Type': 'application/json'}); return json.loads(urllib.request.urlopen(r).read())
f = {x['role']: x['id'] for x in call('tick')['folders'] if x['role']}
L = [l['id'] for l in call('settings', {'name': 'Demo Store', 'sigs': [{'name': 'Main', 'html': '<b>Demo Store</b><br>Support team'}], 'labels': [{'name': 'Orders', 'color': '#16a34a'}, {'name': 'Clients', 'color': '#0e7490'}, {'name': 'Urgent', 'color': '#dc2626'}]})['set']['labels']]
rows = call('list', {'f': 'INBOX'})['rows']; it = lambda *s: [{'f': r['f'], 'u': r['u']} for r in rows if any(x in r['subj'] for x in s)]
call('move', {'items': it('XSS', 'caf'), 'to': 'trash'}); call('empty', {'f': f['trash']})
call('flag', {'items': it('4201', '4204', '4207'), 'add': [L[0]]}); call('flag', {'items': it('launch'), 'add': [L[1], 'star']}); call('flag', {'items': it('4202'), 'add': [L[2]]})
# Mail for the category tabs
import subprocess, time
from email.utils import formatdate
def deliver(frm, subj, body, mins, extra=''):
    raw = f'Received: from mx.example.test by server.demo.test with esmtps (TLS1.3) tls TLS_AES_256_GCM_SHA384; {formatdate()}\r\nReturn-Path: <bounce@{frm.split("@")[1].strip(">")}>\r\nFrom: {frm}\r\nTo: Demo Store <info@demo.test>\r\nSubject: {subj}\r\nDate: {formatdate(time.time() - mins * 60)}\r\nMessage-ID: <{abs(hash(subj))}@demo>\r\nContent-Type: text/html; charset=utf-8\r\n{extra}\r\n{body}\r\n'
    subprocess.run(['docker', 'exec', '-i', 'xmail-test-dovecot-1', 'doveadm', 'save', '-u', 'info@demo.test', '-m', 'INBOX'], input=raw.encode(), check=True)
U = 'List-Unsubscribe: <https://example.test/u>\r\nList-Id: Weekly offers <offers.example.test>\r\n'
for i, (n, s) in enumerate([('Paper & Ink <hello@paperink.test>', 'New notebooks for the new year'), ('Green Garden <news@garden.test>', 'Winter sale: 30% off plants'), ('City Books <mail@citybooks.test>', 'Ten books we loved this month')]): deliver(n, s, '<p>See what is new in our shop this week.</p>', 40 + i * 200, U)
for i, (n, s) in enumerate([('LinkedIn <notifications@linkedin.com>', 'Ayesha Khan sent you a message'), ('Facebook <notification@facebookmail.com>', 'You have 3 new page followers')]): deliver(n, s, '<p>Open the app to reply.</p>', 90 + i * 300, U)
for i, (n, s) in enumerate([('City Bank <no-reply@citybank.test>', 'Your monthly statement is ready'), ('Fast Courier <noreply@courier.test>', 'Parcel 88213 is out for delivery'), ('Web Host <billing@webhost.test>', 'Invoice 5521 has been paid')]): deliver(n, s, '<p>This is an automatic message.</p>', 60 + i * 260)
deliver('Bilal Ahmed <bilal@studio.test>', 'Photos from the shop visit', '<p>Hi,</p><p>Thank you for your time today. The shop looks great. I will send the edited photos on Friday.</p><p>Best regards,<br>Bilal</p>', 8)
call('tick')
