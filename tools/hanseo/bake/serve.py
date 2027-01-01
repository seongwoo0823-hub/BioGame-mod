# 작업용 서버: 저장소를 보여 주고, /save?name= 으로 받은 파일을 작업 폴더에 둔다 (이 컴퓨터에서만 접속)
import http.server, os, sys, urllib.parse
REPO, WORK = sys.argv[1], sys.argv[2]
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256   # 여러 명이 한꺼번에 불러도 연결을 놓치지 않게
    daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"; timeout = 30
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js':'text/javascript', '.glb':'model/gltf-binary', '.webp':'image/webp'}
    def translate_path(self, p):
        p = urllib.parse.unquote(p.split('?')[0])
        if p.startswith('/_work/'): return os.path.join(WORK, *[s for s in p[7:].split('/') if s not in ('', '..')])
        return super().translate_path(p)
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
    def do_POST(self):
        if self.headers.get('Origin') not in (None, 'http://localhost:8377'): return self.send_error(403)
        n = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('name',[''])[0]
        f = os.path.normpath(os.path.join(WORK, n))
        if not f.startswith(os.path.normpath(WORK)+os.sep): return self.send_error(400)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        open(f,'wb').write(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(200); self.send_header("Content-Length","2"); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, f, *a):
        if len(a)>1 and str(a[1])[0] in '45': super().log_message(f,*a)
S(('127.0.0.1',8377), lambda *a: H(*a, directory=REPO)).serve_forever()
