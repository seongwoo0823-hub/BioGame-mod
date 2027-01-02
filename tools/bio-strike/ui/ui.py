# 화면(HUD · 메뉴) 촬영과 점검: 보이지 않는 Edge 를 원격 조종(CDP)해서 기기 크기별로 찍는다. 표준 라이브러리만 씀
# 사용: python tools/bio-strike/ui/ui.py <단계 파일.json> [결과 폴더=strike/H]
#   단계 파일 = [ {"size":"844x390","touch":1}, {"js":"showScreen('story')"}, {"wait":1.2}, {"shot":"lobby"}, {"eval":"innerWidth","as":"w"}, {"reload":1} … ]
#   js 는 await 를 쓸 수 있고, eval 의 결과와 콘솔 오류는 log.json 과 화면에 나온다. 랭킹 전송은 막아 둔다
import base64, json, os, shutil, socket, struct, subprocess, sys, time, urllib.request
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
WORK = "C:/Unreal/HanseoBake"
URL = "http://localhost:8377/games/bio-strike.html"
# 진짜 온라인 서버와 랭킹에 닿지 않게 막음: Peer 는 늘 실패, BioGoal.result·BioRank.submit 은 기록만
STUB = """(() => { window.Peer = function () { throw new Error('검사 중에는 연결하지 않음'); };
 const wrap = (n, f) => { let g; Object.defineProperty(window, n, { configurable: true, get: () => g, set: v => { if (v) for (const k of f) if (v[k]) v[k] = (...a) => { (window.GOALLOG = window.GOALLOG || []).push([n + '.' + k, ...a]); }; g = v; } }); }; wrap('BioGoal', ['result']); wrap('BioRank', ['submit']); })();"""

