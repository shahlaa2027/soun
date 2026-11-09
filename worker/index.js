// Soun — Cloudflare Worker: serves the static site (public/) and receives form submissions.
// POST /api/submit  → validate → store in D1 (table created on first use).

const TYPES = new Set(['contact', 'review', 'registration']);
const MAX_FIELD = 5000;      // chars per field
const MAX_BODY = 20000;      // bytes per request
const RATE_PER_HOUR = 10;    // submissions per IP per hour

// Schema: migrations/0001_submissions.sql (applied to D1 soun-forms).

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function submit(request, env) {
  if (request.method !== 'POST') return json({ message: 'Method not allowed' }, 405);

  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ message: 'تعذّر الإرسال.' }, 403);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ message: 'الرسالة أطول من المسموح.' }, 413);

  let data;
  try { data = JSON.parse(raw); } catch { return json({ message: 'تعذّر قراءة النموذج.' }, 400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ message: 'تعذّر قراءة النموذج.' }, 400);

  // Honeypot: bots fill the hidden "website" field. Pretend success.
  if (data.website) return json({ ok: true });
  delete data.website;

  if (!TYPES.has(data.type)) return json({ message: 'نوع النموذج غير معروف.' }, 400);

  for (const [k, v] of Object.entries(data)) {
    const s = Array.isArray(v) ? v.join(', ') : String(v ?? '');
    if (s.length > MAX_FIELD) return json({ message: 'أحد الحقول أطول من المسموح.' }, 413);
    data[k] = s;
  }
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) {
    return json({ message: 'تأكد من صيغة البريد الإلكتروني.' }, 400);
  }

  const ip = request.headers.get('cf-connecting-ip') || '';
  const ipHash = (await sha256(ip + (env.IP_SALT || 'soun'))).slice(0, 32);

  const recent = await env.DB
    .prepare("SELECT COUNT(*) AS n FROM submissions WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')")
    .bind(ipHash).first();
  if (recent && recent.n >= RATE_PER_HOUR) {
    return json({ message: 'وصلنا عدد كبير من الرسائل منك. حاول مجددًا بعد ساعة.' }, 429);
  }

  const { type, page, name = null, email = null } = data;
  delete data.type; delete data.page;
  const res = await env.DB
    .prepare('INSERT INTO submissions (type, page, name, email, data, ip_hash, country) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(type, String(page || '').slice(0, 200), name, email, JSON.stringify(data), ipHash, request.cf?.country || null)
    .run();

  // Automated smoke tests (scripts/smoke.py) exercise the real write, then remove their own row.
  if (page === '/ci' && name === 'CI smoke test') {
    await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(res.meta.last_row_id).run();
  }

  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/submit') {
      try { return await submit(request, env); }
      catch (e) { console.error(e); return json({ message: 'تعذّر الإرسال. حاول مجددًا بعد قليل.' }, 500); }
    }
    if (url.pathname.startsWith('/api/')) return json({ message: 'Not found' }, 404);
    // html_handling is "none" (URLs keep their .html), so map the root to index.html ourselves.
    if (url.pathname === '/') return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    return env.ASSETS.fetch(request);
  },
};
