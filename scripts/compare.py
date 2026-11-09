"""Compare the Astro build (dist/) with the hand-written pages on main (public/*.html).
Normalises the expected differences (absolute paths, generated attribute order, whitespace)
and prints anything else that differs. Usage: python3 scripts/compare.py OLD_DIR dist"""
import difflib, glob, html, os, re, sys

old_dir, new_dir = sys.argv[1], sys.argv[2]
MAP = {"article.html": "articles/best-interest-of-the-child.html"}

def norm(s):
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', '', s, flags=re.S)
    s = re.sub(r'(src|href|srcset|content)="/', r'\1="', s)
    s = re.sub(r'(\s)/assets/', r'\1assets/', s)
    s = s.replace('href=""', 'href="index.html"').replace('href="#', 'href="#')
    s = s.replace('https://soun4sy.online/assets/', 'assets/')
    s = re.sub(r'href="articles/best-interest-of-the-child\.html"', 'href="article.html"', s)
    s = re.sub(r'<link rel="stylesheet" href="assets/css/timeline.css">', '', s)
    s = re.sub(r'<script[^>]*timeline[^>]*>(</script>)?|<script>window\.SOUN_TL=.*?</script>', '', s, flags=re.S)
    s = html.unescape(s)
    s = re.sub(r'>\s+<', '><', s)
    s = re.sub(r'\s+', ' ', s)
    return re.sub(r'><', '>\n<', s).splitlines()

total = 0
for old in sorted(glob.glob(os.path.join(old_dir, "*.html"))):
    name = os.path.basename(old)
    new = os.path.join(new_dir, MAP.get(name, name))
    if not os.path.exists(new):
        print(f"MISSING {name}"); total += 1; continue
    a, b = norm(open(old, encoding="utf-8").read()), norm(open(new, encoding="utf-8").read())
    d = [l for l in difflib.unified_diff(a, b, lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
    print(f"== {name}: {len(d)} differing lines")
    for l in d[:40]: print("   " + l[:220])
    total += len(d)
print(f"\nTOTAL differing lines: {total}")
