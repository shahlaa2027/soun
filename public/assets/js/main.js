/* صون — سكربت الموقع (بلا مكتبات خارجية)
   في ووردبريس يُعرَّف الكائن window.SOUN = {rest:"…/wp-json/soun/v1/", nonce:"…", event:{…}}
   وفي المعاينة الثابتة تعمل النماذج في وضع العرض فقط. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var CFG = window.SOUN || { rest: '/api/' };
  var toAr = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };


  /* ---------- رسم الأقواس الحاضنة (إن لم تكن موجودة) ---------- */
  var ARC_BIG = "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><defs><linearGradient id=\"soun-grad\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#D3145A\"/><stop offset=\".5\" stop-color=\"#92278E\"/><stop offset=\"1\" stop-color=\"#5A5EC8\"/></linearGradient><mask id=\"soun-mask-a\" maskUnits=\"userSpaceOnUse\" x=\"-20\" y=\"-20\" width=\"140\" height=\"140\"><path class=\"arc-draw\" pathLength=\"1\" fill=\"none\" stroke=\"#fff\" stroke-width=\"22\" d=\"M97.49 49.17 A47.50 47.50 0 1 1 50.83 2.51\"/></mask><mask id=\"soun-mask-b\" maskUnits=\"userSpaceOnUse\" x=\"-20\" y=\"-20\" width=\"140\" height=\"140\"><path class=\"arc-draw arc-draw--b\" pathLength=\"1\" fill=\"none\" stroke=\"#fff\" stroke-width=\"14\" d=\"M88.01 11.99 A53.75 53.75 0 0 1 63.91 101.92\"/></mask></defs><g class=\"swoosh swoosh--a\"><path class=\"arc arc--a\" mask=\"url(#soun-mask-a)\" d=\"M103.93 52.83 A54.00 54.00 0 1 1 47.17 -3.93 A49.01 49.01 0 1 0 103.93 52.83Z\"/></g><g class=\"swoosh swoosh--b\"><path class=\"arc arc--b\" mask=\"url(#soun-mask-b)\" d=\"M92.26 13.26 A56.00 56.00 0 0 1 68.23 102.95 A63.48 63.48 0 0 0 92.26 13.26Z\"/></g></svg>", ARC_SMALL = "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><defs><linearGradient id=\"soun-grad-s\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#D3145A\"/><stop offset=\".5\" stop-color=\"#92278E\"/><stop offset=\"1\" stop-color=\"#5A5EC8\"/></linearGradient></defs><path fill=\"url(#soun-grad-s)\" d=\"M95.94 52.41 A46.00 46.00 0 1 1 47.59 4.06 A42.14 42.14 0 1 0 95.94 52.41Z\"/><path fill=\"#fff\" opacity=\".85\" d=\"M86.23 18.51 A48.00 48.00 0 0 1 65.63 95.38 A53.67 53.67 0 0 0 86.23 18.51Z\"/></svg>";
  $$('.embrace').forEach(function (e) { if (!$('svg', e)) e.insertAdjacentHTML('beforeend', ARC_BIG); });
  /* الهلالان يتبعان المؤشر: ميل خفيف بحسب موضعه أفقيًا */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('.embrace, .emblem').forEach(function (e) {
      var zone = e.closest('section') || e, raf = 0;
      zone.addEventListener('pointermove', function (m) {
        if (m.pointerType === 'touch') return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          var r = e.getBoundingClientRect();
          var t = (m.clientX - (r.left + r.width / 2)) / (r.width);
          e.style.setProperty('--tilt', Math.max(-1, Math.min(1, t)).toFixed(3));
          e.classList.add('is-active');
        });
      });
      zone.addEventListener('pointerleave', function () { e.style.setProperty('--tilt', 0); e.classList.remove('is-active'); });
    });
  }
  $$('.page-hero__arc').forEach(function (e) { if (!$('svg', e)) e.insertAdjacentHTML('beforeend', ARC_SMALL); });

  /* ---------- القائمة والترويسة ---------- */
  var header = $('.site-header'), btn = $('.menu-btn'), nav = $('#site-nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus();
      }
    });
  }
  /* القائمة المنسدلة (اللقاءات): نقر أو لوحة مفاتيح، وتمرير المؤشر على الشاشات الواسعة */
  var wide = matchMedia('(min-width:1081px)');
  $$('[data-dd]').forEach(function (dd) {
    var b = $('.nav-dd__btn', dd), t = 0;
    var menu = $('.nav-dd__menu', dd);
    /* القائمة تفتح نحو الجهة التي تتسع لها، فلا تخرج عن حافة الشاشة */
    var fit = function () {
      dd.classList.remove('nav-dd--flip');
      if (!wide.matches || !menu) return;
      var r = menu.getBoundingClientRect();
      if (r.left < 8 || r.right > document.documentElement.clientWidth - 8) dd.classList.add('nav-dd--flip');
    };
    var set = function (open) { dd.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) fit(); };
    b.addEventListener('click', function () { set(!dd.classList.contains('is-open')); });
    dd.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && wide.matches) { clearTimeout(t); set(true); } });
    dd.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && wide.matches) t = setTimeout(function () { set(false); }, 180); });
    dd.addEventListener('focusout', function (e) { if (wide.matches && !dd.contains(e.relatedTarget)) set(false); });
    dd.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dd.classList.contains('is-open')) { e.stopPropagation(); set(false); b.focus(); } });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target) && wide.matches) set(false); });
    $$('a', dd).forEach(function (a) { a.addEventListener('click', function () { set(false); if (nav && nav.classList.contains('is-open') && a.hash && a.pathname === location.pathname) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } }); });
  });

  /* صفحة اللقاءات: زر «سجّل» يختار اللقاء في النموذج */
  var pick = function (id) {
    var box = $('form[data-form="registration"] input[data-id="' + id + '"]');
    if (box) box.checked = true;
  };
  $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { pick(a.dataset.pick); }); });
  var m0 = location.hash.match(/^#e-(\d+)$/); if (m0) pick(m0[1]);

  var bar = $('.read-progress span');
  var onScroll = function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, window.scrollY / h * 100) : 0) + '%';
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- تتبّع القسم الحالي (من نحن + فهرس التقرير) ---------- */
  function spy(links) {
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-active'); });
        var a = map[en.target.id]; if (!a) return;
        a.classList.add('is-active');
        var box = a.closest('ul,ol');
        if (box && box.scrollWidth > box.clientWidth) box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }
  spy($$('.subnav a[href^="#"]'));

  /* ---------- النسخ إلى الحافظة ---------- */
  function copy(text, el) {
    var done = function () { var o = el.textContent; el.textContent = 'تم النسخ'; setTimeout(function () { el.textContent = o; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    else fallback();
    function fallback() {
      var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {} t.remove();
    }
  }
  $$('[data-copy-target]').forEach(function (b) {
    b.addEventListener('click', function () { copy($('#' + b.dataset.copyTarget).textContent.trim(), b); });
  });

  /* ---------- المشاركة ---------- */
  $$('[data-share-text]').forEach(function (box) {
    var url = location.href.split('#')[0], text = box.dataset.shareText;
    var u = encodeURIComponent(url), t = encodeURIComponent(text);
    var links = {
      whatsapp: 'https://wa.me/?text=' + t + '%20' + u,
      telegram: 'https://t.me/share/url?url=' + u + '&text=' + t,
      x: 'https://x.com/intent/post?url=' + u + '&text=' + t,
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
      linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u
    };
    $$('[data-net]', box).forEach(function (a) { a.href = links[a.dataset.net]; });
    var c = $('[data-copy]', box); if (c) c.addEventListener('click', function () { copy(url, c); });

    /* مشاركة الصورة مع الرابط من الهاتف (Web Share API) */
    var nb = $('[data-native]', box), img = box.dataset.shareImage;
    if (!nb || !navigator.share) return;
    var file = null;
    if (img && window.File && navigator.canShare) {
      fetch(img).then(function (r) { return r.blob(); }).then(function (b) {
        var f = new File([b], img.split('/').pop(), { type: b.type || 'image/jpeg' });
        if (navigator.canShare({ files: [f] })) file = f;
      }).catch(function () {});
    }
    nb.hidden = false;
    nb.addEventListener('click', function () {
      var data = { title: document.title, text: text + '\n' + url, url: url };
      if (file) data.files = [file];
      navigator.share(data).catch(function (e) {
        if (file && e && e.name !== 'AbortError') navigator.share({ title: data.title, text: text, url: url }).catch(function () {});
      });
    });
  });

  /* ---------- اللقاء: الموعد، العدّ التنازلي، التقويم ---------- */
  var ev = CFG.event || {};
  var cd = $('#countdown');
  /* بيانات اللقاء من الصفحة نفسها حين لا يعرّفها window.SOUN */
  var evEl = $('[data-event-start]');
  if (!ev.start && evEl) {
    ev.start = evEl.dataset.eventStart;
    ev.minutes = +evEl.dataset.eventMinutes || undefined;
    ev.title = ev.title || evEl.dataset.eventTitle;
    ev.location = ev.location || evEl.dataset.eventLocation;
  }
  if (cd) {
    var start = ev.start || cd.dataset.start;
    var t0 = start ? new Date(start).getTime() : NaN;
    if (isNaN(t0) || t0 < Date.now()) cd.classList.add('is-empty');
    else {
      var tick = function () {
        var s = Math.max(0, t0 - Date.now()) / 1000;
        $('[data-u=d]', cd).textContent = toAr(Math.floor(s / 86400));
        $('[data-u=h]', cd).textContent = toAr(Math.floor(s % 86400 / 3600));
        $('[data-u=m]', cd).textContent = toAr(Math.floor(s % 3600 / 60));
      };
      tick(); setInterval(tick, 30000);
    }
  }
  function stamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
  var evStart = ev.start ? new Date(ev.start) : null;
  var evEnd = evStart ? new Date(evStart.getTime() + (ev.minutes || 90) * 60000) : null;
  var evTitle = ev.title || 'اللقاء التعريفي الافتتاحي — صون';
  var evDesc = (ev.details || 'اللقاء التعريفي الافتتاحي لحملة صون.') + ' ' + location.href.split('#')[0];
  $$('[data-ics]').forEach(function (b) {
    if (!evStart) { b.hidden = true; return; }
    b.addEventListener('click', function () {
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soun//AR', 'BEGIN:VEVENT',
        'UID:soun-kickoff@' + location.hostname, 'DTSTAMP:' + stamp(new Date()),
        'DTSTART:' + stamp(evStart), 'DTEND:' + stamp(evEnd),
        'SUMMARY:' + evTitle, 'DESCRIPTION:' + evDesc, 'LOCATION:' + (ev.location || 'عبر الإنترنت'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      a.download = 'soun-kickoff.ics'; document.body.appendChild(a); a.click(); a.remove();
    });
  });
  $$('[data-gcal]').forEach(function (a) {
    if (ev.gcal) { a.href = ev.gcal; return; }
    if (!evStart) { a.hidden = true; return; }
    a.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(evTitle) +
      '&dates=' + stamp(evStart) + '/' + stamp(evEnd) + '&details=' + encodeURIComponent(evDesc);
    a.target = '_blank'; a.rel = 'noopener';
  });

  /* ---------- النماذج ---------- */
  $$('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.form-msg', form), ok = true, first = null;
      msg.className = 'form-msg'; msg.textContent = '';
      $$('[required]', form).forEach(function (f) {
        var bad = f.type === 'checkbox' ? !f.checked
          : f.type === 'radio' ? !form.querySelector('[name="' + f.name + '"]:checked')
          : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) { ok = false; first = first || f; }
      });
      $$('[data-required-group]', form).forEach(function (g) {
        var bad = !g.querySelector('input:checked');
        g.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) { ok = false; first = first || g.querySelector('input'); }
      });
      $$('input[type=email]:not([required])', form).forEach(function (f) {
        if (f.value && !/^\S+@\S+\.\S+$/.test(f.value)) { ok = false; first = first || f; f.setAttribute('aria-invalid', 'true'); }
      });
      if (!ok) {
        msg.classList.add('is-err');
        msg.textContent = form.querySelector('[data-required-group][aria-invalid=true]') ? 'اختر لقاءً واحدًا على الأقل، وأكمل الحقول المطلوبة.'
          : form.dataset.form === 'subscribe' ? 'اكتب بريدك الإلكتروني بصيغة صحيحة، ووافق على تلقي رسائل صون.'
          : 'أكمل الحقول المطلوبة وتأكد من صيغة البريد الإلكتروني.';
        if (first) first.focus();
        return;
      }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = data[k] ? [].concat(data[k], v) : v; });
      data.type = form.dataset.form; data.page = location.pathname;
      var sentText = {
        registration: 'وصل تسجيلك. سنرسل إليك موعد كل لقاء اخترته ورابط الدخول على بريدك الإلكتروني.',
        review: 'وصلت ملاحظتك. شكرًا لك، سيراجعها فريق صون.',
        contact: 'وصلت رسالتك. سيرد عليك فريق صون قريبًا.',
        subscribe: 'تم اشتراكك في القائمة البريدية لصون. شكرًا لك، ستصلك أخبارنا على بريدك.'
      }[data.type];
      var sbtn = $('button[type=submit]', form); sbtn.disabled = true;
      if (!CFG.rest) { /* لا خادم للنماذج بعد: لا نوهم المستخدم بأن رسالته أُرسلت */
        sbtn.disabled = false; msg.classList.add('is-err');
        msg.innerHTML = 'النموذج غير مفعّل حاليًا. راسلنا مباشرة على <a href="mailto:campaign@soun4sy.online">campaign@soun4sy.online</a>.';
        return;
      }
      fetch(CFG.rest + 'submit', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': CFG.nonce || '' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); })
        .then(function (j) { form.classList.add('is-sent'); msg.classList.add('is-ok'); msg.textContent = (j && j.message) || sentText; })
        .catch(function (err) {
          sbtn.disabled = false; msg.classList.add('is-err');
          msg.textContent = (err && err.message) || 'تعذّر الإرسال. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.';
        });
    });
  });

  /* ---------- التقرير ---------- */
  var report = $('.report-body');
  if (report) {
    var heads = $$('h2:not([data-no-toc])', report).filter(function (x) { return !x.closest('dialog,.review-box'); });
    var tocList = $('.toc ol');
    var dlg = $('#note-dialog');
    var words = report.textContent.trim().split(/\s+/).length;
    var rt = $('[data-readtime]'); if (rt) rt.textContent = toAr(Math.max(1, Math.round(words / 180))) + ' دقيقة';
    heads.forEach(function (h, i) {
      if (!h.id) h.id = 's-' + (i + 1);
      var title = h.textContent.trim();
      if (tocList) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + h.id; a.textContent = title; li.appendChild(a); tocList.appendChild(li);
      }
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'note-btn';
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>أضف ملاحظة';
      b.setAttribute('aria-label', 'أضف ملاحظة على قسم: ' + title);
      b.addEventListener('click', function () {
        if (!dlg) return;
        $('#nd-title', dlg).textContent = title;
        var f = $('form', dlg); f.reset(); f.classList.remove('is-sent');
        $('.form-msg', f).textContent = ''; $('button[type=submit]', f).disabled = false;
        $('[name=section]', f).value = title;
        if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
        var ta = $('textarea', f); if (ta) ta.focus();
      });
      h.appendChild(b);
    });
    if (dlg) dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    spy($$('.toc a'));

    /* البحث داخل التقرير */
    var input = $('#rs'), countEl = $('.search__count'), next = $('.search__next'), hits = [], cur = -1;
    var clear = function () {
      $$('mark.hit', report).forEach(function (m) { var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
      hits = []; cur = -1;
    };
    var go = function (i) {
      if (!hits.length) return;
      if (hits[cur]) hits[cur].classList.remove('is-cur');
      cur = (i + hits.length) % hits.length; hits[cur].classList.add('is-cur');
      hits[cur].scrollIntoView({ block: 'center', behavior: 'smooth' });
      countEl.textContent = toAr(cur + 1) + '/' + toAr(hits.length);
    };
    var timer;
    if (input) input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        clear(); var q = input.value.trim(); countEl.textContent = ''; next.hidden = true;
        if (q.length < 2) return;
        var walker = document.createTreeWalker(report, NodeFilter.SHOW_TEXT, {
          acceptNode: function (n) { return n.parentNode.closest('form,button,.note-btn,dialog') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
        });
        var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(function (n) {
          var idx, txt = n.nodeValue;
          while ((idx = txt.indexOf(q)) > -1) {
            var after = n.splitText(idx); var rest = after.splitText(q.length);
            var m = document.createElement('mark'); m.className = 'hit'; m.textContent = after.nodeValue;
            after.parentNode.replaceChild(m, after); hits.push(m); n = rest; txt = n.nodeValue;
          }
        });
        if (hits.length) { next.hidden = false; go(0); } else countEl.textContent = 'لا نتائج';
      }, 250);
    });
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(cur + 1); } });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
  }

  /* ---------- تصفية المقالات ---------- */
  var list = $('#post-list');
  if (list) {
    var posts = $$('.post[data-cat]'), cat = 'all', q = '';
    var empty = $('.empty');
    var apply = function () {
      var shown = 0;
      posts.forEach(function (p) {
        var ok = (cat === 'all' || p.dataset.cat.split(' ').indexOf(cat) > -1) && (!q || p.textContent.indexOf(q) > -1);
        p.hidden = !ok; if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      var cnt = $('[data-count]');
      if (cnt) cnt.textContent = shown === 1 ? 'خبر واحد' : shown === 2 ? 'خبران' : (shown >= 3 && shown <= 10 ? shown + ' أخبار' : shown + ' خبرًا');
    };
    $$('.chips--filter button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.chips--filter button').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true'); cat = b.dataset.filter; apply();
      });
    });
    var as = $('#as'); if (as) as.addEventListener('input', function () { q = as.value.trim(); apply(); });
  }

  /* ---------- البحث في الأسئلة ---------- */
  var fs = $('#fs');
  if (fs) fs.addEventListener('input', function () {
    var q = fs.value.trim(), any = false;
    $$('.faq-group').forEach(function (g) {
      var n = 0;
      $$('details', g).forEach(function (d) {
        var ok = !q || d.textContent.indexOf(q) > -1; d.hidden = !ok; if (ok) n++;
        if (q && ok) d.open = true;
      });
      g.hidden = n === 0; if (n) any = true;
    });
    var e = $('.faq-groups .empty'); if (e) { e.hidden = any; e.classList.toggle('is-show', !any); }
  });
})();
