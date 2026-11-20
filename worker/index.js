// Soun — Cloudflare Worker: serves the static site (public/) and receives form submissions.
// POST /api/submit  → validate → store in D1 (table created on first use).
// type "subscribe" = mailing list sign-up: one row per address (no duplicates), exported from
// /api/admin/subscribers until a mailing service is chosen.

const TYPES = new Set(['contact', 'review', 'registration', 'subscribe']);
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

  const { type, page } = data;
  const name = data.name ? data.name.trim().slice(0, 200) : null;
  const email = data.email ? data.email.trim() : null;
  delete data.type; delete data.page; delete data.name; delete data.email;
  const country = request.cf?.country || null;
  const pagePath = String(page || '').slice(0, 200);

  if (type === 'subscribe') {
    if (!email) return json({ message: 'اكتب بريدك الإلكتروني.' }, 400);
    if (!data.consent) return json({ message: 'وافق على تلقي رسائل صون للمتابعة.' }, 400);
    const added = await addSubscriber(env, { email, name, page: pagePath, source: data.source || 'form', ipHash, country });
    if (pagePath === '/ci' && name === 'CI smoke test' && added) {
      await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(added).run();
    }
    return json(added ? { ok: true } : { ok: true, message: 'بريدك مشترك في قائمة صون من قبل. شكرًا لك.' });
  }

  const res = await env.DB
    .prepare('INSERT INTO submissions (type, page, name, email, data, ip_hash, country) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(type, pagePath, name, email, JSON.stringify(data), ipHash, country)
    .run();

  // Session registration can also opt in to the mailing list.
  if (type === 'registration' && data.newsletter && email) {
    await addSubscriber(env, { email, name, page: pagePath, source: 'registration', ipHash, country });
  }

  // Automated smoke tests (scripts/smoke.py) exercise the real write, then remove their own row.
  if (pagePath === '/ci' && name === 'CI smoke test') {
    await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(res.meta.last_row_id).run();
  }

  return json({ ok: true });
}

/** Adds an address to the mailing list. Returns the new row id, or 0 if it was already there. */
async function addSubscriber(env, { email, name, page, source, ipHash, country }) {
  const addr = email.toLowerCase();
  const seen = await env.DB.prepare("SELECT id FROM submissions WHERE type = 'subscribe' AND email = ? LIMIT 1").bind(addr).first();
  if (seen) return 0;
  const res = await env.DB
    .prepare('INSERT INTO submissions (type, page, name, email, data, ip_hash, country) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind('subscribe', page, name, addr, JSON.stringify({ source: String(source).slice(0, 50) }), ipHash, country)
    .run();
  return res.meta.last_row_id;
}


// ---------------------------------------------------------------------------
// POST /api/review → report review form (multipart, optional file upload).
// Files live in D1 (R2 is not enabled on this account): split into ≤1.5 MB
// chunks in review_files. Limit 10 MB; one file per submission.
// ---------------------------------------------------------------------------
const MAX_FILE = 10 * 1024 * 1024;
const CHUNK = 1536 * 1024;
const FILE_TYPES = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text', rtf: 'application/rtf', txt: 'text/plain',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
};
const REVIEW_FIELDS = { name: 200, email: 200, org: 300, role: 200, phone: 50, telegram: 100, section: 300, kind: 50, comment: MAX_FIELD };
// The first report is open for review until the end of 12 December 2026 (Damascus time).
// Keep in step with reviewUntil in src/data/report.json.
const REVIEW_UNTIL = Date.parse('2026-12-12T23:59:59+03:00');
const PUBLIC_MAX = 3000; // chars of a comment shown on the page

async function ensureCommentsTable(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS public_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')), submission_id INTEGER, name TEXT NOT NULL, role TEXT, org TEXT, section TEXT, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'visible')"),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_pc_status ON public_comments(status, id)'),
  ]);
}

// GET /api/comments → the visible public comments, newest first.
async function comments(request, env) {
  if (request.method !== 'GET') return json({ message: 'Method not allowed' }, 405);
  await ensureCommentsTable(env);
  const rows = await env.DB.prepare("SELECT id, created_at, name, role, org, section, body FROM public_comments WHERE status = 'visible' ORDER BY id DESC LIMIT 300").all();
  return new Response(JSON.stringify({ ok: true, open: Date.now() <= REVIEW_UNTIL, comments: rows.results }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' },
  });
}