class WS:
    def __init__(s, url):
        host, path = url[5:].split('/', 1); h, p = host.split(':'); s.k = socket.create_connection((h, int(p)), 30); s.b = b''
        s.k.sendall(f"GET /{path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        while b'\r\n\r\n' not in s.b: s.b += s.k.recv(4096)
        s.b = s.b.split(b'\r\n\r\n', 1)[1]; s.n = 0; s.ev = []
    def need(s, n):
        while len(s.b) < n:
            d = s.k.recv(1 << 20)
            if not d: raise EOFError
            s.b += d
        r, s.b = s.b[:n], s.b[n:]; return r
    def recv(s):
        out = b''
        while 1:
            a, b = s.need(2); n = b & 127
            if n == 126: n = struct.unpack('>H', s.need(2))[0]
            elif n == 127: n = struct.unpack('>Q', s.need(8))[0]
            out += s.need(n)
            if a & 128: return json.loads(out)
    def cmd(s, m, limit=90, **p):
        s.n += 1; d = json.dumps({'id': s.n, 'method': m, 'params': p}).encode(); k = os.urandom(4); L = len(d)
        h = b'\x81' + (bytes([128 | L]) if L < 126 else bytes([254]) + struct.pack('>H', L) if L < 65536 else bytes([255]) + struct.pack('>Q', L))
        s.k.sendall(h + k + bytes(c ^ k[i & 3] for i, c in enumerate(d))); s.k.settimeout(limit)
        while 1:
            r = s.recv()
            if r.get('id') == s.n: return r
            s.ev.append(r)

def main():
    steps = json.load(open(sys.argv[1], encoding='utf-8')); out = sys.argv[2] if len(sys.argv) > 2 else 'strike/H'
    D = f"{WORK}/shots/{out}"; os.makedirs(D, exist_ok=True); prof = f"{WORK}/prof/ui_{os.getpid()}"
    lock = None
    while not lock:                                  # shot.sh 와 같은 줄 서기 (동시에 3개까지)
        for i in '123':
            try: os.mkdir(f"{WORK}/lock/{i}"); lock = f"{WORK}/lock/{i}"; break
            except FileExistsError: pass
        else: time.sleep(1)
    p = subprocess.Popen([EDGE, '--headless=new', f'--user-data-dir={prof}', '--no-first-run', '--mute-audio', '--disable-extensions', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', '--window-size=1300,800', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    log = {'errors': [], 'eval': {}}
    try:
        for _ in range(100):
            if os.path.exists(prof + '/DevToolsActivePort'): break
            time.sleep(.1)
        time.sleep(.3); port = open(prof + '/DevToolsActivePort').read().split()[0]
        t = [x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json')) if x['type'] == 'page'][0]
        w = WS(t['webSocketDebuggerUrl']); w.cmd('Page.enable'); w.cmd('Runtime.enable'); w.cmd('Network.enable'); w.cmd('Page.addScriptToEvaluateOnNewDocument', source=STUB)
        def ev(js, limit=90):
            r = w.cmd('Runtime.evaluate', limit, expression='(async()=>{' + js + '})()', awaitPromise=True, returnByValue=True).get('result', {})
            if 'exceptionDetails' in r: log['errors'].append('js: ' + str(r['exceptionDetails'].get('exception', {}).get('description'))[:500] + ' <- ' + js[:80])
            return r.get('result', {}).get('value')
        def load():
            w.cmd('Page.navigate', url=URL); time.sleep(.4); ev("for(let i=0;i<300&&!(window.BS_READY&&document.querySelector('#loading.hidden'));i++) await new Promise(r=>setTimeout(r,100));"); time.sleep(.3)
        loaded = False
        for s in steps:
            if 'size' in s:
                a, b = map(int, s['size'].split('x')); tch = bool(s.get('touch'))
                w.cmd('Emulation.setDeviceMetricsOverride', width=a, height=b, deviceScaleFactor=s.get('dpr', 1), mobile=tch, screenWidth=a, screenHeight=b)
                w.cmd('Emulation.setTouchEmulationEnabled', enabled=tch, maxTouchPoints=5 if tch else 1)
                ua = {'phone': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', 'tablet': 'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'}.get(s.get('dev', 'phone' if min(a, b) < 600 else 'tablet') if tch else '', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')
                w.cmd('Emulation.setUserAgentOverride', userAgent=ua); load(); loaded = True
            elif not loaded: load(); loaded = True
            if 'reload' in s: load()
            if 'js' in s: ev(s['js'])
            if 'wait' in s: time.sleep(s['wait'])
            if 'eval' in s: log['eval'][s.get('as', s['eval'][:40])] = ev('return (' + s['eval'] + ')')
            if 'run' in s: log['eval'][s.get('as', 'run')] = ev(s['run'], 240)
            if 'click' in s:
                xy = ev(f"const e=document.querySelector({json.dumps(s['click'])}),r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]")
                for k in ('mousePressed', 'mouseReleased'): w.cmd('Input.dispatchMouseEvent', type=k, x=xy[0], y=xy[1], button='left', clickCount=1)
            if 'shot' in s:
                r = w.cmd('Page.captureScreenshot', format='jpeg', quality=88); open(f"{D}/{s['shot']}.jpg", 'wb').write(base64.b64decode(r['result']['data']))
        w.cmd('Runtime.evaluate', expression='1')
        for e in w.ev:
            if e.get('method') == 'Runtime.exceptionThrown': d = e['params']['exceptionDetails']; log['errors'].append('예외: ' + str(d.get('exception', {}).get('description', d.get('text')))[:500])
            if e.get('method') == 'Network.responseReceived' and e['params']['response']['status'] >= 400: log['errors'].append(f"{e['params']['response']['status']}: {e['params']['response']['url']}")
            if e.get('method') == 'Network.loadingFailed' and not e['params'].get('canceled'): log['errors'].append('받지 못함: ' + e['params'].get('errorText', '') + ' ' + e['params'].get('type', ''))
            if e.get('method') == 'Runtime.consoleAPICalled' and e['params']['type'] in ('error', 'warning'): log['errors'].append(e['params']['type'] + ': ' + ' '.join(str(a.get('value', a.get('description', ''))) for a in e['params']['args'])[:500])
    except Exception as e: log['errors'].append('도구: ' + repr(e))
    finally:
        p.terminate()
        try: p.wait(5)
        except Exception: p.kill()
        os.rmdir(lock); time.sleep(.5); shutil.rmtree(prof, ignore_errors=True)
    s = json.dumps(log, ensure_ascii=False, indent=1); open(f"{D}/log.json", 'w', encoding='utf-8').write(s); sys.stdout.reconfigure(encoding='utf-8'); print(s[:7000])
main()
