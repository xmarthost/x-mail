// Screenshots of the test bench through Edge or Chrome: node tests/shots.mjs <browser.exe> <profile dir> [desktop|mobile]
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [, , exe, prof, only] = process.argv, U = 'http://127.0.0.1:18080/cpsess1/3rdparty/xmail/index.php', out = 'docs/screenshots', port = only === 'mobile' ? 9334 : 9333; mkdirSync(out, { recursive: true });
const p = spawn(exe, ['--headless=new', '--lang=en-US', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + prof + (only || ''), 'about:blank'], { stdio: 'ignore' }), W = ms => new Promise(r => setTimeout(r, ms));
let t; for (let i = 0; i < 40 && !t; i++) { await W(250); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch { } }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const cb = {}, errs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { cb[d.id](d); } else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description); else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errs.push(d.params.entry.text + ' ' + (d.params.entry.url || '')); };
const S = (method, params = {}) => new Promise(r => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const H = `const W=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],row=t=>qa('.row').find(r=>r.textContent.includes(t)),btn=t=>qa('button').find(b=>(b.title||b.textContent).trim().startsWith(t)),put=(i,v)=>{i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));},type=async t=>{const e=q('.win .ed');e.focus();getSelection().collapse(e,0);document.execCommand('insertText',false,t);await W(300);};`;
const js = async e => { const r = await S('Runtime.evaluate', { expression: `(async()=>{${H}${e}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) errs.push(r.result.exceptionDetails.exception.description); return r.result.result.value; };
const shot = async n => { const r = await S('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${n}.png`, Buffer.from(r.result.data, 'base64')); console.log(n); };
await S('Page.enable'); await S('Network.enable'); await S('Runtime.enable'); await S('Log.enable');
const write = `q(innerWidth<760?'.fab':'.compose').click();await W(500);put(q('.rc input'),'sara@studio.test,');put(q('.win .sj input'),'Banner for Monday');await type('Hi Sara, the banner looks great. Let us go live on Monday morning.');`;
const D = [['loading', '', 0, ['*app.js*']], ['inbox', `btn('More').click();await W(300);`], ['message', `row('Website launch').click();await W(1800);`], ['details', `qa('.cats button')[1].click();await W(900);row('Winter sale').click();await W(1300);q('.dtb').click();await W(300);`],
  ['reply', `row('Photos from').click();await W(1300);btn('Reply').click();await W(1000);await type('Thank you Bilal, I look forward to the photos.');`], ['menu', `row('Photos from').click();await W(1300);qa('.mh .rt .ib').at(-1).click();await W(300);`],
  ['compose', write], ['settings', `location.hash='#settings/General';await W(700);`], ['quick-settings', `btn('Settings').click();await W(600);`], ['dark', '', 1]];
const M = [['inbox', ''], ['message', `row('Website launch').click();await W(1800);`], ['compose', write], ['menu', `q('.menu').click();await W(600);`], ['newsletter', `qa('.cats button')[1].click();await W(900);row('This week').click();await W(2200);`], ['dark', '', 1]];
for (const [k, w, h, m, sc, list] of [['desktop', 1440, 860, false, 1, D], ['mobile', 390, 844, true, 2, M]].filter(x => !only || x[0] === only)) {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: sc, mobile: m }); await S('Emulation.setTouchEmulationEnabled', { enabled: m });
  for (const [n, code, dark, block] of list) {
    await S('Network.setBlockedURLs', { urls: block || [] });
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
    await S('Page.navigate', { url: U + '?' + Math.random() }); await W(1400); await js(code); await shot(k + '-' + n);
    if (await js('return document.documentElement.scrollWidth>innerWidth')) errs.push(k + '-' + n + ' is wider than the screen');
    await js(`if(q('.win')){btn('Discard draft').click();await W(500);}`);
  }
}
console.log('page errors:', JSON.stringify([...new Set(errs)].filter(x => !x.includes('BLOCKED_BY_CLIENT')))); await S('Browser.close'); p.kill();
