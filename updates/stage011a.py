"""stage011a - server also exposes data as .js for script-tag loading
------------------------------------------------------------
- server.py: on each PUT, write both .json and .js
- server.py: on GET /data/*.js, serve generated .js
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage011a: server writes .js copies --")
    p = root / "server.py"
    if not p.exists():
        print("  (skip) server.py not found"); return
    t = p.read_text(encoding="utf-8")

    # add a helper that writes .js next to .json, right after the initial FILES loop
    old = (
        "for n, v in FILES.items():\n"
        "    p = os.path.join(D, n + '.json')\n"
        "    if not os.path.exists(p):\n"
        "        with open(p, 'w', encoding='utf-8') as f: json.dump(v, f, ensure_ascii=False, indent=2)\n"
    )
    new = (
        "for n, v in FILES.items():\n"
        "    p = os.path.join(D, n + '.json')\n"
        "    if not os.path.exists(p):\n"
        "        with open(p, 'w', encoding='utf-8') as f: json.dump(v, f, ensure_ascii=False, indent=2)\n"
        "\n"
        "def write_js(n, data):\n"
        "    var = 'window.__CONTACTS__' if n == 'contacts' else 'window.__COMPANIES__'\n"
        "    js = os.path.join(D, n + '.js')\n"
        "    with open(js, 'w', encoding='utf-8') as f:\n"
        "        f.write(var + ' = ' + json.dumps(data, ensure_ascii=False) + ';')\n"
        "\n"
        "for n in FILES:\n"
        "    jp = os.path.join(D, n + '.json')\n"
        "    try:\n"
        "        with open(jp, encoding='utf-8') as f: write_js(n, json.load(f))\n"
        "    except Exception: pass\n"
    )
    if "def write_js" in t:
        print("  (skip) write_js already present")
    elif old in t:
        t = t.replace(old, new, 1)
        print("  (patched) write_js helper")
    else:
        print("  (skip) FILES loop pattern not found")
        print("  -- done --"); return

    # in do_PUT, after writing the json, also write js
    old2 = (
        "        with open(p, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=2)\n"
        "        s.send_response(204); s.end_headers()\n"
    )
    new2 = (
        "        with open(p, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=2)\n"
        "        write_js(n, d)\n"
        "        s.send_response(204); s.end_headers()\n"
    )
    if "write_js(n, d)" in t:
        print("  (skip) do_PUT already patched")
    elif old2 in t:
        t = t.replace(old2, new2, 1)
        print("  (patched) do_PUT writes .js")
    else:
        print("  (skip) do_PUT pattern not found")

    p.write_text(t, encoding="utf-8")
    print("  (wrote) server.py")
    print("  -- done --")
