"""Smoke-test a deployed Soun site: pages, assets, and the form endpoint.
Usage: python3 scripts/smoke.py https://soun-site.example.workers.dev [--no-post]"""
import json, sys, urllib.request, urllib.error

base = sys.argv[1].rstrip("/")
post = "--no-post" not in sys.argv
PAGES = ["/", "/about.html", "/timeline.html", "/articles.html", "/report.html", "/sessions.html", "/kick-off-session.html",
         "/contribute.html", "/civic-initiatives.html", "/faq.html", "/contact.html", "/media.html", "/privacy.html",
         "/assets/css/main.css", "/assets/js/main.js", "/robots.txt", "/sitemap.xml"]
fail = 0

def req(path, data=None):
    r = urllib.request.Request(base + path, data=data, method="POST" if data else "GET",
                               headers={"content-type": "application/json", "user-agent": "soun-smoke"})
    try:
        with urllib.request.urlopen(r, timeout=20) as res:
            return res.status, res.read().decode("utf-8", "replace"), dict(res.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace"), dict(e.headers)

for p in PAGES:
    code, body, _ = req(p)
    ok = code == 200 and (not p.endswith((".html", "/")) or "صون" in body)
    print(("ok  " if ok else "FAIL"), code, p)
    fail += not ok

code, body, _ = req("/no-such-page.html")
print(("ok  " if code == 404 else "FAIL"), code, "/no-such-page.html (expect 404)"); fail += code != 404

if post:
    payload = {"type": "contact", "name": "CI smoke test", "email": "ci@soun4sy.online",
               "topic": "test", "message": "automated smoke test, safe to delete", "website": "", "page": "/ci"}
    code, body, _ = req("/api/submit", json.dumps(payload).encode())
    ok = code == 200 and json.loads(body).get("ok") is True
    print(("ok  " if ok else "FAIL"), code, "POST /api/submit", body[:200]); fail += not ok
    sub = {"type": "subscribe", "name": "CI smoke test", "email": "ci@soun4sy.online", "consent": "on", "website": "", "page": "/ci"}
    code, body, _ = req("/api/submit", json.dumps(sub).encode())
    ok = code == 200 and json.loads(body).get("ok") is True
    print(("ok  " if ok else "FAIL"), code, "POST /api/submit subscribe", body[:200]); fail += not ok
    ini = {"type": "initiative", "name": "CI smoke test", "email": "ci@soun4sy.online", "kind": "test", "title": "smoke test",
           "description": "automated smoke test, safe to delete", "consent": "on", "website": "", "page": "/ci"}
    code, body, _ = req("/api/submit", json.dumps(ini).encode())
    ok = code == 200 and json.loads(body).get("ok") is True
    print(("ok  " if ok else "FAIL"), code, "POST /api/submit initiative", body[:200]); fail += not ok
    code, body, _ = req("/api/submit", json.dumps({"type": "bogus"}).encode())
    print(("ok  " if code == 400 else "FAIL"), code, "POST /api/submit bad type (expect 400)"); fail += code != 400
    code, body, _ = req("/api/review")
    print(("ok  " if code == 405 else "FAIL"), code, "GET /api/review (expect 405)"); fail += code != 405

print(f"\n{fail} failure(s)")
sys.exit(1 if fail else 0)
