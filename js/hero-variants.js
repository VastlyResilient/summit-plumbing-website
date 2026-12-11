// First-screen variations: one-shot reveals on view, scroll-linked bits only while scrolling, slideshow only while on screen.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  $$('[data-x]').forEach(el => io.observe(el));

  // C: each rolling digit column is as wide as the digit it lands on
  $$('.od').forEach(o => { const last = o.querySelector('i:last-child'); o.style.width = last.getBoundingClientRect().width + 'px'; });
  const tasks = [];
  const vh = () => innerHeight;
  // A: photo eases 1.2 -> 1, pipe fills, tees light
  const card = $('.xa-ph'), figsA = $('.xa-figs'), pipeA = $('.xa-pipe'), teesA = $$('.xa-fig');
  tasks.push(() => {
    if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--q', clamp(1 - r.top / vh()).toFixed(3)); }
    if (figsA) { const r = figsA.getBoundingClientRect(), f = clamp((vh() * .85 - r.top) / (r.height + vh() * .3));
      pipeA.style.setProperty('--f', f.toFixed(3)); teesA.forEach((t, k) => t.classList.toggle('lit', f >= (k + .35) / 4)); }
  });
  // C: gauge needle swings up as the logo tile comes into view
  const tile = $('.xc .x-logo');
  tasks.push(() => { if (tile) { const r = tile.getBoundingClientRect(); tile.style.setProperty('--g', (reduce ? .8 : clamp((vh() - r.top) / (vh() * .8)) * .8).toFixed(3)); } });
  let q = false;
  const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; tasks.forEach(f => f()); }); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();

  // C: three slides, 6 s each, only while the hero is on screen and the tab is visible
  const hero = $('.xc-hero');
  if (hero && !reduce) {
    const slides = $$('.xc-s', hero), rail = $$('.xc-rail b', hero); let cur = 0, t = 0, vis = false;
    const go = () => { slides[cur].classList.remove('on'); rail[cur].classList.remove('on'); cur = (cur + 1) % slides.length; slides[cur].classList.add('on'); rail[cur].classList.add('on'); arm(); };
    const arm = () => { clearTimeout(t); if (vis && !document.hidden) t = setTimeout(go, 6000); };
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; arm(); }, { threshold: .3 }).observe(hero);
    document.addEventListener('visibilitychange', arm);
  }
})();
