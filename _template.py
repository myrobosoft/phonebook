"""Helper functions for phonebook stages."""
from pathlib import Path

def write(root: Path, rel: str, content: str, label: str = ""):
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists() and p.read_text(encoding="utf-8") == content:
        print(f"  (unchanged) {rel}")
        return False
    p.write_text(content, encoding="utf-8")
    print(f"  (wrote) {rel}" + (f"  [{label}]" if label else ""))
    return True

def patch(root: Path, rel: str, old: str, new: str, label: str = "", count: int = 1):
    p = root / rel
    if not p.exists():
        print(f"  (err) {rel} not found")
        return False
    txt = p.read_text(encoding="utf-8")
    if old not in txt:
        print(f"  (skip) pattern not found in {rel}" + (f"  [{label}]" if label else ""))
        return False
    if new in txt and old not in txt.replace(new, ""):
        print(f"  (unchanged) {rel}" + (f"  [{label}]" if label else ""))
        return False
    p.write_text(txt.replace(old, new, count), encoding="utf-8")
    print(f"  (patched) {rel}" + (f"  [{label}]" if label else ""))
    return True

def ensure_once(root: Path, rel: str, snippet: str, label: str = ""):
    p = root / rel
    if not p.exists():
        print(f"  (err) {rel} not found")
        return False
    txt = p.read_text(encoding="utf-8")
    if snippet in txt:
        print(f"  (unchanged) {rel}" + (f"  [{label}]" if label else ""))
        return False
    p.write_text(txt + snippet, encoding="utf-8")
    print(f"  (patched) {rel}" + (f"  [{label}]" if label else ""))
    return True
