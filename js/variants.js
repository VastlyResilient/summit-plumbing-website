// Services-section variations: scroll-linked bits run only on scroll (rAF-batched); nothing loops at rest.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let queued = false;
  const tasks = [];
  const run = () => { queued = false; tasks.forEach(f => f()); };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  // A: the row nearest the reading line lights up; the photo follows it
  const va = $('.va');
  if (va) {
    const rows = $$('.va-row', va), imgs = $$('.va-photo img', va), photo = $('.va-photo', va);
    let cur = 0;
    tasks.push(() => {
      const r = va.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const stacked = innerWidth < 810, pb = photo.getBoundingClientRect().bottom;
      const line = stacked ? pb + (innerHeight - pb) * 0.35 : innerHeight * 0.5;
      let best = 0, bd = Infinity;
      rows.forEach((row, i) => { const b = row.getBoundingClientRect(), d = Math.abs(b.top + Math.min(b.height, 90) / 2 - line); if (d < bd) { bd = d; best = i; } });
      if (best !== cur) { rows[cur].classList.remove('on'); imgs[cur].classList.remove('on'); rows[best].classList.add('on'); imgs[best].classList.add('on'); cur = best; }
    });
  }

  // B: one tab at a time; the bar fills for 5s then moves on, only while the section is on screen
  const vb = $('.vb');
  if (vb) {
    const tabs = $$('.vb-tab', vb), panels = $$('.vb-panel', vb), strip = $('.vb-tabs', vb);
    let cur = 0, timer = 0, seen = false;
    const show = (i, user) => {
      tabs[cur].classList.remove('on', 'run'); tabs[cur].setAttribute('aria-selected', 'false'); panels[cur].classList.remove('on'); panels[cur].hidden = true;
      cur = i; const t = tabs[i];
      t.classList.add('on'); t.setAttribute('aria-selected', 'true'); panels[i].hidden = false; panels[i].classList.add('on');
      if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: t.offsetLeft - 16, behavior: user ? 'smooth' : 'auto' });
      arm();
    };
    const arm = () => {
      clearTimeout(timer); tabs[cur].classList.remove('run');
      if (reduce || !seen) return;
      void tabs[cur].offsetWidth; tabs[cur].classList.add('run');
      timer = setTimeout(() => show((cur + 1) % tabs.length), 5000);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => show(i, true)));
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; arm(); }, { threshold: 0.35 }).observe(vb);
    document.addEventListener('visibilitychange', () => { seen = !document.hidden && seen; arm(); });
  }

  // E: pin progress 0..1 drives the zoom-out and the cards settling
  const ve = $('.ve');
  if (ve) {
    if (reduce) ve.style.setProperty('--p', 1);
    else tasks.push(() => {
      const r = ve.getBoundingClientRect(), span = r.height - innerHeight * 0.85;
      ve.style.setProperty('--p', clamp(-r.top / span, 0, 1).toFixed(4));
    });
  }
  ask();
})();
