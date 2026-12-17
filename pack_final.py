#!/usr/bin/env python3
"""
phonebook packer v2 — فقط فایل‌های .cpp/.hpp/.h/.S/.py/.json/.ld
با zlib + base64
"""
import base64, zlib, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# پوشه‌هایی که نباید بسته‌بندی شوند (نام دقیق پوشه‌ها)
SKIP_DIRS = {
    "__pycache__", ".git", ".backups", "build", "unpacked",
    "phonebookmin", "phonebookpack", "backup",
}

# پسوندهای مجاز
ALLOWED_EXT = {
    ".cpp", ".hpp", ".h", ".S", ".s", ".py",
    ".json", ".ld", ".txt", ".md", ".rs", ".zig", ".toml",
    ".html", ".css", ".js",
}


def collect(root: Path):
    files = []
    for p in sorted(root.rglob("*")):
        if not p.is_file():
            continue

        # چک پوشه‌های skip
        if any(part in SKIP_DIRS for part in p.parts):
            continue

        # فایل‌های خود اسکریپت‌های pack/unpack را رد کن
        if p.name.startswith("pack_") or p.name.startswith("unpack"):
            continue

        if p.suffix.lower() not in ALLOWED_EXT:
            continue

        # محدودیت اندازه: فایل‌های بزرگ‌تر از 200KB را رد کن
        try:
            if p.stat().st_size > 200_000:
                continue
        except OSError:
            continue

        files.append(p)
    return files


def main():
    # مسیر خروجی از آرگومان؛ اگر نسبی بود نسبت به CWD
    if len(sys.argv) > 1:
        out = Path(sys.argv[1])
        if not out.is_absolute():
            out = Path.cwd() / out
    else:
        out = ROOT / "phonebook" / "phonebook_src.txt"

    files = collect(ROOT)
    print(f"ROOT: {ROOT}")
    print(f"found {len(files)} files")

    lines = ["=== phonebook SOURCE v2 ===", f"FILES: {len(files)}", "=== START ==="]

    total_raw = 0
    total_packed = 0
    for p in files:
        try:
            raw = p.read_bytes()
        except OSError:
            continue
        comp = zlib.compress(raw, 9)
        b64 = base64.b64encode(comp).decode("ascii")
        rel = p.relative_to(ROOT)
        lines.append(f"{rel}:{b64}")
        total_raw += len(raw)
        total_packed += len(b64)

    lines.append("=== END ===")
    text = "\n".join(lines)

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text)

    print(f"  raw:    {total_raw:>10} bytes")
    print(f"  packed: {total_packed:>10} bytes ({100*total_packed//max(1,total_raw)}%)")
    print(f"  file:   {out}")
    print(f"  lines:  {len(lines)}")


if __name__ == "__main__":
    main()