async function ensureFilesTable(env) {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS review_files (id INTEGER PRIMARY KEY AUTOINCREMENT, submission_id INTEGER NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, chunk INTEGER NOT NULL, data BLOB NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_rf_sub ON review_files(submission_id, chunk)'),
  ]);
}

async function review(request, env) {
  if (request.method !== 'POST') return json({ message: 'Method not allowed' }, 405);
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ message: 'تعذّر الإرسال.' }, 403);
  const len = +(request.headers.get('content-length') || 0);
  if (len > MAX_FILE + 200000) return json({ message: 'حجم الملف أكبر من 10 ميغابايت.' }, 413);

  let form;
  try { form = await request.formData(); } catch { return json({ message: 'تعذّر قراءة النموذج.' }, 400); }
  if (form.get('website')) return json({ ok: true }); // honeypot
  if (Date.now() > REVIEW_UNTIL && String(form.get('page') || '') !== '/ci') {
    return json({ message: 'انتهت فترة المراجعة العامة للتقرير الأول في 12 كانون الأول (ديسمبر) 2026. شكرًا لاهتمامك؛ تواصل معنا عبر صفحة التواصل.' }, 410);
  }
  const publish = String(form.get('publish') || '') !== '';

  const data = {};
  for (const [k, max] of Object.entries(REVIEW_FIELDS)) {
    const v = String(form.get(k) ?? '').trim();
    if (v.length > max) return json({ message: 'أحد الحقول أطول من المسموح.' }, 413);
    if (v) data[k] = v;
  }
  if (!data.name) return json({ message: 'الاسم مطلوب.' }, 400);
  if (!data.email || !/^\S+@\S+\.\S+$/.test(data.email)) return json({ message: 'تأكد من صيغة البريد الإلكتروني.' }, 400);

  let file = form.get('file');
  if (!(file && typeof file === 'object' && file.size > 0)) file = null;
  let ext = '';
  if (file) {
    if (file.size > MAX_FILE) return json({ message: 'حجم الملف أكبر من 10 ميغابايت.' }, 413);
    ext = (String(file.name).split('.').pop() || '').toLowerCase();
    if (!FILE_TYPES[ext]) return json({ message: 'نوع الملف غير مدعوم. الأنواع المقبولة: PDF، Word، ODT، RTF، TXT، JPG، PNG.' }, 415);
  }
  if (!file && !data.comment) return json({ message: 'أرفق ملفًا أو اكتب تعليقًا.' }, 400);
  if (publish && !data.comment) return json({ message: 'اكتب تعليقك في خانة «تعليقك» حتى يُنشر على الصفحة.' }, 400);
  if (publish && data.comment.length > PUBLIC_MAX) return json({ message: `التعليق المنشور حتى ${PUBLIC_MAX} حرف. اختصره، أو أرسل نصًا أطول دون نشر أو في ملف مرفق.` }, 413);

  const ip = request.headers.get('cf-connecting-ip') || '';
  const ipHash = (await sha256(ip + (env.IP_SALT || 'soun'))).slice(0, 32);
  const recent = await env.DB
    .prepare("SELECT COUNT(*) AS n FROM submissions WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')")
    .bind(ipHash).first();
  if (recent && recent.n >= RATE_PER_HOUR) return json({ message: 'وصلنا عدد كبير من الرسائل منك. حاول مجددًا بعد ساعة.' }, 429);

  const page = String(form.get('page') || '/report.html').slice(0, 200);
  const { name, email } = data;
  if (file) data.file = { name: String(file.name).slice(0, 200), size: file.size, type: FILE_TYPES[ext] };
  if (publish) data.publish = true;
  delete data.name; delete data.email;
  const res = await env.DB
    .prepare('INSERT INTO submissions (type, page, name, email, data, ip_hash, country) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind('report-review', page, name, email, JSON.stringify(data), ipHash, request.cf?.country || null)
    .run();
  const sid = res.meta.last_row_id;

  if (file) {
    try {
      await ensureFilesTable(env);
      const buf = new Uint8Array(await file.arrayBuffer());
      for (let i = 0, c = 0; i < buf.length; i += CHUNK, c++) {
        await env.DB.prepare('INSERT INTO review_files (submission_id, name, mime, size, chunk, data) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(sid, data.file.name, data.file.type, file.size, c, buf.slice(i, i + CHUNK).buffer).run();
      }
    } catch (e) {
      console.error(e);
      await env.DB.prepare('DELETE FROM review_files WHERE submission_id = ?').bind(sid).run().catch(() => {});
      await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(sid).run();
      return json({ message: 'تعذّر حفظ الملف. حاول مجددًا أو أرسله إلى campaign@soun4sy.online.' }, 500);
    }
  }

  let commentId = 0;
  if (publish) {
    await ensureCommentsTable(env);
    const pc = await env.DB
      .prepare('INSERT INTO public_comments (submission_id, name, role, org, section, body) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(sid, name, data.role || null, data.org || null, data.section || null, data.comment)
      .run();
    commentId = pc.meta.last_row_id;
  }

  if (page === '/ci' && name === 'CI smoke test') {
    await env.DB.prepare('DELETE FROM review_files WHERE submission_id = ?').bind(sid).run().catch(() => {});
    await env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(sid).run();
    if (commentId) await env.DB.prepare('DELETE FROM public_comments WHERE id = ?').bind(commentId).run();
  }
  return json(publish ? { ok: true, published: true } : { ok: true });
}

// ---------------------------------------------------------------------------
// Team-only view of report reviews: /api/admin/reviews?token=…  and
// /api/admin/file/<submission id>?token=…  and /api/admin/registrations?token=…  and /api/admin/subscribers?token=… . Off unless the ADMIN_TOKEN secret is set.
// ---------------------------------------------------------------------------
function tokenOk(url, env) {
  const t = url.searchParams.get('token') || '';
  const want = env.ADMIN_TOKEN || '';
  if (!want || t.length !== want.length) return false;
  let d = 0; for (let i = 0; i < t.length; i++) d |= t.charCodeAt(i) ^ want.charCodeAt(i);
  return d === 0;
}
const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

async function admin(url, env) {
  if (!tokenOk(url, env)) return json({ message: 'Not found' }, 404);
  const tok = encodeURIComponent(url.searchParams.get('token'));
  const m = url.pathname.match(/^\/api\/admin\/file\/(\d+)$/);
  if (m) {
    const rows = await env.DB.prepare('SELECT name, mime, data FROM review_files WHERE submission_id = ? ORDER BY chunk').bind(+m[1]).all();
    if (!rows.results.length) return json({ message: 'Not found' }, 404);
    const parts = rows.results.map((r) => new Uint8Array(r.data));
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    const fname = rows.results[0].name;
    return new Response(out, { headers: {
      'content-type': rows.results[0].mime,
      'content-disposition': `attachment; filename="review-${m[1]}.${fname.split('.').pop()}"; filename*=UTF-8''${encodeURIComponent(fname)}`,
      'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  if (url.pathname === '/api/admin/reviews') {
    const rows = await env.DB.prepare("SELECT id, created_at, name, email, data, country FROM submissions WHERE type IN ('report-review','review') ORDER BY id DESC LIMIT 500").all();
    const tr = rows.results.map((r) => {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      const f = d.file ? `<a href="/api/admin/file/${r.id}?token=${tok}">${escH(d.file.name)}</a> <small>(${Math.round(d.file.size / 1024)} KB)</small>` : '—';
      return `<tr><td>${r.id}</td><td>${escH(r.created_at)}</td><td>${escH(r.name)}<br><small>${escH(r.email)}</small></td><td>${escH(d.org)}<br><small>${escH(d.role)}</small></td><td dir="ltr">${escH(d.phone)}<br>${escH(d.telegram)}</td><td>${escH(d.kind)} ${escH(d.section)}${d.publish ? '<br><b>منشور على الصفحة</b>' : ''}</td><td style="white-space:pre-wrap;max-width:32rem">${escH(d.comment || d.text)}</td><td>${f}</td></tr>`;
    }).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex"><title>مراجعات التقرير — صون</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:24px;color:#1C1D3F}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:start}th{background:#2E3191;color:#fff}small{color:#666}</style><h1>مراجعات التقرير الأول (${rows.results.length})</h1><table><tr><th>#</th><th>التاريخ</th><th>الاسم والبريد</th><th>الجهة والصفة</th><th>الجوال وتيليجرام</th><th>النوع والقسم</th><th>التعليق</th><th>الملف</th></tr>${tr}</table></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  const cm = url.pathname.match(/^\/api\/admin\/comments\/(\d+)\/(hide|show)$/);
  if (url.pathname === '/api/admin/comments' || cm) {
    // Public comments go live at once; the team can hide (or restore) any of them here.
    await ensureCommentsTable(env);
    if (cm) {
      await env.DB.prepare('UPDATE public_comments SET status = ? WHERE id = ?').bind(cm[2] === 'hide' ? 'hidden' : 'visible', +cm[1]).run();
      return Response.redirect(new URL(`/api/admin/comments?token=${tok}`, url).toString(), 303);
    }
    const rows = await env.DB.prepare('SELECT id, created_at, submission_id, name, role, org, section, body, status FROM public_comments ORDER BY id DESC LIMIT 1000').all();
    const tr = rows.results.map((r) => {
      const on = r.status === 'visible';
      const act = `<a href="/api/admin/comments/${r.id}/${on ? 'hide' : 'show'}?token=${tok}">${on ? 'إخفاء' : 'إظهار'}</a>`;
      return `<tr style="${on ? '' : 'opacity:.5'}"><td>${r.id}</td><td>${escH(r.created_at)}</td><td>${escH(r.name)}<br><small>${escH([r.role, r.org].filter(Boolean).join(' · '))}</small></td><td>${escH(r.section)}</td><td style="white-space:pre-wrap;max-width:36rem">${escH(r.body)}</td><td>${on ? 'ظاهر' : 'مخفي'}<br>${act}</td></tr>`;
    }).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex"><title>التعليقات العامة — صون</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:24px;color:#1C1D3F}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:start}th{background:#2E3191;color:#fff}small{color:#666}a{color:#D3145A;font-weight:700}</style><h1>التعليقات العامة على التقرير الأول (${rows.results.length})</h1><p>تظهر التعليقات على الصفحة فور إرسالها. «إخفاء» يزيلها من الصفحة دون حذفها، و«إظهار» يعيدها.</p><table><tr><th>#</th><th>التاريخ</th><th>الاسم والصفة</th><th>القسم</th><th>التعليق</th><th>الحالة</th></tr>${tr}</table></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  if (url.pathname === '/api/admin/subscribers') {
    // Mailing list: one row per address. &format=csv gives a file ready to import into a mailing service.
    const rows = await env.DB.prepare("SELECT id, created_at, page, name, email, data, country FROM submissions WHERE type = 'subscribe' ORDER BY id DESC LIMIT 20000").all();
    const list = rows.results.map((r) => { let d = {}; try { d = JSON.parse(r.data); } catch {} return { ...r, source: d.source || '' }; });
    const SRC = { form: 'نموذج الاشتراك', registration: 'التسجيل في اللقاءات' };
    const cols = [['email', 'البريد'], ['name', 'الاسم'], ['created_at', 'تاريخ الاشتراك'], ['page', 'الصفحة'], ['source', 'المصدر'], ['country', 'البلد']];
    const val = (r, k) => (k === 'source' ? SRC[r.source] || r.source : r[k]) ?? '';
    if (url.searchParams.get('format') === 'csv') {
      const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
      const csv = '\ufeff' + [cols.map((c) => q(c[1])).join(','), ...list.map((r) => cols.map((c) => q(val(r, c[0]))).join(','))].join('\r\n');
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="soun-subscribers.csv"', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    }
    const tr = list.map((r) => `<tr>${cols.map((c) => `<td${c[0] === 'email' ? ' dir="ltr"' : ''}>${escH(val(r, c[0]))}</td>`).join('')}</tr>`).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex"><title>القائمة البريدية — صون</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:24px;color:#1C1D3F}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:start}th{background:#2E3191;color:#fff}a{color:#2E3191}p{line-height:1.9}</style><h1>القائمة البريدية (${list.length})</h1><p><a href="?token=${tok}&format=csv">تنزيل CSV</a></p><table><tr>${cols.map((c) => `<th>${c[1]}</th>`).join('')}</tr>${tr}</table></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  if (url.pathname === '/api/admin/registrations') {
    // ?event=0002 filters by session; &format=csv downloads a spreadsheet-ready file.
    const ev = (url.searchParams.get('event') || '').replace(/[^0-9]/g, '');
    const rows = await env.DB.prepare("SELECT id, created_at, page, name, email, data FROM submissions WHERE type = 'registration' AND page = '/sessions.html' ORDER BY id DESC LIMIT 2000").all();
    const list = rows.results.map((r) => { let d = {}; try { d = JSON.parse(r.data); } catch {} return { ...r, d }; })
      .filter((r) => !ev || String(r.d.events || '').split(', ').some((x) => x.startsWith(ev)));
    const cols = [['id', 'رقم'], ['created_at', 'التاريخ'], ['name', 'الاسم'], ['email', 'البريد'], ['events', 'اللقاءات'], ['role', 'الصفة'], ['org', 'الجهة'], ['country', 'البلد'], ['phone', 'واتساب/تيليغرام'], ['notes', 'ما يريد طرحه']];
    const val = (r, k) => (k in r.d ? r.d[k] : r[k]) ?? '';
    if (url.searchParams.get('format') === 'csv') {
      const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
      const csv = '\ufeff' + [cols.map((c) => q(c[1])).join(','), ...list.map((r) => cols.map((c) => q(val(r, c[0]))).join(','))].join('\r\n');
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="soun-registrations${ev ? '-' + ev : ''}.csv"`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    }
    const counts = {};
    for (const r of rows.results) { let d = {}; try { d = JSON.parse(r.data); } catch {} for (const e of String(d.events || '').split(', ')) if (e) counts[e] = (counts[e] || 0) + 1; }
    const filt = Object.entries(counts).sort().map(([e, n]) => `<a href="?token=${tok}&event=${e.slice(0, 4)}">${escH(e)} (${n})</a>`).join(' · ');
    const tr = list.map((r) => `<tr>${cols.map((c) => `<td${c[0] === 'notes' ? ' style="white-space:pre-wrap;max-width:28rem"' : ''}>${escH(val(r, c[0]))}</td>`).join('')}</tr>`).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="robots" content="noindex"><title>التسجيل في اللقاءات — صون</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:24px;color:#1C1D3F}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:start}th{background:#2E3191;color:#fff}a{color:#2E3191}p{line-height:1.9}</style><h1>التسجيل في اللقاءات (${list.length})</h1><p><a href="?token=${tok}">الكل</a> · ${filt}</p><p><a href="?token=${tok}${ev ? '&event=' + ev : ''}&format=csv">تنزيل CSV</a></p><table><tr>${cols.map((c) => `<th>${c[1]}</th>`).join('')}</tr>${tr}</table></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  return json({ message: 'Not found' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/submit') {
      try { return await submit(request, env); }
      catch (e) { console.error(e); return json({ message: 'تعذّر الإرسال. حاول مجددًا بعد قليل.' }, 500); }
    }
    if (url.pathname === '/api/review') {
      try { return await review(request, env); }
      catch (e) { console.error(e); return json({ message: 'تعذّر الإرسال. حاول مجددًا بعد قليل.' }, 500); }
    }
    if (url.pathname === '/api/comments') {
      try { return await comments(request, env); }
      catch (e) { console.error(e); return json({ message: 'تعذّر تحميل التعليقات.' }, 500); }
    }
    if (url.pathname.startsWith('/api/admin/')) {
      try { return await admin(url, env); }
      catch (e) { console.error(e); return json({ message: 'Error' }, 500); }
    }
    if (url.pathname.startsWith('/api/')) return json({ message: 'Not found' }, 404);
    // html_handling is "none" (URLs keep their .html), so map the root to index.html ourselves.
    if (url.pathname === '/') return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    return env.ASSETS.fetch(request);
  },
};
