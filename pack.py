#!/usr/bin/env python3
"""
RobOS32 packer — کل پروژه را در یک فایل متنی base64 می‌ریزد.
Usage: python3 pack.py [output.txt]
"""
import base64, zlib, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# فایل‌ها/پوشه‌هایی که باید بسته‌بندی شوند
INCLUDE_DIRS = ["kernel", "boot", "sdk", "updates"]
INCLUDE_FILES = [
    "build.py", "config.json", "run.py", "setup_robos32.py",
    "boot.S", "linker.ld", "linker_user.ld",
]

# چیزهایی که نباید بسته‌بندی شوند
EXCLUDE_PATTERNS = [
    "__pycache__", ".git", "build/", ".backups/",
    "*.o", "*.elf", "*.bin", "*.img",
    "pack.py", "unpack.py",
]


def should_include(path: Path) -> bool:
    s = str(path)
    for pat in EXCLUDE_PATTERNS:
        if pat in s:
            return False
        if pat.endswith("*") and s.endswith(pat[:-1]):
            return False
    return True


def collect_files():
    files = []
    for d in INCLUDE_DIRS:
        p = ROOT / d
        if p.is_dir():
            for f in sorted(p.rglob("*")):
                if f.is_file() and should_include(f):
                    files.append(f)
    for name in INCLUDE_FILES:
        p = ROOT / name
        if p.exists() and p.is_file() and should_include(p):
            files.append(p)
    # حذف تکراری
    return sorted(set(files))


def main():
    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "phonebook_pack.txt"

    files = collect_files()
    print(f"packing {len(files)} files...")

    lines = []
    lines.append("=== ROBOS32 PACK v1 ===")
    lines.append(f"FILES: {len(files)}")
    lines.append("=== START ===")

    total_raw = 0
    total_packed = 0

    for f in files:
        rel = f.relative_to(ROOT)
        try:
            raw = f.read_bytes()
        except Exception as e:
            print(f"  skip {rel}: {e}")
            continue

        # فشرده‌سازی
        comp = zlib.compress(raw, 9)
        b64 = base64.b64encode(comp).decode("ascii")

        total_raw += len(raw)
        total_packed += len(b64)

        # یک خط: path:b64
        lines.append(f"{rel}:{b64}")

    lines.append("=== END ===")
    text = "\n".join(lines)

    out_path.write_text(text)
    print(f"  raw:    {total_raw:>8} bytes")
    print(f"  packed: {total_packed:>8} bytes ({100*total_packed//max(1,total_raw)}%)")
    print(f"  file:   {out_path}")
    print(f"  lines:  {len(lines)}")


if __name__ == "__main__":
    main()
