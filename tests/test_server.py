"""Server tests (stdlib only). Run from the project folder:  python3 -m unittest tests.test_server -v
They copy server.py to a temp folder and start it on a private port, so your real data is never touched."""
import json, os, shutil, subprocess, sys, tempfile, time, unittest, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = 8799
BASE = f'http://127.0.0.1:{PORT}'


def call(method, path, body=None, cookie=None, host=None):
    h = {'Host': host or f'127.0.0.1:{PORT}'}
    if cookie: h['Cookie'] = cookie
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, r.read(), r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:
        return e.code, e.read(), None


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp()
        shutil.copy(ROOT / 'server.py', cls.tmp)
        (Path(cls.tmp) / 'index.html').write_text('<html></html>')
        env = dict(os.environ, PHONEBOOK_PORT=str(PORT), PHONEBOOK_NO_BROWSER='1')
        cls.p = subprocess.Popen([sys.executable, 'server.py'], cwd=cls.tmp, env=env,
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try: call('GET', '/api/auth'); break
            except Exception: time.sleep(.1)

    @classmethod
    def tearDownClass(cls):
        cls.p.terminate(); cls.p.wait(); shutil.rmtree(cls.tmp, ignore_errors=True)

    def test_1_open_mode_and_validation(self):
        self.assertEqual(call('GET', '/api/auth')[0], 200)
        self.assertEqual(call('PUT', '/api/contacts', [{'id': 'a'}])[0], 204)
        self.assertEqual(call('PUT', '/api/contacts', {'x': 1})[0], 400)       # wrong shape
        self.assertEqual(call('PUT', '/api/companies', [])[0], 400)
        self.assertEqual(call('GET', '/server.py')[0], 404)                     # not served
        self.assertEqual(call('GET', '/api/contacts', host='evil.com')[0], 403)  # Host check
        self.assertEqual(json.loads(call('GET', '/api/contacts')[1]), [{'id': 'a'}])
        pd = Path(self.tmp) / 'plugins' / 'demo'; pd.mkdir(parents=True)
        (pd / 'plugin.json').write_text(json.dumps({'name': 'Demo', 'entry': 'plugin.js'})); (pd / 'plugin.js').write_text('PB.register({id:"demo"})')
        self.assertEqual(json.loads(call('GET', '/api/plugins')[1])[0]['id'], 'demo')
        self.assertEqual(call('GET', '/plugins/demo/plugin.js')[0], 200)
        self.assertEqual(call('GET', '/plugins/demo/../../server.py')[0], 404)

    def test_2_password_roles_and_restore(self):
        st, b, ck = call('POST', '/api/auth', {'action': 'set', 'password': 'admin1'})
        self.assertEqual(st, 200); admin = ck.split(';')[0]
        self.assertEqual(call('GET', '/api/contacts')[0], 401)                  # locked without cookie
        self.assertEqual(call('GET', '/data/contacts.js')[0], 404)
        self.assertEqual(call('GET', '/data/auth.json', cookie=admin)[0], 404)
        self.assertEqual(call('POST', '/api/auth', {'action': 'login', 'password': 'bad'})[0], 403)
        # viewer password
        self.assertEqual(call('POST', '/api/auth', {'action': 'setviewer', 'password': 'view1', 'current': 'admin1'}, admin)[0], 200)
        st, b, ck = call('POST', '/api/auth', {'action': 'login', 'password': 'view1'})
        self.assertEqual((st, json.loads(b)['role']), (200, 'viewer')); viewer = ck.split(';')[0]
        self.assertEqual(call('GET', '/api/contacts', cookie=viewer)[0], 200)   # can read
        self.assertEqual(call('PUT', '/api/contacts', [], cookie=viewer)[0], 403)  # cannot write
        self.assertEqual(call('GET', '/api/backups', cookie=viewer)[0], 403)
        # admin writes twice; backup list and restore
        self.assertEqual(call('PUT', '/api/contacts', [{'id': 'b'}], cookie=admin)[0], 204)
        names = [x['name'] for x in json.loads(call('GET', '/api/backups', cookie=admin)[1])]
        self.assertTrue(names)
        self.assertEqual(call('POST', '/api/restore', {'name': '../../server.py'}, cookie=admin)[0], 400)
        c = next(n for n in names if n.startswith('contacts-'))
        self.assertEqual(call('POST', '/api/restore', {'name': c}, cookie=admin)[0], 200)
        self.assertEqual(call('POST', '/api/restore', {'name': c}, cookie=viewer)[0], 403)
        # propose / pending flow
        st, b, _ = call('POST', '/api/propose', {'name': 'x.csv', 'kind': 'csv', 'text': 'a,b'}, cookie=viewer)
        self.assertEqual(st, 200)
        self.assertEqual(call('GET', '/api/pending', cookie=viewer)[0], 403)
        lst = json.loads(call('GET', '/api/pending', cookie=admin)[1]); self.assertEqual(lst[0]['by'], 'viewer')
        rec = json.loads(call('GET', '/api/pending?id=' + lst[0]['id'], cookie=admin)[1]); self.assertEqual(rec['text'], 'a,b')
        self.assertEqual(call('POST', '/api/propose', {'kind': 'exe', 'text': 'x'}, cookie=viewer)[0], 400)
        self.assertEqual(call('POST', '/api/pending', {'action': 'delete', 'id': '../x'}, cookie=admin)[0], 400)
        self.assertEqual(call('POST', '/api/pending', {'action': 'delete', 'id': lst[0]['id']}, cookie=viewer)[0], 403)
        self.assertEqual(call('POST', '/api/pending', {'action': 'delete', 'id': lst[0]['id']}, cookie=admin)[0], 200)
        self.assertEqual(json.loads(call('GET', '/api/pending', cookie=admin)[1]), [])
        # verify admin password
        self.assertEqual(call('POST', '/api/auth', {'action': 'verify', 'current': 'admin1'}, admin)[0], 200)
        self.assertEqual(call('POST', '/api/auth', {'action': 'verify', 'current': 'x'}, admin)[0], 403)
        self.assertEqual(call('POST', '/api/auth', {'action': 'verify', 'current': 'admin1'}, viewer)[0], 403)
        # remove password => open again
        self.assertEqual(call('POST', '/api/auth', {'action': 'remove', 'current': 'nope'}, admin)[0], 403)
        self.assertEqual(call('POST', '/api/auth', {'action': 'remove', 'current': 'admin1'}, admin)[0], 200)
        self.assertEqual(call('GET', '/api/contacts')[0], 200)


if __name__ == '__main__':
    unittest.main()
