"""
Download local copies of every photo listed in js/content.js (PHOTOS)
into images/<key>.jpg, so the game works offline and doesn't depend on
Wikimedia Commons staying reachable.

Run from the project folder:
    python3 tools/download_photos.py

Needs only Python 3 (no extra packages) and an internet connection.
"""
import pathlib
import re
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
content = (ROOT / "js" / "content.js").read_text(encoding="utf-8")
block = content[content.index("const PHOTOS = {"):content.index("Object.keys(PHOTOS)")]
entries = re.findall(r'"([\w-]+)":\s*\{\s*file:\s*"([^"]+)"', block)

out_dir = ROOT / "images"
out_dir.mkdir(exist_ok=True)
headers = {"User-Agent": "FoxfireLedgerClassProject/1.0 (student game; downloads credited photos once)"}

for key, file in entries:
    dest = out_dir / f"{key}.jpg"
    if dest.exists():
        print(f"skip  {key} (already downloaded)")
        continue
    name = urllib.parse.quote(file.replace(" ", "_"))
    url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{name}?width=1280"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
            dest.write_bytes(r.read())
        print(f"saved {key}  <- {file}")
    except Exception as e:  # keep going; the game falls back to Commons or a placeholder
        print(f"FAIL  {key}: {e}")
    time.sleep(1)  # be polite to Wikimedia

print("Done. Photos are in", out_dir)
