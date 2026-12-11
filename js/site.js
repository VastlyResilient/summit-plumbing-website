// Summit Plumbing & Heating site behaviour (Blissful motion): hero bloom on the first visit, word blur-in, appear-on-enter,
// sticky photo deck and hero zoom (CSS scroll timelines, script fallback), smooth wheel on mouse pointers, text-roll links,
// menu, questions, gallery kinds and the service-area map sequence. Nothing loops while the page is at rest.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nav = $('#nav'), burger = $('#burger'), home = document.body.classList.contains('home');

  // ---------- hero bloom: first visit of the session only; later visits show the settled hero at once ----------
  const card = $('#heroCard');
  if (home && card) {
    let seen = false; try { seen = sessionStorage.getItem('sm-intro') === '1'; sessionStorage.setItem('sm-intro', '1'); } catch (e) {}
    if (seen) document.documentElement.classList.add('seen');
    else requestAnimationFrame(() => requestAnimationFrame(() => {
      card.classList.add('appear');
      setTimeout(() => card.classList.add('grow'), 100);
      setTimeout(() => nav.classList.add('in'), 350);
      $$('#heroTitle .w').forEach((w, i) => setTimeout(() => w.classList.add('in'), 700 + i * 45));
      $$('.hero .rise').forEach((el, i) => setTimeout(() => el.classList.add('in'), 800 + i * 60));
      setTimeout(() => $('#heroTitle') && $('#heroTitle').classList.add('fill'), 650);
      // Chrome can drop a class-triggered transition on a busy first frame: settle everything after 2s regardless
      setTimeout(() => { card.classList.add('appear', 'grow'); nav.classList.add('in'); $$('.hero .w,.hero .rise').forEach(e => e.classList.add('in')); }, 2000);
    }));
  }

  // ---------- appear on enter (once) ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  $$('[data-r]').forEach(el => io.observe(el));
  // anything already above the fold after a jump (Back, anchor) shows at once
  addEventListener('pageshow', () => $$('[data-r]').forEach(el => { if (el.getBoundingClientRect().bottom < 0) el.classList.add('in'); }));

  // ---------- scroll-linked: CSS scroll-driven where supported, else a light scroll fallback ----------
  const photos = $$('.photo');
  if (window.CSS && CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: entry 0% entry 100%')) {
    document.documentElement.classList.add('sda');
  } else if (photos.length || card) {
    const top = el => { let y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
    let pTops = []; const measure = () => { photos.forEach(p => p.style.position = 'relative'); pTops = photos.map(top); photos.forEach(p => p.style.position = ''); };
    let ticking = false;
    const frame = () => { ticking = false;
      const y = scrollY, vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
      if (card && y < vh * 1.5) card.style.transform = `scale(${1 + .6 * Math.min(1, Math.max(0, y / max))})`;
      photos.forEach((p, i) => { const h = p.offsetHeight, pr = Math.min(1, Math.max(0, (vh - (pTops[i] - y)) / h));
        p.style.transform = `translateY(${parseFloat(getComputedStyle(p).getPropertyValue('--endy')) * pr}px) scale(${1.1 - .1 * pr})`; });
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener('load', () => { measure(); req(); }); addEventListener('resize', () => { measure(); req(); }); addEventListener('scroll', req, { passive: true });
    measure(); req();
  }

  // ---------- smooth wheel (Blissful's Lenis feel, short glide), mouse pointers only; idle when not scrolling ----------
  let goTo = y => scrollTo(0, y);
  if (matchMedia('(pointer:fine)').matches) {
    let target = 0, from = 0, start = 0, anim = false; const DUR = 500;
    const maxY = () => document.documentElement.scrollHeight - innerHeight;
    const ease = t => Math.min(1, 1.001 - Math.pow(2, -10 * t));
    const step = now => { if (!anim) return; const t = Math.min(1, (now - start) / DUR); scrollTo(0, from + (target - from) * ease(t)); if (t < 1) requestAnimationFrame(step); else anim = false; };
    const run = f => { if (!anim) target = scrollY; target = Math.max(0, Math.min(maxY(), f(target))); from = scrollY; start = performance.now(); if (!anim) { anim = true; requestAnimationFrame(step); } };
    addEventListener('wheel', e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest('[data-lenis-prevent],textarea,.assist-panel')) return; e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY; run(t => t + d); }, { passive: false });
    addEventListener('keydown', () => { anim = false; });
    goTo = y => { anim = false; run(() => y); };
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.getAttribute('href').slice(1); const el = id === 'top' ? document.body : document.getElementById(id); if (!el) return; e.preventDefault();
    nav.classList.remove('open'); burger && burger.setAttribute('aria-expanded', 'false');
    goTo(id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - 72); }));

  // ---------- text-roll offset: clear the skewed copy for any label width (tan16 * w/2) ----------
  const TAN = Math.tan(16 * Math.PI / 180);
  const setRolls = () => $$('.roll').forEach(r => { const s = r.firstElementChild, w = s.offsetWidth, h = s.offsetHeight; if (w) r.style.setProperty('--o', (h + 16 + TAN * w / 2 + 2).toFixed(1) + 'px'); });
  setRolls(); document.fonts && document.fonts.ready.then(setRolls); addEventListener('resize', setRolls);

  // ---------- menu ----------
  if (burger) burger.onclick = () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); document.body.classList.toggle('mo', o); };

  // ---------- questions (spring open) ----------
  $$('.q').forEach(d => { const b = $('button', d); b.addEventListener('click', () => { const o = d.classList.toggle('open'); b.setAttribute('aria-expanded', o); }); });

  // ---------- service-area map: settle, draw the outline, light the area, drop the pins, then the names ----------
  const map = $('.amap');
  if (map && map.animate) {
    const mo = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; mo.disconnect(); map.classList.add('on');
      const o = { fill: 'both', easing: 'cubic-bezier(.44,0,.2,1)' };
      $('.am-dark', map).animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], { ...o, duration: 1400 });
      $('.am-trace', map).animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ...o, duration: 1400, delay: 300 });
      $('.am-lit', map).animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 900, delay: 1400 });
      $$('.pin', map).forEach((p, i) => p.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 500, delay: 1900 + i * 140 }));
      $$('.am-minor', map).forEach((p, i) => p.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 600, delay: 2600 + i * 60 }));
    }, { threshold: .45 });
    mo.observe(map);
  }

  // ---------- contact form: opens the visitor's own email app with the message (no server yet) ----------
  const cf = $('.cform');
  if (cf) cf.addEventListener('submit', e => { e.preventDefault(); const v = n => (cf.elements.namedItem(n) || {}).value || '';
    const body = `Name: ${v('name')}\nPhone: ${v('phone')}\nTown: ${v('town')}\n\n${v('msg')}`;
    location.href = `mailto:${cf.dataset.to}?subject=${encodeURIComponent('Estimate request from ' + (v('name') || 'the website'))}&body=${encodeURIComponent(body)}`; });

  // ---------- quicker page changes: prefetch a page on hover or touch ----------
  const done = new Set();
  const pf = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || a.hash && a.pathname === location.pathname || done.has(a.href)) return; done.add(a.href);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l); };
  addEventListener('pointerover', pf, { passive: true }); addEventListener('touchstart', pf, { passive: true });
})();

