/* صون — الخط الزمني القصصي (صفحة واحدة) */
(function(){
'use strict';
const CFG=window.SOUN_TL||{}; const DATA=CFG.data, PHOTOS=CFG.photos||{}, IMG=CFG.img||'assets/img/';
const root=document.getElementById('timeline'); if(!DATA||!root) return;
const $=(s,c=root)=>c.querySelector(s), $$=(s,c=root)=>[...c.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const SC={'ساري':'--s-active','معدل':'--s-amended','ملغي':'--s-repealed','موقوف':'--s-suspended','غير محدد':'--s-unknown'};
const VIS_BY_TYPE={'قانون':'amend','مرسوم تشريعي':'code','مرسوم':'court','قرار':'arrete','نظام':'arrete','تعليمات':'amend','اتفاقية':'treaty','بيان':'protest','أخرى':'constitution'};
DATA.threads=DATA.threads||[];
DATA.events.forEach(e=>{e.focus=e.focus||'general'; e.vis=e.vis||VIS_BY_TYPE[e.type]||'code'; e.sources=e.sources||[]; e.visuals=e.visuals||[];});
const EV=DATA.events.slice().sort((a,b)=>a.sort-b.sort);
const byId=Object.fromEntries(EV.map(e=>[e.id,e]));
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5l2.9 3.1 4.2-.4-.4 4.2 3.1 2.9-3.1 2.9.4 4.2-4.2-.4L12 22.5 9.1 19.4l-4.2.4.4-4.2L2.2 12l3.1-2.9-.4-4.2 4.2.4z"/></svg>';
let lens=true;

/* المراجع: ترقيم موحّد */
const REFS=[], refIdx={};
EV.forEach(e=>e.sources.forEach(s=>{ if(!(s.u in refIdx)){ refIdx[s.u]=REFS.length+1; REFS.push({...s,n:REFS.length+1,used:[]}); } const r=REFS[refIdx[s.u]-1]; r.used.includes(e.id)||r.used.push(e.id); }));

/* الرسوم */
let uid=0;
function pattern(id,op){ // نجمة ثمانية متكررة
  return `<defs><pattern id="${id}" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M14 3l3 4.5 5.3-.8-.8 5.3L26 14l-4.5 3 .8 5.3-5.3-.8L14 26l-3-4.5-5.3.8.8-5.3L2 14l4.5-3-.8-5.3 5.3.8z" fill="none" stroke="#fff" stroke-width=".9" opacity="${op}"/></pattern>
  <linearGradient id="g${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2E3191"/><stop offset=".65" stop-color="#3A2E96"/><stop offset="1" stop-color="#92278E"/></linearGradient></defs>`;
}
const W='#fff', P='#D3145A', L='rgba(255,255,255,.55)';
const MOTIF={
  manuscript:`<g transform="translate(200 165)"><path d="M-110 20 Q-55 -5 0 20 Q55 -5 110 20 V120 Q55 95 0 120 Q-55 95 -110 120Z" fill="#fff" opacity=".95"/><path d="M0 20V120" stroke="${P}" stroke-width="3"/>${[40,58,76,94].map(y=>`<path d="M-92 ${y} Q-50 ${y-14} -14 ${y}" stroke="#B9BADA" stroke-width="3" fill="none"/><path d="M14 ${y} Q50 ${y-14} 92 ${y}" stroke="#B9BADA" stroke-width="3" fill="none"/>`).join('')}<g transform="translate(0 -40)"><path d="M0-32l9 9.5 13-1.2-1.2 13L30 0l-9.2 9.5 1.2 13-13-1.2L0 30-9.5 21.3l-13 1.2 1.2-13L-30 0l9.3-9.3-1.2-13 13 1.2z" fill="${P}"/><circle r="10" fill="#fff"/></g></g>`,
  decree:`<g transform="translate(200 175)"><rect x="-100" y="-70" width="200" height="150" rx="6" fill="#F6EFE2"/><rect x="-112" y="-82" width="224" height="20" rx="10" fill="#E7DCC6"/><rect x="-112" y="68" width="224" height="20" rx="10" fill="#E7DCC6"/>${[-40,-22,-4,14].map(y=>`<path d="M-70 ${y}H70" stroke="#B7A98E" stroke-width="4" stroke-linecap="round"/>`).join('')}<circle cx="45" cy="45" r="24" fill="${P}"/><circle cx="45" cy="45" r="16" fill="none" stroke="#fff" stroke-width="2"/><path d="M45 33l3 6.5 7 .7-5.3 4.8 1.6 7-6.3-3.6-6.3 3.6 1.6-7-5.3-4.8 7-.7z" fill="#fff"/></g>`,
  arrete:`<g transform="translate(200 170)"><rect x="-85" y="-95" width="170" height="210" rx="8" fill="#fff"/><rect x="-85" y="-95" width="170" height="34" rx="8" fill="#E6E6F2"/>${[-40,-24,-8,8,24].map((y,i)=>`<path d="M-62 ${y}H${i%2?40:62}" stroke="#C8C9E0" stroke-width="5" stroke-linecap="round"/>`).join('')}<g transform="translate(40 70) rotate(-14)"><circle r="30" fill="none" stroke="${P}" stroke-width="4"/><circle r="22" fill="none" stroke="${P}" stroke-width="2" stroke-dasharray="4 3"/></g></g>`,
  dome:`<g transform="translate(200 250)"><path d="M-150 0H150" stroke="#fff" stroke-width="3"/><path d="M-70 0V-40Q-70 -120 0 -132Q70 -120 70 -40V0Z" fill="#fff"/><path d="M0-132V-160" stroke="#fff" stroke-width="4"/><path d="M-6-166a10 10 0 1 0 12 0a7 7 0 1 1-12 0z" fill="${P}"/><rect x="-118" y="-150" width="18" height="150" fill="#fff"/><path d="M-121-150h24l-12-26z" fill="#fff"/><rect x="100" y="-120" width="18" height="120" fill="#fff"/><path d="M97-120h24l-12-26z" fill="#fff"/><path d="M-40 0v-46a12 12 0 0 1 24 0V0M16 0v-46a12 12 0 0 1 24 0V0" fill="#3A2E96"/></g>`,
  code:`<g transform="translate(200 175)"><rect x="-80" y="-100" width="150" height="200" rx="8" fill="#fff"/><rect x="-80" y="-100" width="18" height="200" rx="4" fill="${P}"/><rect x="-40" y="-62" width="90" height="42" rx="4" fill="#E6E6F2"/>${[0,16,32,48].map(y=>`<path d="M-40 ${y}H50" stroke="#C8C9E0" stroke-width="4" stroke-linecap="round"/>`).join('')}<path d="M70-80h18v180H70" fill="#D5D6E9"/></g>`,
  constitution:`<g transform="translate(200 250)"><path d="M-120 0H120M-130 14H130" stroke="#fff" stroke-width="6"/><path d="M-110-130H110L0-180Z" fill="#fff"/><rect x="-110" y="-130" width="220" height="12" fill="#fff"/>${[-85,-42,1,44,87].map(x=>`<rect x="${x-9}" y="-110" width="18" height="104" rx="3" fill="#fff" opacity=".92"/>`).join('')}<circle cy="-150" r="10" fill="${P}"/></g>`,
  court:`<g transform="translate(200 215)"><path d="M0-120V60M-60 60H60" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-95-95H95" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M-95-95L-125-10H-65Z M95-95L65-10H125Z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M-130-10a35 18 0 0 0 70 0Z M60-10a35 18 0 0 0 70 0Z" fill="${P}"/><circle cy="-125" r="12" fill="#fff"/></g>`,
  amend:`<g transform="translate(200 175)"><rect x="-90" y="-95" width="160" height="200" rx="8" fill="#fff"/>${[-60,-40,-20,0,20,40].map((y,i)=>`<path d="M-66 ${y}H${i==2?40:46}" stroke="${i==2||i==3?'#F7B6CE':'#C8C9E0'}" stroke-width="${i==2||i==3?10:5}" stroke-linecap="round"/>`).join('')}<g transform="translate(70 40) rotate(40)"><rect x="-8" y="-80" width="16" height="100" rx="3" fill="${P}"/><path d="M-8 20L0 40 8 20Z" fill="#fff"/></g></g>`,
  treaty:`<g transform="translate(200 180)"><circle r="92" fill="none" stroke="#fff" stroke-width="5"/><ellipse rx="40" ry="92" fill="none" stroke="#fff" stroke-width="3"/><path d="M-92 0H92M-80-45H80M-80 45H80" stroke="#fff" stroke-width="3"/><rect x="-30" y="40" width="110" height="74" rx="6" fill="#fff"/><path d="M-12 62H60M-12 78H50M-12 94H36" stroke="#C8C9E0" stroke-width="4" stroke-linecap="round"/><circle cx="62" cy="96" r="10" fill="${P}"/></g>`,
  protest:`<g transform="translate(200 185)">${[-60,-20,20].map((x,i)=>`<g transform="translate(${x} ${i*-14}) rotate(${-8+i*8})"><rect x="-45" y="-70" width="90" height="120" rx="6" fill="#fff" opacity="${.75+i*.12}"/><path d="M-30-40H30M-30-24H22M-30-8H30" stroke="#C8C9E0" stroke-width="4" stroke-linecap="round"/></g>`).join('')}<g transform="translate(90 40)"><path d="M-30-12L20-40V40L-30 12Z" fill="${P}"/><rect x="-46" y="-14" width="18" height="28" rx="4" fill="#fff"/><path d="M34-22q12 22 0 44" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g></g>`,
  communities:`<g transform="translate(200 250)"><path d="M-150 0H150" stroke="#fff" stroke-width="3"/>${[[-110,70],[-40,100],[35,80],[105,60]].map(([x,h],i)=>`<g transform="translate(${x} 0)"><rect x="-28" y="${-h}" width="56" height="${h}" fill="#fff" opacity="${.7+i*.08}"/><path d="M-34 ${-h}L0 ${-h-34}L34 ${-h}Z" fill="#fff" opacity="${.7+i*.08}"/><rect x="-9" y="-30" width="18" height="30" rx="9" fill="#3A2E96"/></g>`).join('')}</g>`,
  map:`<g transform="translate(200 175)"><path d="M-120 40L-100-40-40-70 20-95 110-80 120-20 70 10 40 80-30 100-90 80Z" fill="#fff" opacity=".9"/><path d="M-60-20Q0 0 60-40" stroke="#C8C9E0" stroke-width="4" fill="none" stroke-dasharray="8 7"/><g transform="translate(70 -50)"><path d="M0 26C-16 6-20-4-20-10a20 20 0 0 1 40 0c0 6-4 16-20 36z" fill="${P}"/><circle cy="-10" r="7" fill="#fff"/></g></g>`,
  parliament:`<g transform="translate(200 240)">${[110,85,60].map((r,ri)=>Array.from({length:9-ri*2},(_,i)=>{const t=Math.PI*(i/(8-ri*2));return `<circle cx="${(-Math.cos(t)*r).toFixed(1)}" cy="${(-Math.sin(t)*r).toFixed(1)}" r="9" fill="${(i+ri)%4==0?P:'#fff'}"/>`}).join('')).join('')}<rect x="-30" y="10" width="60" height="22" rx="4" fill="#fff"/></g>`
};
function art(kind,muslim){
  const id='p'+(++uid);
  return `<svg class="art" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${pattern(id,muslim?.5:.22)}<rect width="400" height="320" fill="url(#g${id})"/><rect width="400" height="320" fill="url(#${id})"/>${muslim?`<circle cx="200" cy="175" r="150" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="22"/>`:''}${MOTIF[kind]||MOTIF.code}</svg>`;
}
function yearOf(e){const m=String(e.date).match(/\d{4}/);return m?m[0]:'';}

/* صور حقيقية من ويكيميديا كومنز (ملكية عامة أو تراخيص حرة) مع نسبتها؛ الرسم الأصلي يبقى بديلًا إن تعذّر التحميل */
const COMMONS=CFG.commons||{}, EPH=CFG.eventPhoto||{};
const cUrl=(f,w)=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(f)+'?width='+w;
const cPage=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(f.replace(/ /g,'_'));
const photoOf=e=>COMMONS[EPH[e.id]];
function visual(e){
  const muslim=e.focus==='muslim', p=photoOf(e);
  const artKey=e.vis.startsWith('photo:')?'amend':e.vis;
  const img=p?`<img src="${cUrl(p.file,720)}" alt="${esc(p.alt||p.cap)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="var f=this.closest('figure');if(f){f.classList.remove('has-photo');var c=f.querySelector('.tl-credit');if(c)c.remove();}this.remove()">`:'';
  const cap=p?`<figcaption class="tl-credit"><a href="${cPage(p.file)}" target="_blank" rel="noopener">${esc(p.cap)}<span> · ${esc(p.by)} · ${esc(p.lic)}</span></a></figcaption>`:'';
  return `<figure class="tl-visual${muslim?' is-muslim':''}${p?' has-photo':''}"><div class="tl-vc">${art(artKey,muslim)}${img}<span class="tl-yr">${yearOf(e)}</span></div>${cap}</figure>`;
}
const fmtDate=d=>{const m=String(d).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/); if(!m) return ar(d); const mo=['','كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'][+m[2]]; return (m[3]?ar(+m[3])+' ':'')+mo+' '+ar(m[1]);};
const pills=e=>`<span class="tl-pill">${esc(e.type)}</span><span class="tl-pill tl-pill--status" style="--sc:var(${SC[e.status]||'--s-unknown'})">${esc(e.status)}</span>${e.focus==='muslim'?`<span class="tl-pill tl-pill--muslim">${STAR}يخص أحكام المسلمين</span>`:''}`;
const cites=e=>e.sources.map(s=>`<a class="tl-cite" href="#ref-${refIdx[s.u]}" title="${esc(s.t)}">[${ar(refIdx[s.u])}]</a>`).join('');

/* ---------- المحتوى ---------- */
const ERA_SUM={
  ottoman:'قبل أي قانون مكتوب، كان القاضي الشرعي يحكم في شؤون الأسرة من كتب الفقه الحنفي. ثم جاء أول تقنين عام 1917.',
  mandate:'حاولت سلطة الانتداب ربط قانون الأسرة بالطائفة، فاحتج علماء دمشق، واستُثني المسلمون من نظام الطوائف.',
  independence:'بعد الاستقلال كتبت سوريا قانونها الخاص: قانون الأحوال الشخصية لعام 1953، الذي ما زال نافذًا اليوم.',
  assad1:'دستور يجعل الفقه الإسلامي مصدرًا رئيسيًا للتشريع، وأول تعديل واسع للقانون عام 1975.',
  assad2:'تعديلات على الحضانة وسن الزواج، وقوانين خاصة للطوائف المسيحية، ومشروع قانون أُسقط بضغط مدني.',
  transition:'تغيّرت السلطة وبقي القانون. إعلان دستوري جديد، وتعاميم تثير الجدل، وبرلمان انتقالي لم يعدّل القانون بعد.'
};
function eventHTML(e,i){
  const compact=lens&&e.focus==='communities';
  const det=`<details class="tl-more"><summary>للباحث: التفاصيل والمصادر (${ar(e.sources.length)})</summary><div class="tl-more__body">
    ${e.type_detail?`<h4>الصفة القانونية</h4><p>${esc(e.type_detail)}</p>`:''}
    ${e.issuer?`<h4>الجهة المُصدِرة</h4><p>${esc(e.issuer)}</p>`:''}
    ${e.research?`<h4>تفاصيل</h4><p>${esc(e.research)}</p>`:''}
    ${(e.visuals||[]).length?`<h4>مواد بصرية أرشيفية</h4><ul>${e.visuals.map(v=>`<li><a href="${esc(v.u)}" target="_blank" rel="noopener">${esc(v.d)}</a></li>`).join('')}</ul>`:''}
  </div></details>`;
  const text=`<div class="tl-ev__text">
      <div class="tl-kicker"><span class="tl-date">${fmtDate(e.date)}</span>${pills(e)}</div>
      <h3>${esc(e.title)}</h3>
      <p class="tl-ev__lead">${esc(e.simple)}</p>
      ${e.status_note?`<p class="tl-snote"><b>الحالة اليوم:</b> ${esc(e.status_note)}</p>`:''}
      ${e.verify?`<p class="tl-verify">تحتاج تحقق: ${esc(e.verify)}</p>`:''}
      <div class="tl-ev__foot">${cites(e)}</div>
      ${det}
    </div>`;
  return `<article class="tl-ev${compact?' tl-ev--compact':''}${e.focus==='muslim'?' is-muslim':''}${i%2?' tl-ev--alt':''}" id="${e.id}" data-id="${e.id}" style="--sc:var(${SC[e.status]||'--s-unknown'})">
    ${compact?'':visual(e)}${text}</article>`;
}
function threadHTML(t){
  const max=18;
  return `<section class="tl-thread" id="thread-${t.id}" data-id="${t.after}">
    <div class="tl-thread__chart"><h4>السن التي تنتهي عندها حضانة الأم (بالسنوات)</h4>${t.rows.map(r=>`<div class="tl-bar-row"><span class="y">${ar(r.y)}</span><div>
      <div class="tl-bar tl-bar--boy"><i data-w="${r.boy/max*100}%"></i><b>الصبي ${ar(r.boy)}</b></div>
      <div class="tl-bar tl-bar--girl"><i data-w="${r.girl/max*100}%"></i><b>البنت ${ar(r.girl)}</b></div>
      <span class="tl-bar-note">${esc(r.note)} <a href="#${r.src}">الحدث</a></span></div></div>`).join('')}
      <div class="tl-legend"><span><i style="background:var(--blue)"></i>الصبي</span><span><i style="background:var(--pink)"></i>البنت</span></div></div>
    <div><div class="tl-kicker"><span class="tl-pill tl-pill--muslim">${STAR}خيط قصصي</span><span class="tl-pill">الحضانة</span></div>
      <h3>${esc(t.title)}</h3><p class="tl-ev__lead">${esc(t.intro)}</p>
      <p class="tl-snote" style="--sc:var(--pink)">منذ تعديل 2019 تنتهي الحضانة عند ١٥ سنة للجنسين، ثم يختار الولد مع من يقيم. ويبقى الفرق قائمًا بين الحضانة (الرعاية اليومية) والولاية على النفس (القرارات الكبرى) التي تبقى للأب ثم العصبة.</p></div>
  </section>`;
}
function renderBody(){
  let i=0;
  const eras=DATA.eras.map((er,k)=>{
    const items=EV.filter(e=>e.era===er.id);
    const nm=items.filter(e=>e.focus==='muslim').length;
    return `<section class="tl-era" id="era-${er.id}" data-era="${er.id}">
      <header class="tl-era__head"><div class="tl-wrap">
        <p class="tl-era__no">المرحلة ${ar(k+1)} من ${ar(DATA.eras.length)}</p>
        <h2>${esc(er.label)}</h2><p class="tl-era__span">${ar(er.from)} — ${ar(er.to)}</p>
        <p class="tl-era__sum">${esc(ERA_SUM[er.id]||'')}</p>
        <p class="tl-era__count"><span>${ar(items.length)} حدثًا</span>${nm?`<span>${STAR}${ar(nm)} تخص أحكام المسلمين</span>`:''}</p>
      </div></header>
      <div class="tl-wrap tl-era__items">${items.map(e=>{ let h=eventHTML(e,i++); DATA.threads.forEach(t=>{ if(t.after===e.id) h+=threadHTML(t); }); return h; }).join('')}</div>
    </section>`;
  }).join('');
  const today=`<section class="tl-section tl-today" id="tl-today"><div class="tl-wrap">
    <h2 class="tl-h2">${esc(DATA.today.headline)}</h2>
    <ul class="tl-today__list">${DATA.today.points.map((p,k)=>`<li class="${k===0?'is-muslim':''}">${esc(p)}</li>`).join('')}</ul></div></section>`;
  $('#tl-start').innerHTML=eras+today;
  observeBody();
}

/* ---------- الشريط الزمني (لوحة داكنة) ---------- */
const rail=$('#tl-rail'), track=$('#tl-track'), tin=$('#tl-trackin'), mini=$('#tl-mini'), minin=$('#tl-minin'), win=$('#tl-win');
const FLAGS={
  ottoman:{t:'علم الدولة العثمانية',s:'<rect width="30" height="20" fill="#E30A17"/><circle cx="12" cy="10" r="5" fill="#fff"/><circle cx="13.3" cy="10" r="4" fill="#E30A17"/><path d="M18.2 10l2.9-1-1.8 2.5V8.5l1.8 2.5z" fill="#fff"/>'},
  mandate:{t:'علم دولة سوريا تحت الانتداب الفرنسي (1925–1930)',s:'<rect width="30" height="20" fill="#007A3D"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect width="12" height="6.7" fill="#fff"/><rect width="4" height="6.7" fill="#002395"/><rect x="8" width="4" height="6.7" fill="#ED2939"/>'},
  independence:{t:'علم الاستقلال (1932–1958، 1961–1963)',s:'<rect width="30" height="20" fill="#007A3D"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#000"/>'+[9,15,21].map(x=>`<path transform="translate(${x} 10) scale(.22)" d="M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5-4.8-4.6 6.6-.9z" fill="#CE1126"/>`).join('')},
  assad1:{t:'علم الجمهورية العربية السورية (1980–2024)؛ سبقه علم اتحاد الجمهوريات العربية (1972–1980)',s:'<rect width="30" height="20" fill="#CE1126"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#000"/>'+[11,19].map(x=>`<path transform="translate(${x} 10) scale(.22)" d="M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5-4.8-4.6 6.6-.9z" fill="#007A3D"/>`).join('')},
  transition:{t:'علم الجمهورية العربية السورية منذ 2024 (علم الاستقلال)',s:''}
};
FLAGS.assad2={t:'علم الجمهورية العربية السورية (1980–2024)',s:FLAGS.assad1.s};
FLAGS.transition.s=FLAGS.independence.s;
const flag=(id,cls)=>FLAGS[id]?`<svg class="${cls||'tl-flag'}" viewBox="0 0 30 20" role="img" aria-label="${esc(FLAGS[id].t)}"><title>${esc(FLAGS[id].t)}</title>${FLAGS[id].s}<rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.25)" stroke-width=".6"/></svg>`:'';
const ERA_Y={ottoman:[1800,1918.5],mandate:[1918.5,1946],independence:[1946,1970],assad1:[1970,2000],assad2:[2000,2024.93],transition:[2024.93,2027.35]};
const T0=2024.93, END=2028.4; /* المرحلة السادسة تُعرض عريضة ولو قصرت مدتها */
const shortT=t=>{ let s=String(t).split(/ — |: |«/)[0].trim(); return s.length>34?s.slice(0,33)+'…':s; };
let zoom=1, mobile=false;
const PAD=40;
const LAYOUT=()=>mobile?{up:[86,58],axis:120,down:[150,180],h:214}:{up:[118,88,58],axis:152,down:[184,214,244],h:278};
function xOf(y,z){ z=z||zoom; const pre=150*z, ppy=(mobile?10:14)*z, post=(mobile?95:160)*z;
  if(y<1917) return PAD+(y-1800)/117*pre;
  if(y<=T0) return PAD+pre+(y-1917)*ppy;
  return PAD+pre+(T0-1917)*ppy+(y-T0)*post; }
function drawTrack(){
  mobile=window.innerWidth<720;
  const G=LAYOUT(); rail.style.setProperty('--axis',G.axis+'px'); rail.style.setProperty('--trackH',G.h+'px');
  const W=xOf(END)+PAD; tin.style.width=W+'px';
  let h='';
  // المراحل والأعلام
  DATA.eras.forEach(er=>{ const [a,b]=ERA_Y[er.id]||[1800,1800]; const r=xOf(a), w=xOf(b)-xOf(a);
    const ongoing=er.id==='transition';
    h+=`<span class="tl-eraline" style="right:${r}px"></span><a class="tl-band${ongoing?' is-ongoing':''}" href="#era-${er.id}" data-era="${er.id}" style="right:${r+2}px;width:${w-4}px" title="${esc(er.label)}${ongoing?' — مستمرة':''}">${flag(er.id)}<span class="n">${esc(er.label)}</span><small>${ar(er.from)} – ${ar(er.to)}</small></a>`; });
  // سهم «مستمرة» إلى الأمام بعد المرحلة السادسة
  h+=`<span class="tl-onward" style="right:${xOf(2027.35)}px" title="المرحلة مستمرة"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M38 8H6M13 1 5 8l8 7"/></svg><b>مستمرة</b></span>`;
  // المحور والسنوات
  h+='<span class="tl-axisline"></span>';
  const step=zoom>=2.2?2:zoom>=1.2?5:10;
  for(let y=1920;y<=2026;y+=step){ h+=`<span class="tl-tick${y%10===0?' is-major':''}" style="right:${xOf(y)}px"><i></i>${y%10===0||step<10?y:''}</span>`; }
  [2025,2026].forEach(y=>{ if(y%step!==0) h+=`<span class="tl-tick" style="right:${xOf(y)}px"><i></i>${y}</span>`; });
  h+=`<span class="tl-tick is-major tl-tick--start" style="right:${PAD}px"><i></i>قبل 1917</span>`;
  h+=`<span class="tl-now" style="right:${xOf(2026.86)}px" title="اليوم"><i></i><b>اليوم</b></span>`;
  // التسميات فوق المحور وتحته
  const lanes=[...G.up.map(y=>({y,side:'up',end:-1e9})),...G.down.map(y=>({y,side:'down',end:-1e9}))];
  const order=mobile?[0,2,1,3]:[0,3,1,4,2,5];
  EV.forEach((e,i)=>{
    const x=xOf(Math.min(e.sort,2026.7)); const txt=shortT(e.title); const yr=yearOf(e)||'';
    const w=Math.min(mobile?170:240, Math.round(txt.length*(mobile?6:6.7))+ (mobile?52:60));
    let lane=null; for(const k of order){ const ln=lanes[k]; if(x>=ln.end+6){ lane=ln; break; } }
    const dim=lens&&e.focus==='communities';
    const sc=`var(${SC[e.status]||'--s-unknown'})`;
    h+=`<a class="tl-dot${e.focus==='muslim'?' is-muslim':''}${dim?' is-dim':''}" href="#${e.id}" data-id="${e.id}" style="right:${x}px;--sc:${sc}" aria-label="${esc(e.date)}: ${esc(e.title)}" title="${esc(e.date)} — ${esc(e.title)}"></a>`;
    if(!lane) return;
    lane.end=x+w;
    const top=lane.y, conTop=lane.side==='up'?top+24:G.axis, conH=lane.side==='up'?G.axis-top-24:top-G.axis;
    const ph=photoOf(e); const ico=ph?`<img src="${cUrl(ph.file,96)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:(e.focus==='muslim'?STAR:'<i></i>');
    h+=`<span class="tl-con${dim?' is-dim':''}" data-id="${e.id}" style="right:${x}px;top:${conTop}px;height:${conH}px;--sc:${sc}"></span>`;
    h+=`<a class="tl-lb${e.focus==='muslim'?' is-muslim':''}${dim?' is-dim':''}" href="#${e.id}" data-id="${e.id}" style="right:${x-11}px;top:${top}px;max-width:${w}px;--sc:${sc}" title="${esc(e.date)} — ${esc(e.title)}"><span class="ico">${ico}</span><span class="tx"><b>${ar(yr)}</b> ${esc(txt)}</span></a>`;
  });
  tin.innerHTML=h;
  drawMini(); setCurrent(curId,true); updateWin();
}
/* شريط النظرة العامة */
function drawMini(){
  const mw=mini.clientWidth||1, full=xOf(END)+PAD, k=mw/full; let h='';
  DATA.eras.forEach((er,i)=>{ const [a,b]=ERA_Y[er.id]; h+=`<span class="seg" style="right:${xOf(a)*k}px;width:${(xOf(b)-xOf(a))*k}px;opacity:${i%2?.16:.08}"></span>`; });
  EV.forEach(e=>{ h+=`<span class="t${e.focus==='muslim'?' is-muslim':''}${lens&&e.focus==='communities'?' is-dim':''}" style="right:${xOf(Math.min(e.sort,2026.7))*k}px"></span>`; });
  minin.innerHTML=h;
}
function updateWin(){
  const sw=tin.scrollWidth||tin.offsetWidth, cw=track.clientWidth, mw=mini.clientWidth;
  const start=Math.max(0,-track.scrollLeft)/sw, frac=Math.min(1,cw/sw);
  win.style.right=(start*mw)+'px'; win.style.width=Math.max(18,frac*mw)+'px';
}
track.addEventListener('scroll',()=>requestAnimationFrame(updateWin),{passive:true});
function miniJump(clientX){ const r=mini.getBoundingClientRect(); const fromRight=(r.right-clientX)/r.width; const sw=tin.offsetWidth; track.scrollLeft=-(fromRight*sw-track.clientWidth/2); }
let mdrag=false;
mini.addEventListener('pointerdown',e=>{ mdrag=true; mini.setPointerCapture(e.pointerId); miniJump(e.clientX); });
mini.addEventListener('pointermove',e=>{ if(mdrag) miniJump(e.clientX); });
mini.addEventListener('pointerup',()=>{ mdrag=false; });
/* التكبير */
function zoomTo(z){ const centerFrac=(-track.scrollLeft+track.clientWidth/2)/(tin.offsetWidth||1); zoom=Math.max(.45,Math.min(5,z)); drawTrack(); track.scrollLeft=-(centerFrac*tin.offsetWidth-track.clientWidth/2); updateWin(); }
$('#tl-zin').onclick=()=>zoomTo(zoom*1.4);
$('#tl-zout').onclick=()=>zoomTo(zoom/1.4);
$('#tl-fit').onclick=()=>{ const target=track.clientWidth-(mobile?20:70); let z=1; for(let i=0;i<20;i++){ z*=target/(xOf(END,z)+PAD); } zoomTo(z); track.scrollLeft=0; };
/* السحب بالفأرة */
const drag={on:false,x:0,sl:0,moved:false};
track.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse')return; drag.on=true;drag.moved=false;drag.x=e.clientX;drag.sl=track.scrollLeft; });
window.addEventListener('pointermove',e=>{ if(!drag.on)return; const dx=e.clientX-drag.x; if(Math.abs(dx)>4){drag.moved=true;track.classList.add('is-drag');} track.scrollLeft=drag.sl-dx; });
window.addEventListener('pointerup',()=>{ drag.on=false; track.classList.remove('is-drag'); });
track.addEventListener('click',e=>{ if(drag.moved){e.preventDefault();e.stopPropagation();drag.moved=false;} },true);
track.addEventListener('wheel',e=>{ if(e.ctrlKey){ e.preventDefault(); zoomTo(zoom*(e.deltaY<0?1.15:1/1.15)); return; } if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&track.scrollWidth>track.clientWidth){ track.scrollLeft-=e.deltaY; e.preventDefault(); } },{passive:false});
/* تقليص اللوحة أثناء القراءة */
const cover=$('.tl-cover');
function railMode(){ const hdr=parseFloat(getComputedStyle(root).getPropertyValue('--site-hdr'))||0; const past=cover.getBoundingClientRect().bottom<hdr-60; rail.classList.toggle('is-compact',past); }
window.addEventListener('scroll',()=>requestAnimationFrame(railMode),{passive:true});

/* ---------- الموضع الحالي ---------- */
let curId=null;
function setCurrent(id,instant){
  curId=id;
  $$('.is-cur',tin).forEach(m=>m.classList.remove('is-cur'));
  if(!id) return;
  $$(`[data-id="${id}"]`,tin).forEach(m=>m.classList.add('is-cur'));
  const e=byId[id]; const b=e&&$(`.tl-band[data-era="${e.era}"]`,tin); if(b) b.classList.add('is-cur');
  const m=$(`.tl-dot[data-id="${id}"]`,tin);
  if(m){ const x=parseFloat(m.style.right); const target=-(x-track.clientWidth/2); if(instant) track.scrollLeft=target; else track.scrollTo({left:target,behavior:'smooth'}); }
  const idx=EV.findIndex(v=>v.id===id); $('#tl-prog').style.width=((idx+1)/EV.length*100)+'%';
}
let io;
function observeBody(){
  if(io) io.disconnect();
  if(!('IntersectionObserver' in window)) return;
  io=new IntersectionObserver(ents=>{ ents.forEach(en=>{ if(en.isIntersecting){ const id=en.target.dataset.id; if(id&&id!==curId) setCurrent(id); } }); },{rootMargin:'-40% 0px -55% 0px'});
  $$('.tl-ev,.tl-thread').forEach(el=>io.observe(el));
  const eio=new IntersectionObserver(ents=>{ ents.forEach(en=>{ if(!en.isIntersecting) return; const era=en.target.parentElement.dataset.era; curId=null;
    $$('.is-cur',tin).forEach(m=>m.classList.remove('is-cur')); $$('.tl-band',tin).forEach(b=>b.classList.toggle('is-cur',b.dataset.era===era));
    const b=$(`.tl-band[data-era="${era}"]`,tin); if(b){ const x=parseFloat(b.style.right)+parseFloat(b.style.width)/2; track.scrollTo({left:-(x-track.clientWidth/2),behavior:'smooth'}); } }); },{rootMargin:'-40% 0px -55% 0px'});
  $$('.tl-era__head').forEach(el=>eio.observe(el));
  const bio=new IntersectionObserver(ents=>ents.forEach(en=>{ if(en.isIntersecting){ $$('.tl-bar i',en.target).forEach(i=>i.style.width=i.dataset.w); bio.unobserve(en.target);} }),{threshold:.3});
  $$('.tl-thread').forEach(el=>bio.observe(el));
}

/* ---------- العدسة ---------- */
$('#tl-lens').onclick=()=>{
  lens=!lens; $('#tl-lens').setAttribute('aria-checked',lens);
  const keep=curId; renderBody(); drawTrack();
  if(keep){ const el=document.getElementById(keep); if(el) el.scrollIntoView({block:'start'}); }
};

/* ---------- المراجع والمصطلحات ---------- */
const LANG={ar:'بالعربية',en:'بالإنجليزية',fr:'بالفرنسية',tr:'بالتركية',es:'بالإسبانية',de:'بالألمانية'};
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return u;}};
function renderRefs(q){
  q=(q||'').toLowerCase();
  const groups=Object.keys(LANG).map(l=>({l,items:REFS.filter(r=>r.l===l&&(!q||(r.t+' '+r.u).toLowerCase().includes(q)))})).filter(g=>g.items.length);
  const other=REFS.filter(r=>!LANG[r.l]&&(!q||(r.t+' '+r.u).toLowerCase().includes(q))); if(other.length) groups.push({l:'other',items:other});
  $('#tl-refs-body').innerHTML=(groups.length?groups.map(g=>`<div class="tl-refgroup"><h3 class="tl-h3">مصادر ${LANG[g.l]||'بلغات أخرى'} <small>${ar(g.items.length)}</small></h3><ol class="tl-reflist">${g.items.map(r=>`
    <li class="tl-ref" id="ref-${r.n}"><span class="no">${ar(r.n)}</span><div><a class="t" href="${esc(r.u)}" target="_blank" rel="noopener" dir="auto">${esc(r.t)}</a><span class="host">${esc(host(r.u))}</span>
    <span class="used">استُشهد به في: ${r.used.map(id=>`<a href="#${id}" title="${esc(byId[id].title)}">${ar(yearOf(byId[id])||byId[id].date)}</a>`).join('')}</span></div></li>`).join('')}</ol></div>`).join(''):'<p class="tl-empty">لا مراجع تطابق بحثك.</p>');
}
$('#tl-rq').addEventListener('input',e=>renderRefs(e.target.value.trim()));
$('#tl-refs-intro').textContent=`${ar(REFS.length)} مصدرًا فريدًا: أكاديمية وحقوقية وصحفية ورسمية. كل مصدر مرقّم كما يظهر في الأحداث، ومعه روابط إلى الأحداث التي استُشهد به فيها.`;
$('#tl-gl').innerHTML=DATA.glossary.map(g=>`<div><dt>${esc(g.k)}</dt><dd>${esc(g.v)}</dd></div>`).join('');
$('#tl-stl').innerHTML=Object.entries(DATA.meta.statuses).map(([k,v])=>`<div><span class="tl-pill tl-pill--status" style="--sc:var(${SC[k]||'--s-unknown'})">${esc(k)}</span><span>${esc(v)}</span></div>`).join('');
$('#tl-cav').innerHTML=DATA.meta.caveats.map(c=>`<li>${esc(c)}</li>`).join('');

/* ---------- الغلاف ---------- */
const nM=EV.filter(e=>e.focus==='muslim').length;
$('#tl-lead').textContent=`من الفقه الحنفي غير المكتوب، إلى قرار حقوق العائلة العثماني 1917، فقانون 1953 وتعديلاته، حتى تعاميم 2025. ${ar(EV.length)} حدثًا في ${ar(DATA.eras.length)} مراحل، منها ${ar(nM)} تخص أحكام الأسرة للمسلمين مباشرة.`;
/* صورة الغلاف وهلالاه في timeline.astro (بنية الصفحة الرئيسية نفسها) */
$$('.tl-star-ico').forEach(x=>x.innerHTML=STAR);

/* ---------- الانتقال إلى حدث ---------- */
root.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]'); if(!a) return;
  const id=decodeURIComponent(a.getAttribute('href').slice(1)); const t=document.getElementById(id); if(!t) return;
  e.preventDefault();
  if(t.tagName==='LI'&&t.classList.contains('tl-ref')){ $('#tl-rq').value=''; }
  t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  history.replaceState(null,'','#'+id);
  if(byId[id]) setCurrent(id);
  t.classList.remove('is-flash'); void t.offsetWidth; t.classList.add('is-flash');
});

renderBody(); renderRefs(); drawTrack();
const h=decodeURIComponent(location.hash.slice(1));
if(h&&document.getElementById(h)) requestAnimationFrame(()=>{ document.getElementById(h).scrollIntoView({block:'start'}); if(byId[h]) setCurrent(h,true); });
window.addEventListener('resize',()=>{ clearTimeout(window.__tlr); window.__tlr=setTimeout(drawTrack,200); });
railMode();
})();
