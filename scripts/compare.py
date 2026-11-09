"""Compare the Astro build (dist/) with the hand-written pages on main (public/*.html).
Normalises the expected differences (absolute paths, generated attribute order, whitespace)
and prints anything else that differs. Usage: python3 scripts/compare.py OLD_DIR dist"""
import difflib, glob, html, os, re, sys

old_dir, new_dir = sys.argv[1], sys.argv[2]
MAP = {"article.html": "articles/best-interest-of-the-child.html"}

from html.parser import HTMLParser

class Tok(HTMLParser):
    """Canonical token stream: start tags with sorted attributes, and text. End tags and comments
    are ignored, so <path/> and <path></path> compare equal."""
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out = []
    def handle_starttag(self, t, a):
        a = sorted((k, fix(v or "")) for k, v in a if v is not None or True)
        self.out.append("<" + t + " " + " ".join(f'{k}="{v}"' for k, v in a) + ">")
    handle_startendtag = handle_starttag
    def handle_data(self, d):
        d = re.sub(r"\s+", " ", d).strip()
        if d: self.out.append(d)

def fix(v):
    v = re.sub(r"^https://soun4sy\.online/assets/", "assets/", v)
    v = re.sub(r"^/assets/", "assets/", v); v = re.sub(r"(\s)/assets/", r"\1assets/", v)
    v = {"/": "index.html", "/articles/best-interest-of-the-child.html": "article.html"}.get(v, v)
    v = re.sub(r"^/(?=[a-z-]+\.html)", "", v); v = re.sub(r"^/#", "index.html#", v)
    return v

def norm_tokens(s):
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', '', s, flags=re.S)
    s = re.sub(r'<link rel="stylesheet" href="/?assets/css/timeline.css">', '', s)
    s = re.sub(r'<script[^>]*timeline[^>]*>(</script>)?|<script>window\.SOUN_TL=.*?</script>', '', s, flags=re.S)
    t = Tok(); t.feed(s); return t.out

def norm_old(s):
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
    a, b = norm_tokens(open(old, encoding="utf-8").read()), norm_tokens(open(new, encoding="utf-8").read())
    d = [l for l in difflib.unified_diff(a, b, lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
    print(f"== {name}: {len(d)} differing lines")
    for l in d[:40]: print("   " + l[:220])
    total += len(d)
print(f"\nTOTAL differing lines: {total}")
