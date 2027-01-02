"""가장 무거운 자리 속도:  python perf_cpu.py <맵> <화질> [가로x세로]  → 평소 / CPU 4배 / 6배 느리게 한 중간값·95% (ms)
개발자 도구의 CPU 제한(Emulation.setCPUThrottlingRate)을 쓴다. 표준 라이브러리만 사용."""
import sys, os, json, time, socket, base64, struct, subprocess, urllib.request, urllib.parse, tempfile, shutil
m, q = sys.argv[1], sys.argv[2]; size = sys.argv[3] if len(sys.argv) > 3 else '1280x720'
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close(); prof = tempfile.mkdtemp(prefix='bsperf_')
js = "(0,eval)(await (await fetch('/tools/bio-strike/engine/heavy.js')).text());window.HR=await HV(20)"
url = 'http://localhost:8377/tools/bio-strike/shot.html?' + urllib.parse.urlencode({'out': f'strike/hv_{m}_{q}', 'map': m, 'q': q, 'w': 'rifle', 'size': size, 't': '.05', 'js': js, 'eval': 'return window.HR'}, quote_via=urllib.parse.quote)
log = f'C:/Unreal/HanseoBake/shots/strike/hv_{m}_{q}/log.json'
if os.path.exists(log): os.remove(log)
P = subprocess.Popen([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', '--headless=new', f'--user-data-dir={prof}', f'--remote-debugging-port={port}', '--remote-allow-origins=*', '--no-first-run', '--mute-audio', '--disable-extensions', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--window-size=1960,1160', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(80):
        try:
            t = [x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json')) if x['type'] == 'page']
            if t: break
        except Exception: pass
        time.sleep(.25)
    u = urllib.parse.urlparse(t[0]['webSocketDebuggerUrl']); w = socket.create_connection((u.hostname, u.port)); w.settimeout(60)
    w.sendall(f'GET {u.path} HTTP/1.1\r\nHost: {u.netloc}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode()); f = w.makefile('rb')
    while f.readline().strip(): pass
    n = 0
    def call(meth, **p):
        global n; n += 1; d = json.dumps({'id': n, 'method': meth, 'params': p}).encode(); k = os.urandom(4); L = len(d); w.sendall(bytes([0x81]) + (bytes([0x80 | L]) if L < 126 else bytes([0x80 | 126]) + struct.pack('>H', L)) + k + bytes(b ^ k[i % 4] for i, b in enumerate(d)))
        while True:
            h = f.read(2); L = h[1] & 127; L = struct.unpack('>H', f.read(2))[0] if L == 126 else struct.unpack('>Q', f.read(8))[0] if L == 127 else L; r = json.loads(f.read(L))
            if r.get('id') == n: return r.get('result', {})
    last = None; t0 = time.time()
    while time.time() - t0 < 150 and not os.path.exists(log):
        v = call('Runtime.evaluate', expression='window.TH', returnByValue=True).get('result', {}).get('value')
        if v != last and v in (1, 4, 6): call('Emulation.setCPUThrottlingRate', rate=v); call('Runtime.evaluate', expression=f'window.THOK={v}'); last = v
        elif v == 'end' and last != 'end': call('Emulation.setCPUThrottlingRate', rate=1); last = 'end'
        time.sleep(.1)
    time.sleep(.4); J = json.load(open(log, encoding='utf8')); print(m, q, json.dumps(J.get('eval')), '오류', len(J['errors']), [e[:140] for e in J['errors']][:2])
finally:
    P.terminate()
    try: P.wait(5)
    except Exception: P.kill()
    time.sleep(.5); shutil.rmtree(prof, ignore_errors=True)
