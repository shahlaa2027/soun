"""Pre-deploy check: broken internal links/assets fail the build; placeholders are reported."""
import glob, os, re, sys
fail = False
os.chdir(os.path.join(os.path.dirname(__file__), "..", "public"))
for p in sorted(glob.glob("*.html")):
    s = open(p, encoding="utf-8").read()
    for h in re.findall(r'(?:href|src)="([^"]*)"', s):
        h = h.split("#")[0].split("?")[0]
        if h and ":" not in h and not h.startswith("//") and not os.path.exists(h):
            print(f"BROKEN {p}: {h}"); fail = True
    ph = re.findall(r'class="ph"[^>]*>([^<]*)<', s)
    if ph: print(f"placeholders {p}: {len(ph)}")
sys.exit(1 if fail else 0)
