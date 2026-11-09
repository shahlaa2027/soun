"""Pre-deploy check: broken internal links/assets fail the build; placeholders are reported."""
import glob, os, re, sys
fail = False
root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "dist")
if not os.path.isdir(root):
    print(f"check: {root} not built yet, skipping (runs again after the Astro build)"); sys.exit(0)
os.chdir(root)
for p in sorted(glob.glob("**/*.html", recursive=True)):
    s = open(p, encoding="utf-8").read()
    for h in re.findall(r'(?:href|src)="([^"]*)"', s):
        h = h.split("#")[0].split("?")[0]
        if not h or ":" in h or h.startswith("//"): continue
        target = h.lstrip("/") if h.startswith("/") else os.path.join(os.path.dirname(p), h)
        if target == "": target = "index.html"
        if not os.path.exists(target):
            print(f"BROKEN {p}: {h}"); fail = True
    ph = re.findall(r'class="ph"[^>]*>([^<]*)<', s)
    if ph: print(f"placeholders {p}: {len(ph)}")
sys.exit(1 if fail else 0)
