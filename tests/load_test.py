"""50 people using one server at once: open, list, read, poll. Prints latency."""
import json, time, urllib.request, concurrent.futures as c
def call(a, d=None):
    r = urllib.request.Request('http://127.0.0.1:18080/api.php?a=' + a, json.dumps(d or {}).encode(), {'X-XMail': '1', 'Content-Type': 'application/json'}); t = time.time()
    try:
        with urllib.request.urlopen(r, timeout=60) as x: x.read(); ok = True
    except Exception as e: ok = False
    return a, time.time() - t, ok
def person(_): return [call('boot'), call('list', {'f': 'INBOX'}), call('thread', {'f': 'INBOX', 'u': [64, 65]}), call('tick'), call('tick')]
for n in (1, 50):
    t = time.time()
    with c.ThreadPoolExecutor(n) as p: res = [x for r in p.map(person, range(n)) for x in r]
    print(f'{n} users: {len(res)} requests in {time.time() - t:.1f}s, failed {sum(not x[2] for x in res)}')
    for a in ('boot', 'list', 'thread', 'tick'):
        v = sorted(x[1] for x in res if x[0] == a); print(f'  {a:7} median {v[len(v) // 2] * 1000:.0f} ms, slowest {v[-1] * 1000:.0f} ms')