// ---------- services card deck: as the next card slides over, the one under it shrinks back a little (scroll only, nothing at rest)
(() => {
  const cards = [...document.querySelectorAll('.vc-card')];
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let q = false;
  const upd = () => { q = false;
    cards.forEach((c, i) => { const n = cards[i + 1]; if (!n) return;
      const nb = n.getBoundingClientRect(); if (nb.top > innerHeight * 1.5 || nb.bottom < 0) return;
      const t = Math.min(1, Math.max(0, 1 - (nb.top - (parseFloat(getComputedStyle(n).top) || 0)) / (c.offsetHeight || 1)));
      c.style.setProperty('--s', (1 - 0.05 * t).toFixed(4)); }); };
  const ask = () => { if (!q) { q = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
})();

// ---------- "behind the work": the paragraph fills letter by letter as you read (blue leading edge, like water in a pipe),
// the pipe through the four figures fills, and water rises in the logo tile. Scroll only; nothing at rest.
(() => {
  const stmt = document.querySelector('.xb-stmt'); if (!stmt) return;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const all = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stmt.setAttribute('aria-label', stmt.textContent);
  stmt.innerHTML = stmt.textContent.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span class="ch">${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('')}</span>`).join(' ');
  const chs = [...stmt.querySelectorAll('.ch')], figs = document.querySelector('.xb-figs'), segs = [...document.querySelectorAll('.xb-seg')], water = document.querySelector('.xb-water');
  let q = false;
  const upd = () => { q = false; const vh = innerHeight;
    const r = stmt.getBoundingClientRect(), n = all ? 1e9 : Math.round(clamp((vh * .78 - r.top) / (r.height + vh * .3)) * (chs.length + 14));
    chs.forEach((c, i) => { const cls = i < n - 14 ? 'ch f' : i < n ? 'ch wt' : 'ch'; if (c.className !== cls) c.className = cls; });
    if (figs) { const fr = figs.getBoundingClientRect(), P = all ? 1 : clamp((vh * .9 - fr.top) / (vh * .55));
      segs.forEach((sg, k) => sg.style.setProperty('--f', clamp(P * 4 - k).toFixed(3))); if (water) water.style.setProperty('--wl', P.toFixed(3)); } };
  const ask = () => { if (!q) { q = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
})();

// Home reviews pile (pick A, OneFin) and opening step cards (pick E, Optivio). Scroll work batched through rAF on scroll only.
(() => {
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const cards = [...document.querySelectorAll('.hb2-card')];
  const open = c => cards.forEach(x => x.classList.toggle('on', x === c));
  cards.forEach(c => { c.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && open(c)); c.addEventListener('click', () => open(c)); c.addEventListener('focus', () => open(c)); });
  const ra = document.querySelector('.ra'); if (!ra || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const raCards = [...ra.querySelectorAll('.ra-card')], raCount = ra.querySelector('.ra-count b'), n = raCards.length;
  const frame = () => { const r = ra.getBoundingClientRect(), vh = innerHeight; if (r.bottom < -vh || r.top > 2 * vh) return;
    const p = cl(-r.top / (r.height - vh)), s = p * (n + .7) - .35;
    raCards.forEach((c, i) => { c.style.setProperty('--o', cl((s - i - .5) / .5).toFixed(3)); c.style.setProperty('--st', cl(s - i + 1).toFixed(3)); c.style.setProperty('--sc', (1 - .035 * cl(i - s, 0, 3)).toFixed(3)); });
    ra.style.setProperty('--ho', (.14 + .86 * cl(s - n + .5, 0, 1)).toFixed(3));
    raCount.textContent = '0' + Math.min(n, Math.max(1, Math.floor(s) + 1)); };
  let q = 0; const ask = () => { if (!q) q = requestAnimationFrame(() => { q = 0; frame(); }); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
})();

// About chapters (pick A): chapter index lights the chapter at the reading line (rAF on scroll only) and keeps the phone strip in view.
(() => {
  const links = [...document.querySelectorAll('.aa-nav ol a')]; if (!links.length) return;
  const chs = links.map(a => document.querySelector(a.getAttribute('href'))); let cur = -1;
  const frame = () => { const line = innerHeight * .35; let k = 0; chs.forEach((c, i) => { if (c.getBoundingClientRect().top < line) k = i; });
    if (k === cur) return; cur = k; links.forEach((a, i) => a.classList.toggle('on', i === k));
    const ol = links[k].closest('ol'); if (ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: links[k].parentElement.offsetLeft - 16, behavior: 'smooth' }); };
  let q = 0; addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; frame(); }); }, { passive: true }); frame();
})();

// Gallery (pick A, Slab): archive wall + full-screen viewer. Only reacts to clicks and keys; nothing runs at rest.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // shared full-screen viewer: items() returns the elements currently in the set (each holds an img and data-t / data-c / data-kt)
  const viewer = (box, items) => {
    if (!box) return () => {};
    const img = $('img', box), n = $('.glb-n', box), b = $('figcaption b', box), c = $('.glb-c', box);
    let k = 0, back = null;
    const show = i => { const list = items(); k = (i + list.length) % list.length; const el = list[k], im = $('img', el);
      img.src = im.currentSrc || im.src; img.alt = im.alt || el.dataset.t; b.textContent = el.dataset.t; c.textContent = el.dataset.c;
      n.textContent = `${String(k + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')} · ${el.dataset.kt}`; };
    const close = () => { box.classList.remove('open'); document.documentElement.style.overflow = ''; setTimeout(() => { box.hidden = true; }, RM ? 0 : 300); removeEventListener('keydown', key); back && back.focus(); };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(k + 1); else if (e.key === 'ArrowLeft') show(k - 1);
      else if (e.key === 'Tab') { const f = $$('button', box), first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } };
    $('.glb-x', box).addEventListener('click', close);
    $('.glb-prev', box).addEventListener('click', () => show(k - 1));
    $('.glb-next', box).addEventListener('click', () => show(k + 1));
    box.addEventListener('click', e => { if (e.target === box) close(); });
    return el => { back = el; show(items().indexOf(el)); box.hidden = false; document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => box.classList.add('open')); addEventListener('keydown', key); $('.glb-x', box).focus(); };
  };

  // archive wall: kind filters (also #kitchens etc. in the URL), column dots, viewer over the visible photos
  const ga = $('.ga');
  if (ga) {
    const wall = $('.ga-wall', ga), its = $$('.ga-it', ga);
    const open = viewer($('#glbA'), () => its.filter(x => !x.hidden));
    its.forEach(x => x.addEventListener('click', () => open(x)));
    $$('.ga-f button', ga).forEach(bt => bt.addEventListener('click', () => {
      $$('.ga-f button', ga).forEach(o => o.classList.toggle('on', o === bt));
      its.forEach(x => { x.hidden = bt.dataset.k !== 'all' && x.dataset.k !== bt.dataset.k; });
      $$('.gasks .gask').forEach(a => { a.hidden = a.dataset.k !== bt.dataset.k; if (!a.hidden) a.classList.add('in'); });
      if (bt.dataset.k !== 'all' || location.hash) history.replaceState(null, '', bt.dataset.k === 'all' ? location.pathname : '#' + bt.dataset.k); }));
    const want = location.hash.slice(1), pre = $$('.ga-f button', ga).find(b => b.dataset.k === want); if (pre) pre.click();
    $$('.ga-cols button', ga).forEach(bt => bt.addEventListener('click', () => {
      $$('.ga-cols button', ga).forEach(o => o.classList.toggle('on', o === bt)); wall.style.setProperty('--c', bt.dataset.c); }));
  }

  window.summitViewer = viewer;
})();
