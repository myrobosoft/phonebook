# Local phonebook server v3.6.6 — stdlib only, listens on 127.0.0.1 only.
# Optional password (data/auth.json, PBKDF2). To reset a forgotten password: delete data/auth.json.
import http.server, json, os, re, shutil, time, threading, webbrowser, hashlib, hmac, secrets, urllib.parse
from http.cookies import SimpleCookie

VERSION = '3.6.6'
ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data'); B = os.path.join(D, 'backup'); PD = os.path.join(D, 'pending')
PLG = os.path.join(ROOT, 'plugins'); PORT = int(os.environ.get('PHONEBOOK_PORT', 8765))
AUTH_FILE = os.path.join(D, 'auth.json')
FILES = {'contacts': [], 'companies': {'companies': [], 'history': []}}
SHAPE = {'contacts': list, 'companies': dict}
LOCK = threading.RLock()
SESS = {}                    # token -> (expiry, role)  (memory only; restart = log in again)
PD_RE = re.compile(r'\d{13}-[a-z0-9]{6}\.json')
BK_RE = re.compile(r'(contacts|companies)-\d{8}-\d{6}R?\.json')
SESS_TTL = 7 * 24 * 3600
FAILS = []                   # timestamps of recent failed password attempts
MAX_BODY = 64 * 1024 * 1024
MAX_PENDING = 50
MAX_BACKUPS_PER_KIND = 30

os.makedirs(B, exist_ok=True)
os.makedirs(PD, exist_ok=True)


# ---------- persistence ----------
def atomic_write(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    for _ in range(10):      # Windows: target may be briefly locked by AV/indexer
        try:
            os.replace(tmp, path); return
        except PermissionError:
            time.sleep(.1)
    raise PermissionError(path)


def write_js(n, data):
    """Write the optional JS mirror. Never raises: a failed mirror must not fail the save."""
    var = 'window.__CONTACTS__' if n == 'contacts' else 'window.__COMPANIES__'
    js = os.path.join(D, n + '.js')
    try:
        tmp = js + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            f.write(var + ' = ' + json.dumps(data, ensure_ascii=False) + ';')
        for _ in range(10):
            try:
                os.replace(tmp, js); return
            except PermissionError:
                time.sleep(.1)
    except OSError as e:
        print('(warn) could not write', js, e)


# bootstrap data files
for n, v in FILES.items():
    p = os.path.join(D, n + '.json')
    if not os.path.exists(p):
        atomic_write(p, v)
    try:
        with open(p, encoding='utf-8') as f:
            write_js(n, json.load(f))
    except Exception:
        pass


def save(n, d):
    p = os.path.join(D, n + '.json')
    with LOCK:
        bk = sorted(f for f in os.listdir(B) if f.startswith(n + '-'))
        if os.path.exists(p) and (not bk or time.time() - os.path.getmtime(os.path.join(B, bk[-1])) > 60):
            shutil.copy2(p, os.path.join(B, f'{n}-{time.strftime("%Y%m%d-%H%M%S")}.json'))
            for f in bk[:max(0, len(bk) - (MAX_BACKUPS_PER_KIND - 1))]:
                try: os.remove(os.path.join(B, f))
                except OSError: pass
        atomic_write(p, d)
    write_js(n, d)           # outside the lock: mirror is best-effort


# ---------- password ----------
def load_auth():
    try:
        with open(AUTH_FILE, encoding='utf-8') as f:
            a = json.load(f)
        return a if a.get('hash') and a.get('salt') and a.get('iters') else None
    except Exception:
        return None


def _hash(pw, salt, iters):
    return hashlib.pbkdf2_hmac('sha256', pw.encode('utf-8'), bytes.fromhex(salt), iters).hex()


def make_rec(pw):
    salt, it = secrets.token_hex(16), 200000
    return {'salt': salt, 'iters': it, 'hash': _hash(pw, salt, it)}


def _verify(rec, pw):
    try:
        return bool(rec) and hmac.compare_digest(_hash(pw, rec['salt'], rec['iters']), rec['hash'])
    except Exception:
        return False


def role_for(pw):
    a = load_auth()
    if not a: return 'admin'
    if _verify(a, pw): return 'admin'
    if _verify(a.get('viewer'), pw): return 'viewer'
    return None


def check_admin(pw):
    a = load_auth()
    return not a or _verify(a, pw)


def save_pw(pw):
    a = load_auth() or {}
    a.update(make_rec(pw))          # keeps an existing viewer password
    atomic_write(AUTH_FILE, a)


def clear_pw():
    try: os.remove(AUTH_FILE)       # also drops the viewer password
    except FileNotFoundError: pass


def restore(name):
    m = BK_RE.fullmatch(name)
    if not m: raise ValueError('bad name')
    n = m.group(1)
    with LOCK:
        with open(os.path.join(B, name), encoding='utf-8') as f: d = json.load(f)
        if not isinstance(d, SHAPE[n]): raise ValueError('bad shape')
        p = os.path.join(D, n + '.json')
        if os.path.exists(p):
            shutil.copy2(p, os.path.join(B, f'{n}-{time.strftime("%Y%m%d-%H%M%S")}R.json'))
        atomic_write(p, d)
    write_js(n, d)


# ---------- throttle ----------
def throttled():
    now = time.time()
    with LOCK:
        FAILS[:] = [t for t in FAILS if now - t < 60]
        return len(FAILS) >= 5


def fail():
    with LOCK: FAILS.append(time.time())
    time.sleep(.5)


# ---------- sessions ----------
def _prune_sessions():
    now = time.time()
    with LOCK:
        for k in [k for k, v in SESS.items() if v[0] <= now]:
            SESS.pop(k, None)


def new_session(role='admin'):
    tok = secrets.token_urlsafe(32)
    with LOCK:
        _prune_sessions()
        SESS[tok] = (time.time() + SESS_TTL, role)
    return tok


def cookie(tok, age=SESS_TTL):
    return f'pb={tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}'


PLG_RE = re.compile(r'/plugins/[a-z0-9_-]{1,40}/[A-Za-z0-9_.-]+')
DATA_OK = {'/data/contacts.js', '/data/companies.js', '/data/contacts.json', '/data/companies.json'}
HOST_OK = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}
ORIGIN_OK = {f'http://127.0.0.1:{PORT}', f'http://localhost:{PORT}'}


