/* ModaLink — live demo layer: data-driven Katalog, Ish, Profil + micro-interactions */
(function () {
  const D = window.ML || { designers: [], works: [] };
  const byId = Object.fromEntries(D.designers.map(d => [d.id, d]));
  const wById = Object.fromEntries(D.works.map(w => [w.id, w]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const qs0 = new URLSearchParams(location.search);
  const H = location.hash.replace('#', '');
  let SQ = null; try { SQ = sessionStorage.getItem('mlq'); sessionStorage.removeItem('mlq'); } catch (e) {}
  const qs = { get: k => k === 'id' ? ((H.match(/^[wd](\d+)$/) || [])[1] || qs0.get('id')) : k === 'q' ? (qs0.get('q') || SQ) : qs0.get(k) };
  const page = document.body.dataset.page || '';
  if (H === 'shot') document.documentElement.classList.add('shot');
  const SPARK = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/></svg>';
  const HEART = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/></svg>';
  const EYE = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const TONES = ['#B76E50', '#527763', '#7654C4', '#8A6A4F', '#3E6FA3', '#9C5A7A'];
  const k = n => (typeof n === 'number' && n < 10 && n % 1 !== 0) ? n + 'K' : (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n);
  const followers = d => typeof d.followers === 'number' && d.followers < 10 ? d.followers + 'K' : d.followers;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = n => n.split(' ').map(x => x[0]).join('').slice(0, 2);

  function avatar(d, s = 36, extra = '') {
    if (d.face) return `<div class="av" style="width:${s}px;height:${s}px;${extra}"><img src="img/${d.face}.jpg" alt=""></div>`;
    const c = TONES[d.id % TONES.length];
    return `<div class="av" style="width:${s}px;height:${s}px;display:grid;place-items:center;background:${c};color:#fff;font-weight:700;font-size:${Math.round(s * .38)}px;${extra}">${initials(d.name)}</div>`;
  }
  const check = d => d.verified ? ' <span style="color:var(--vi)">✓</span>' : '';
  const ready = d => d.ready ? '<span class="pill ps" style="height:22px"><span class="dot"></span>Ishga tayyor</span>' : '';

  function workCard(w) {
    const d = byId[w.did];
    return `<a class="card" href="03-ish-sahifasi.html#w${w.id}" style="overflow:hidden">
      <div style="position:relative;height:320px"><div class="ph" style="height:320px;border-radius:0"><img src="img/${w.img}.jpg" loading="lazy" alt="" style="object-position:center 25%"></div>
      <span class="pill pv" style="position:absolute;top:10px;right:10px">${SPARK}Nega mos: ${w.match}%</span>
      <span class="ib like" style="position:absolute;top:10px;left:10px;width:32px;height:32px;border-radius:50%">${HEART}</span>
      <span class="pill pw" style="position:absolute;bottom:10px;left:10px">${w.kind}</span></div>
      <div style="padding:14px 16px"><div class="row" style="gap:8px;align-items:center">${avatar(d, 26)}<div style="min-width:0"><b class="sm">${d.name}</b>${check(d)}<div class="xs muted">${d.city} · ${w.year}</div></div></div>
      <div class="serif" style="font-size:19px;margin:10px 0 8px;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">"${w.title}"</div>
      <div class="row" style="gap:5px;overflow:hidden">${w.tags.map(t => `<span class="pill" style="height:22px">${t}</span>`).join('')}</div>
      <div class="row xs muted" style="gap:14px;margin-top:12px;align-items:center"><span class="row" style="gap:4px">${EYE}${w.views}K</span><span class="row" style="gap:4px">${HEART}${w.likes}</span><span style="margin-left:auto">${w.days === 0 ? 'Bugun' : w.days + ' kun oldin'}</span></div></div></a>`;
  }
  function designerCard(d) {
    const ws = d.works.slice(0, 3).map(id => wById[id]);
    return `<a class="card" href="04-profil.html#d${d.id}" style="padding:16px">
      <div class="row" style="gap:12px;align-items:center">${avatar(d, 52)}<div style="flex:1;min-width:0"><b>${d.name}</b>${check(d)}<div class="xs muted">${d.spec} · ${d.city}</div>
      <div class="row" style="gap:6px;margin-top:6px">${ready(d)}<span class="pill pv" style="height:22px">${SPARK}${d.match}% mos</span></div></div></div>
      <div class="row" style="gap:6px;margin-top:14px">${ws.map(w => `<div class="ph" style="flex:1;height:110px;border-radius:10px"><img src="img/${w.img}.jpg" loading="lazy" alt=""></div>`).join('')}</div>
      <div class="row xs muted" style="justify-content:space-between;margin-top:12px"><span>${d.works.length} ish · ${followers(d)} kuzatuvchi</span><span>★ ${d.rating}</span></div></a>`;
  }

  /* ---------- common interactions ---------- */
  document.addEventListener('click', e => {
    const like = e.target.closest('.like');
    if (like) { e.preventDefault(); like.classList.toggle('heart-on'); like.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 300 }); }
    const t = e.target.closest('.tabs span, .seg span');
    if (t && !t.closest('#mode') && !t.closest('[data-s]')) { $$('span', t.parentElement).forEach(x => x.classList.remove('on')); t.classList.add('on'); }
  });
  // count-up numbers
  function countUp(el) {
    const m = el.textContent.trim().match(/^([\d.,\s]+)(.*)$/); if (!m) return;
    const raw = m[1].replace(/[\s,]/g, ''); const target = parseFloat(raw); if (!isFinite(target) || target === 0) return;
    const dec = (raw.split('.')[1] || '').length, suf = m[2], t0 = performance.now(), dur = 1100;
    const step = now => { const p = Math.min(1, (now - t0) / dur), v = target * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { countUp(en.target); io.unobserve(en.target); } }), { threshold: .4 });
  const watchStats = () => { if (H !== 'shot') $$('.stat b').forEach(b => io.observe(b)); };
  // hero ken-burns
  $$('.main > .card').slice(0, 1).forEach(c => { const p = c.querySelector('.ph'); if (p) p.classList.add('hero-kb'); });
  // live toast
  const TOASTS = [['Ikat Atelier profilingizni ko\'rdi', '2 daqiqa oldin'], ['Yangi taklif: "Yozgi atlas" kapsula', 'Atlas Moda · 50–120 mln so\'m'], ['Jasur Karimov sizni G\'oya xonasiga taklif qildi', '"Zamonaviy atlas"'], ['Ishingiz Kurator tanloviga kirdi', '"Ipak yo\'li nafasi"']];
  if (!/Kirish/.test(document.title) && H !== 'shot') {
    const [a, b] = TOASTS[Math.floor(Math.random() * TOASTS.length)];
    const el = document.createElement('div'); el.className = 'toast';
    el.innerHTML = `<span style="width:34px;height:34px;border-radius:10px;background:var(--vi);display:grid;place-items:center;color:#fff">${SPARK}</span><div><b>${a}</b><span>${b}</span></div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 8000);
  }
  // fill topbar search from ?q
  const tq = $('.top .srch input'); if (tq && qs.get('q')) tq.value = qs.get('q');
  const tf = $('.top .srch'); if (tf) tf.addEventListener('submit', e => { e.preventDefault(); try { sessionStorage.setItem('mlq', tq.value); } catch (x) {} if (page === 'Katalog') { $('#aiq').value = tq.value; $('#aigo').click(); } else location.href = '02-katalog.html'; });

  /* ---------- Katalog ---------- */
  if (page === 'Katalog') {
    const grid = $('#grid'), more = $('#more'), aiq = $('#aiq');
    let mode = 'w', sort = 'match', tag = null, onlyReady = false, q = (qs.get('q') || '').toLowerCase(), shown = 12;
    // typing placeholder
    const PH = ['Bahor uchun zamonaviy milliy uslubdagi ayollar kiyimi, tabiiy mato', 'Ikat naqshli oversize erkaklar kurtkasi', 'Toshkentdagi ishga tayyor aksessuar dizaynerlari'];
    let pi = 0, ci = 0, del = false;
    (function type() {
      if (document.activeElement === aiq || aiq.value) return setTimeout(type, 800);
      const s = PH[pi]; aiq.placeholder = '"' + s.slice(0, ci) + (ci < s.length ? '|' : '') + (ci >= s.length ? '"' : '');
      if (!del && ci < s.length) ci++; else if (!del) { del = true; return setTimeout(type, 2200); } else if (ci > 0) ci -= 3; else { del = false; ci = 0; pi = (pi + 1) % PH.length; }
      setTimeout(type, del ? 18 : 42);
    })();
    if (q) aiq.value = qs.get('q');
    function words(s) { return s.toLowerCase().split(/[\s,]+/).filter(x => x.length > 2); }
    function score(w) {
      if (!q) return w.match;
      const d = byId[w.did], hay = [w.title, w.kind, d.name, d.city, d.spec, d.style, ...w.tags].join(' ').toLowerCase();
      return words(q).reduce((s, x) => s + (hay.includes(x.slice(0, Math.max(4, x.length - 2))) ? 10 : 0), 0) + w.match / 10;
    }
    function render(skel = true) {
      let list;
      if (mode === 'w') {
        list = D.works.filter(w => (!tag || w.tags.includes(tag)) && (!onlyReady || byId[w.did].ready));
        if (q) list = list.filter(w => score(w) >= 10);
        const key = { match: w => -score(w), new: w => w.days, likes: w => -w.likes, views: w => -w.views }[sort];
        list.sort((a, b) => key(a) - key(b));
      } else {
        list = D.designers.filter(d => (!onlyReady || d.ready) && (!tag || d.works.some(id => wById[id].tags.includes(tag))));
        if (q) list = list.filter(d => words(q).some(x => [d.name, d.city, d.spec, d.style].join(' ').toLowerCase().includes(x.slice(0, 4))));
        list.sort((a, b) => b.match - a.match);
      }
      $('#cnt').textContent = list.length;
      $('#res').innerHTML = q ? `${SPARK} AI natija: <b style="color:var(--ink)">"${esc(aiq.value)}"</b>` : (mode === 'w' ? `${D.works.length} ta ish · ${D.designers.length} dizayner` : `${D.designers.length} dizayner`);
      grid.style.gridTemplateColumns = mode === 'w' ? 'repeat(4,1fr)' : 'repeat(3,1fr)';
      const html = list.slice(0, shown).map(mode === 'w' ? workCard : designerCard).join('') || `<div class="card pad" style="grid-column:1/-1;text-align:center"><b>Hech narsa topilmadi</b><div class="sm muted">So'rovni soddaroq yozib ko'ring yoki filtrlarni olib tashlang.</div></div>`;
      more.style.display = list.length > shown ? '' : 'none';
      if (skel) {
        grid.innerHTML = Array.from({ length: Math.min(8, shown) }, () => `<div class="skel" style="height:${mode === "w" ? 500 : 230}px"></div>`).join('');
        setTimeout(() => { grid.innerHTML = html; }, 420);
      } else grid.innerHTML = html;
    }
    $$('#mode span').forEach(s => s.onclick = () => { $$('#mode span').forEach(x => x.classList.remove('on')); s.classList.add('on'); mode = s.dataset.m; shown = 12; render(); });
    $$('[data-s]').forEach(s => s.onclick = () => { $$('[data-s]').forEach(x => x.classList.remove('on')); s.classList.add('on'); sort = s.dataset.s; shown = 12; render(); });
    $$('.chip').forEach(c => c.onclick = () => { const on = c.classList.contains('on'); $$('.chip').forEach(x => x.classList.remove('on')); if (!on) c.classList.add('on'); tag = on ? null : c.dataset.tag; shown = 12; render(); });
    $('#ready').onclick = e => { onlyReady = !onlyReady; e.currentTarget.style.outline = onlyReady ? '2px solid var(--sa)' : ''; shown = 12; render(); };
    const go = () => { q = aiq.value.trim().toLowerCase();  shown = 12; render(); };
    $('#aigo').onclick = go; aiq.onkeydown = e => { if (e.key === 'Enter') go(); };
    more.onclick = () => { shown += 12; render(false); };
    render();
  }

  /* ---------- Ish sahifasi ---------- */
  if (page === 'Ish sahifasi') {
    const w = wById[+qs.get('id')] || wById[1], d = byId[w.did];
    document.title = `ModaLink — ${w.title}`;
    const [a, ...rest] = w.title.split(' ');
    $('#w-title').innerHTML = rest.length ? `${a} <em>${rest.join(' ')}</em>` : w.title;
    $('#w-img .ph img').src = `img/${w.img}.jpg`;
    $('#w-tags').innerHTML = w.tags.map(t => `<span class="pill pv">#${t}</span>`).join('') + `<span class="pill">${w.kind} · ${w.year}</span>`;
    const crumb = $$('.main b').find(b => /kolleksiyasi/.test(b.textContent)); if (crumb) crumb.textContent = `"${w.title}"`;
    $('#w-des').innerHTML = `${avatar(d, 76, 'margin:0 auto')}<div class="serif" style="font-size:20px;margin-top:10px">${d.name}${check(d)}</div><div class="xs muted">${d.spec} · ${d.city}</div>
      <div style="margin-top:10px">${ready(d) || '<span class="pill">Band · loyihada</span>'}</div>
      <div class="row" style="justify-content:space-around;margin:14px 0"><div class="stat"><b style="font-size:20px">${d.works.length}</b><span>Ish</span></div><div class="stat"><b style="font-size:20px">${followers(d)}</b><span>Kuzatuvchi</span></div><div class="stat"><b style="font-size:20px">${d.match}%</b><span>Moslik</span></div></div>
      <a href="04-profil.html#d${d.id}" class="btn bo bsm" style="width:100%">Profilni ko'rish →</a>`;
    const others = d.works.filter(id => id !== w.id).map(id => wById[id]).slice(0, 4);
    const sim = D.works.filter(x => x.did !== d.id && x.tags.some(t => w.tags.includes(t))).sort((a, b) => b.match - a.match).slice(0, 4);
    $('#w-more').innerHTML = (others.length ? `<div class="row" style="justify-content:space-between;margin-top:28px"><h2>${d.name}ning boshqa ishlari</h2><a href="04-profil.html#d${d.id}" class="sm b7" style="color:var(--vi);text-decoration:none">Barchasi →</a></div>
      <div class="g" style="grid-template-columns:repeat(4,1fr);margin-top:12px">${others.map(workCard).join('')}</div>` : '') +
      `<div class="row" style="justify-content:space-between;margin-top:28px;align-items:center"><h2>O'xshash ishlar</h2><span class="pill pv">${SPARK}AI tanlovi · uslub va teglar bo'yicha</span></div>
      <div class="g" style="grid-template-columns:repeat(4,1fr);margin:12px 0 10px">${sim.map(workCard).join('')}</div>`;
    watchStats();
  }

  /* ---------- Profil ---------- */
  if (page === 'Profil') {
    const d = byId[+qs.get('id')] || byId[1], ws = d.works.map(id => wById[id]);
    document.title = `ModaLink — ${d.name}`;
    {
      $('#p-name').textContent = d.name;
      $('#p-meta').textContent = `${d.spec} · ${d.city}, O'zbekiston · ${d.school}, ${d.year}`;
      $('#p-photo').innerHTML = d.face ? `<div class="ph" style="width:150px;height:150px;border-radius:18px;border:4px solid #fff"><img src="img/${d.face}.jpg"></div>` : avatar(d, 150, 'border-radius:18px;border:4px solid #fff');
      $('#p-pills').innerHTML = `<span class="pill pv">Dizayner</span>${ready(d)}<span class="pill">${d.style}</span><span class="pill">${d.city}</span>`;
      $('#p-stats').innerHTML = [[d.works.length, 'Loyiha'], [Math.max(1, Math.round(d.match / 20)), 'Hamkor biznes'], [followers(d), 'Kuzatuvchi'], [d.match + '%', 'AI moslik']].map(([a, b]) => `<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('');
      $$('.tabs span').forEach(s => { if (/^Ishlar/.test(s.textContent)) s.innerHTML = 'Ishlar <b class="muted">' + d.works.length + '</b>'; });
      const mp = $('#p-ai').parentElement.querySelector('.pill'); if (mp) mp.textContent = d.match + '% moslik';
      $('#p-ai').innerHTML = `${d.name.split(' ')[0]}ning uslubi — <b>${d.style.toLowerCase()}</b>: ${d.tags.slice(0, 2).join(' va ').toLowerCase()} asosida ${d.spec.toLowerCase()} yo'nalishida ishlaydi.`;
    }
    const grid = $('#p-works'), tiles = $$('#p-works > div'), n = Math.min(5, ws.length);
    ws.slice(0, 5).forEach((w, i) => { const t = tiles[i]; if (!t) return; t.querySelector('img').src = `img/${w.img}.jpg`; t.querySelector('.serif').textContent = w.title; t.querySelector('.xs').textContent = `${w.kind} · ${w.year}`; });
    tiles.slice(n).forEach(t => t.remove());
    if (n < 5) { grid.style.gridTemplateColumns = `1.3fr repeat(${n - 1},1fr)`; grid.style.gridTemplateRows = 'minmax(0,1fr)'; tiles[0].style.gridRow = 'auto'; tiles.slice(1, n).forEach(t => t.querySelector('.serif').style.fontSize = '20px'); }
    $$('#p-works > div').forEach((t, i) => { const w = ws[i]; if (w) { t.style.cursor = 'pointer'; t.onclick = () => location.href = `03-ish-sahifasi.html#w${w.id}`; } });
    $('#p-cnt').textContent = `Barchasi (${ws.length}) →`;
    $('#p-all').innerHTML = `<div class="row" style="justify-content:space-between;margin-top:28px"><h2>Barcha ishlar</h2><span class="sm muted">${ws.length} ta</span></div>
      <div class="g" style="grid-template-columns:repeat(4,1fr);margin:12px 0 10px">${ws.map(workCard).join('')}</div>
      <div class="row" style="justify-content:space-between;margin-top:28px"><h2>Shunga o'xshash dizaynerlar</h2><a href="02-katalog.html" class="sm b7" style="color:var(--vi);text-decoration:none">Katalog →</a></div>
      <div class="g" style="grid-template-columns:repeat(3,1fr);margin:12px 0 10px">${D.designers.filter(x => x.id !== d.id && (x.spec === d.spec || x.style === d.style)).slice(0, 3).map(designerCard).join('')}</div>`;
  }

  /* ---------- navigation by label (static screens) ---------- */
  const ROUTES = [[/^Hamkorlik taklifi|^Taklif$|Taklif yuborish/, '10-taklif.html'], [/AI render|Yangi loyiha|AI bilan g'oya|Variant yaratish|Yangi variant/, '06-muharrir.html'],
    [/^G'oya xonalari$|Birgalikda loyiha/, '08-goya-xonasi.html'], [/^Tanlovlar$|Loyiha topshirish|To'liq reyting/, '09-tanlov.html'], [/Solishtirish|AI brif yaratish|Taklifni e'lon qilish/, '11-javoblar.html'],
    [/Kolleksiyani ko'rish|^Ko'rish$|Marshrutni ko'rish|Barcha loyihalar|^Barchasi/, '02-katalog.html'], [/^Lenta$/, '07-hamjamiyat-lenta.html'], [/Nashr qilish/, '04-profil.html'], [/Aloqa o'rnatish|Xabar yozish|^Xabar$|^Aloqa$/, '08-goya-xonasi.html']];
  document.addEventListener('click', e => {
    const el = e.target.closest('.btn, .seg span, .tabs span, .sm.b7, .xs.b7');
    if (!el || el.closest('a') || el.id || el.dataset.m || el.dataset.s) return;
    const t = el.textContent.trim();
    const r = ROUTES.find(([re]) => re.test(t)); if (r) location.href = r[1];
  });
  // names → profiles
  const nameIdx = Object.fromEntries(D.designers.map(d => [d.name, d.id]));
  $$('.main b').forEach(b => { const id = nameIdx[b.textContent.trim()]; if (id && !b.closest('a')) { b.style.cursor = 'pointer'; b.onclick = () => location.href = '04-profil.html#d' + id; } });
  watchStats();
})();
