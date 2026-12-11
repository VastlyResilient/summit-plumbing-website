// Reviews + how-it-works variations (review page only). Scroll work is batched through one rAF on scroll;
// the only timer (C) and the only loop (B) run while their section is on screen.
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seen = (el, fn, opts) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), opts).observe(el);

  // B: run the column drift only while the panel is visible
  const rb = $('.rb'); if (rb && !RM) seen(rb, v => rb.classList.toggle('on', v));

  // C: one review at a time; the initials fill over 8 s, then advance
  const rc = $('.rc');
  if (rc) {
    const slides = $$('.rc-slide', rc), dots = $$('.rc-dot', rc); let k = 0, t = 0, vis = false;
    const show = i => { k = i; slides.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-hidden', j !== i); });
      dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.remove('run'); d.setAttribute('aria-pressed', j === i); }); arm(); };
    const arm = () => { clearTimeout(t); if (!vis || RM) return; const d = dots[k]; void d.offsetWidth; d.classList.add('run'); t = setTimeout(() => show((k + 1) % slides.length), 8000); };
    dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
    seen(rc, v => { vis = v; if (v) arm(); else { clearTimeout(t); dots[k].classList.remove('run'); } }, { threshold: .35 });
  }

  if (RM) { $$('.hc-step').forEach(s => s.classList.add('on')); $('.hc-row')?.style.setProperty('--p', 1); return; }

  const ha = $('.ha'), haSteps = ha ? $$('.ha-step', ha) : [], haOf = ha && $('.ha-of b', ha);
  const hc = $('.hc'), hcRow = hc && $('.hc-row', hc), hcSteps = hc ? $$('.hc-step', hc) : [];
  let lastHa = -1;
  const frame = () => {
    const vh = innerHeight;
    if (ha) { // D: nearest step to the reading line
      let best = 0, bd = 1e9; haSteps.forEach((s, i) => { const b = s.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh * .5); if (d < bd) { bd = d; best = i; } });
      if (best !== lastHa) { lastHa = best; ha.style.setProperty('--k', best); haSteps.forEach((s, i) => s.classList.toggle('on', i === best)); haOf.textContent = best + 1; }
    }
    if (hc) { // F: water along the pipe; desktop is pinned, phones read against a line at 62% of the screen
      const r = hc.getBoundingClientRect(), pinned = getComputedStyle($('.hc-stick', hc)).position === 'sticky';
      const p = pinned ? cl(-r.top / (r.height - vh) * 1.15) : cl((vh * .62 - hcRow.getBoundingClientRect().top) / hcRow.offsetHeight);
      hcRow.style.setProperty('--p', p.toFixed(3));
      hcSteps.forEach((s, i) => s.classList.toggle('on', p >= (pinned ? i / 3 * .98 : (i + .3) / 4)));
    }
  };
  let q = 0; const ask = () => { if (!q) q = requestAnimationFrame(() => { q = 0; frame(); }); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
})();