class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json'}

    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass

    def end_headers(s):
        s.send_header('Cache-Control', 'no-store' if s.path.startswith('/api/') else 'no-cache')
        s.send_header('X-Content-Type-Options', 'nosniff')
        s.send_header('X-Frame-Options', 'DENY')
        s.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

    # --- checks ---
    def _host_ok(s):
        return s.headers.get('Host', '') in HOST_OK      # DNS-rebinding guard

    def _origin_ok(s):
        o = s.headers.get('Origin')
        return not o or o in ORIGIN_OK

    def _token(s):
        try:
            m = SimpleCookie(s.headers.get('Cookie', '')).get('pb')
            return m.value if m else None
        except Exception:
            return None

    def _role(s):
        if not load_auth(): return 'admin'
        tok = s._token()
        if not tok: return None
        with LOCK:
            e = SESS.get(tok)
            if e and e[0] > time.time(): return e[1]
            SESS.pop(tok, None)
        return None

    def _authed(s): return s._role() is not None

    def _static_ok(s):
        p = urllib.parse.unquote(s.path.split('?', 1)[0].split('#', 1)[0])
        if '..' in p.split('/') or '\\' in p: return False
        if p in ('/', '/index.html', '/favicon.ico'): return True
        if p.startswith(('/css/', '/js/', '/fonts/')) and not p.endswith('/'): return True
        if PLG_RE.fullmatch(p): return s._authed()      # plugin code is served only to logged-in users
        if p in DATA_OK: return s._authed()
        return False     # server.py, data/auth.json, data/backup/, updates/ ... are never served

    # --- helpers ---
    def _json(s, code, obj, ck=None):
        b = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        s.send_response(code); s.send_header('Content-Type', 'application/json; charset=utf-8')
        s.send_header('Content-Length', str(len(b)))
        if ck: s.send_header('Set-Cookie', ck)
        s.end_headers()
        if s.command != 'HEAD': s.wfile.write(b)

    def _read_body(s):
        """Read the full request body, then parse. Always drains the stream before erroring."""
        try:
            n = int(s.headers.get('Content-Length', 0) or 0)
        except ValueError:
            raise ValueError('bad length')
        if n < 0 or n > MAX_BODY: raise ValueError('too large')
        raw = s.rfile.read(n) if n else b''
        return json.loads(raw)

    def _name(s):
        """Extract {contacts|companies} from /api/{name} paths only."""
        if not s.path.startswith('/api/'): return None
        n = s.path.split('?', 1)[0].split('#', 1)[0][5:]
        return n if n in FILES else None

    def _path(s):
        return s.path.split('?', 1)[0].split('#', 1)[0]

    # --- verbs ---
    def do_HEAD(s):
        if not s._host_ok(): return s.send_error(403)
        if s.path.startswith('/api/'):
            # API has no meaningful HEAD; behave like GET but without body
            return s.do_GET()
        if not s._static_ok(): return s.send_error(404)
        return super().do_HEAD()

    def do_GET(s):
        if not s._host_ok(): return s.send_error(403)
        if s.path.startswith('/api/'):
            path = s._path()

            if path == '/api/auth':
                return s._json(200, {'version': VERSION, 'protected': bool(load_auth()),
                                     'authed': s._authed(), 'role': s._role()})

            if path == '/api/plugins':
                if not s._authed(): return s._json(401, {'error': 'auth'})
                out = []
                if os.path.isdir(PLG):
                    for n in sorted(os.listdir(PLG)):
                        mp = os.path.join(PLG, n, 'plugin.json')
                        if re.fullmatch(r'[a-z0-9_-]{1,40}', n) and os.path.isfile(mp):
                            try:
                                with open(mp, encoding='utf-8') as f: m = json.load(f)
                                e = str(m.get('entry', 'plugin.js'))
                                if re.fullmatch(r'[A-Za-z0-9_.-]+', e):
                                    out.append({'id': n, 'name': m.get('name', n),
                                                'version': m.get('version', ''),
                                                'description': m.get('description', ''),
                                                'entry': e, 'css': m.get('css', '')})
                            except Exception:
                                pass
                return s._json(200, out)

            if path == '/api/pending':
                if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
                q = urllib.parse.parse_qs(urllib.parse.urlsplit(s.path).query).get('id', [''])[0]
                if q:
                    if not PD_RE.fullmatch(q): return s.send_error(400)
                    try:
                        with open(os.path.join(PD, q), encoding='utf-8') as f:
                            return s._json(200, json.load(f))
                    except FileNotFoundError:
                        return s.send_error(404)
                    except Exception:
                        return s.send_error(500)
                out = []
                for f in sorted(os.listdir(PD)):
                    if PD_RE.fullmatch(f):
                        try:
                            with open(os.path.join(PD, f), encoding='utf-8') as fh:
                                r = json.load(fh)
                            out.append({'id': f, 't': r.get('t'), 'by': r.get('by'),
                                        'name': r.get('name'), 'kind': r.get('kind'),
                                        'size': len(r.get('text', ''))})
                        except Exception:
                            pass
                return s._json(200, out)

            if path == '/api/backups':
                if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
                fs = sorted((f for f in os.listdir(B) if BK_RE.fullmatch(f)), reverse=True)
                return s._json(200, [
                    {'name': f,
                     'size': os.path.getsize(os.path.join(B, f)),
                     'mtime': int(os.path.getmtime(os.path.join(B, f)))}
                    for f in fs
                ])

            n = s._name()
            if not n: return s.send_error(404)
            if not s._authed(): return s._json(401, {'error': 'auth'})
            with LOCK:
                try:
                    with open(os.path.join(D, n + '.json'), 'rb') as f: b = f.read()
                except FileNotFoundError:
                    return s.send_error(404)
            s.send_response(200)
            s.send_header('Content-Type', 'application/json; charset=utf-8')
            s.send_header('Content-Length', str(len(b)))
            s.end_headers()
            if s.command != 'HEAD': s.wfile.write(b)
            return

        if not s._static_ok(): return s.send_error(404)
        return super().do_GET()

    def do_PUT(s):
        if not s._host_ok() or not s._origin_ok(): return s.send_error(403)
        n = s._name()
        if not n: return s.send_error(404)
        r = s._role()
        if r is None: return s._json(401, {'error': 'auth'})
        if r != 'admin': return s._json(403, {'error': 'read-only account'})
        try:
            d = s._read_body()
        except Exception:
            return s.send_error(400)
        if not isinstance(d, SHAPE[n]):
            return s.send_error(400)   # a malformed PUT must never overwrite good data
        try:
            save(n, d)
        except Exception as e:
            print('(error) save failed:', e)
            return s._json(500, {'error': 'save failed'})
        s.send_response(204); s.end_headers()

    def do_POST(s):
        if not s._host_ok() or not s._origin_ok(): return s.send_error(403)
        path = s._path()
        if path not in ('/api/auth', '/api/restore', '/api/propose', '/api/pending'):
            return s.send_error(404)
        try:
            d = s._read_body()
            if not isinstance(d, dict): raise ValueError('not a dict')
        except Exception:
            return s.send_error(400)

        # --- propose ---
        if path == '/api/propose':
            if s._role() is None: return s._json(401, {'error': 'auth'})
            try:
                cnt = sum(1 for f in os.listdir(PD) if PD_RE.fullmatch(f))
            except OSError:
                cnt = 0
            if cnt >= MAX_PENDING: return s._json(429, {'error': 'too many pending'})
            if d.get('kind') not in ('json', 'csv', 'chart', 'vcf') or not isinstance(d.get('text'), str):
                return s.send_error(400)
            pid = f'{int(time.time() * 1000)}-{secrets.token_hex(3)}.json'
            try:
                atomic_write(os.path.join(PD, pid), {
                    't': int(time.time() * 1000),
                    'by': s._role(),
                    'name': str(d.get('name', ''))[:200],
                    'kind': d['kind'],
                    'text': d['text'],
                })
            except Exception:
                return s._json(500, {'error': 'write failed'})
            return s._json(200, {'ok': True, 'id': pid})

        # --- pending delete ---
        if path == '/api/pending':
            if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
            pid = str(d.get('id', ''))
            if d.get('action') != 'delete' or not PD_RE.fullmatch(pid):
                return s.send_error(400)
            try: os.remove(os.path.join(PD, pid))
            except FileNotFoundError: pass
            return s._json(200, {'ok': True})

        # --- restore ---
        if path == '/api/restore':
            if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
            try:
                restore(str(d.get('name', '')))
            except Exception:
                return s.send_error(400)
            return s._json(200, {'ok': True})

        # --- auth actions ---
        act, a = d.get('action'), load_auth()

        if act == 'verify':              # re-confirm the admin password before applying an approved change
            if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
            if a and throttled(): return s._json(429, {'error': 'too many attempts'})
            if check_admin(str(d.get('current', ''))): return s._json(200, {'ok': True})
            fail(); return s._json(403, {'error': 'bad password'})

        if act == 'login':
            if not a: return s._json(200, {'ok': True, 'role': 'admin'})
            if throttled(): return s._json(429, {'error': 'too many attempts'})
            role = role_for(str(d.get('password', '')))
            if role:
                return s._json(200, {'ok': True, 'role': role}, cookie(new_session(role)))
            fail(); return s._json(403, {'error': 'bad password'})

        if act == 'logout':
            with LOCK: SESS.pop(s._token(), None)
            return s._json(200, {'ok': True}, cookie('', 0))

        if act in ('set', 'remove', 'setviewer'):
            if a:
                if s._role() is None: return s._json(401, {'error': 'auth'})
                if s._role() != 'admin': return s._json(403, {'error': 'admin only'})
                if throttled(): return s._json(429, {'error': 'too many attempts'})
                if not check_admin(str(d.get('current', ''))):
                    fail(); return s._json(403, {'error': 'bad password'})
            elif act == 'setviewer':
                return s._json(400, {'error': 'set an admin password first'})

            if act == 'setviewer':
                v = str(d.get('password', ''))
                if v and len(v) < 4:
                    return s._json(400, {'error': 'viewer password too short'})
                if v and check_admin(v):
                    return s._json(400, {'error': 'viewer password must differ from admin'})
                if v: a['viewer'] = make_rec(v)
                else: a.pop('viewer', None)
                atomic_write(AUTH_FILE, a)
                return s._json(200, {'ok': True})

            if act == 'remove':
                clear_pw()
                with LOCK: SESS.clear()
                return s._json(200, {'ok': True})

            # act == 'set'
            new = str(d.get('password', ''))
            if len(new) < 4:
                return s._json(400, {'error': 'password too short'})
            save_pw(new)
            with LOCK: SESS.clear()          # old sessions die; the caller gets a fresh one
            return s._json(200, {'ok': True, 'role': 'admin'}, cookie(new_session('admin')))

        return s.send_error(400)


if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H)
    if not os.environ.get('PHONEBOOK_NO_BROWSER'):
        threading.Timer(.8, lambda: webbrowser.open(f'http://127.0.0.1:{PORT}')).start()
    print(f'Phonebook {VERSION} running at http://127.0.0.1:{PORT}  (Ctrl+C to stop)'
          + ('  [password protected]' if load_auth() else ''))
    try: srv.serve_forever()
    except KeyboardInterrupt: pass