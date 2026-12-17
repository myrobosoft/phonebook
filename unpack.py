#!/usr/bin/env python3
"""
RobOS32 unpacker — از یک فایل متنی base64، پروژه را بازسازی می‌کند.
Usage: python3 unpack.py <pack.txt> [target_dir]
"""
import base64, zlib, sys
from pathlib import Path


def main():
    if len(sys.argv) < 2:
        print("usage: python3 unpack.py <pack.txt> [target_dir]")
        return 1

    src = Path(sys.argv[1])
    dst = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("unpacked")

    text = src.read_text()
    lines = text.split("\n")

    if not lines[0].startswith("=== ROBOS32 PACK"):
        print("(err) not a RobOS32 pack file")
        return 1

    # پیدا کردن START و END
    start_idx = lines.index("=== START ===")
    end_idx = lines.index("=== END ===")

    dst.mkdir(parents=True, exist_ok=True)

    n = 0
    for line in lines[start_idx + 1:end_idx]:
        if ":" not in line:
            continue
        path_str, b64 = line.split(":", 1)
        try:
            comp = base64.b64decode(b64)
            raw = zlib.decompress(comp)
        except Exception as e:
            print(f"  (err) {path_str}: {e}")
            continue

        out = dst / path_str
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(raw)
        n += 1

    print(f"unpacked {n} files to {dst}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
