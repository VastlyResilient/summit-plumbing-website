// Information variations (2026-12-10): splits the added text into lines or words and reveals each block once, when it comes
// into view. Modes: line (A, lines rise out of a mask), word (B, words come into focus), sweep (C, ink sweeps across each line).
// Lines are measured after the fonts load and again on a width change. Work happens only on load, resize and first view.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const els = $$('[data-tx]'); if (!els.length) return;
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  els.forEach(el => { el.dataset.text = el.textContent.trim().replace(/\s+/g, ' '); });
  const split = el => {
    const words = el.dataset.text.split(' '), mode = el.dataset.tx;
    if (mode === 'word') { el.innerHTML = words.map((w, i) => `<span class="tw" style="--i:${i}">${esc(w)}</span>`).join(' '); return; }
    el.innerHTML = words.map(w => `<span class="wm">${esc(w)}</span>`).join(' ');
    const lines = []; let top = null;
    $$('.wm', el).forEach(s => { const t = s.offsetTop; if (top === null || Math.abs(t - top) > 2) { lines.push([]); top = t; } lines[lines.length - 1].push(s.textContent); });
    el.innerHTML = lines.map((ws, i) => mode === 'line' ? `<span class="tl"><span class="tli" style="--i:${i}">${esc(ws.join(' '))}</span></span>` : `<span class="ts" style="--i:${i}">${esc(ws.join(' '))}</span>`).join('');
  };
  // a reveal unit: one job note, one block of the price section, one list of signs
  const units = [...new Set([...$$('.ij'), ...$$('[data-ti] > *:not(ol):not(ul)'), ...$$('[data-ti] li'), ...$$('.vc-signs')])];
  units.forEach(u => { let k = 0; $$('[data-tx]', u).forEach(el => { if (el.closest('li') && el.closest('li') !== u && u.matches('[data-ti] > *')) return; el.style.setProperty('--d', (k++ * 0.26).toFixed(2) + 's'); }); });
  let w = innerWidth;
  const run = () => els.forEach(split);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(run.t); run.t = setTimeout(run, 150); });
  const show = u => u.classList.add('in');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion:reduce)').matches) { units.forEach(show); $$('.ij li').forEach(l => l.classList.add('on')); $$('.ij-e li:first-child, .ij-d li:last-child').forEach(l => l.classList.add('cur')); return; }
  // job notes wait until their photo has mostly settled on screen
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const u = e.target.__u || e.target; show(u); io.unobserve(e.target); }), { threshold: 0.55 });
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; show(e.target); io2.unobserve(e.target); }), { threshold: 0.2, rootMargin: '0px 0px -12% 0px' });
  units.forEach(u => { if (!u.classList.contains('ij')) io2.observe(u); });
  // job notes follow the scroll through each photo's hold: the note arrives as the photo settles under the header, then
  // its points appear one at a time; scrolling back reverses it. Only class changes, only while scrolling.
  const photos = $$('.istack .photo'); if (!photos.length) return;
  const flowTop = el => { let y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
  let tops = [], stick = 64, vh = innerHeight;
  const measure = () => { photos.forEach(p => p.style.position = 'relative'); tops = photos.map(flowTop); photos.forEach(p => p.style.position = ''); stick = parseFloat(getComputedStyle(photos[0]).top) || 64; vh = innerHeight; };
  let raf = 0;
  const frame = () => { raf = 0; const y = scrollY;
    photos.forEach((p, i) => { const u = p.querySelector('.ij'); if (!u) return; const d = (y - (tops[i] - stick)) / vh;
      u.classList.toggle('in', d > -0.14);
      const step = parseFloat(u.dataset.step) || 0.11, lis = [...p.querySelectorAll('li')]; let last = -1;
      if (u.classList.contains('ij-f')) { if (!sd) sweep(u, d); return; }
      const auto = 'auto' in u.dataset, inn = u.classList.contains('in');
      lis.forEach((li, k) => { const on = auto ? inn : d > 0.02 + k * step; li.classList.toggle('on', on); if (on) last = k; });
      lis.forEach((li, k) => li.classList.toggle('cur', k === last));
      p.querySelectorAll('.ij-dots i').forEach((dot, k) => dot.classList.toggle('on', k <= last)); });
  };
  // F (Bobby 2026-12-10, "sweep up smoothly one by one and lock, not laggy scrolling up"): each card's place is tied to the
  // scroll itself, not a timer. Title, then each point, rises 36px into place over a short stretch of scroll and locks there;
  // scrolling back lowers them in the same order, in step with the finger. Styles are written only when a value changes.
  const ease = t => 1 - Math.pow(1 - t, 3);
  const sweep = (u, d) => { u.classList.add('in');
    const cards = u.__c || (u.__c = [u.querySelector('.ij-head'), ...u.querySelectorAll('li')]);
    cards.forEach((c, k) => { const t = Math.min(1, Math.max(0, (d + 0.16 - k * 0.075) / 0.13)), e = Math.round(ease(t) * 1000) / 1000;
      if (c.__e === e) return; c.__e = e; c.style.opacity = e; c.style.transform = e === 1 ? 'none' : `translate3d(0,${((1 - e) * 36).toFixed(1)}px,0)`;
      c.classList.toggle('on', e > 0); }); };
  // F on the scroll thread (Bobby 2026-12-11, "laggy when I swipe up or down on cards"): iOS scrolls on its own thread, so
  // anything this script moves lands a frame or more behind the finger. Where CSS scroll timelines exist (Safari 26.4+
  // runs them on the scroll thread), the same rise uses CSS: each card gets its scroll range in px (the same formula as
  // sweep) and the browser does the rest. The script then only re-measures on load, resize and height changes.
  const sd = CSS.supports && CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 1px 2px');
  const fs = photos.filter(p => p.querySelector('.ij-f'));
  if (sd && fs.length) {
    document.documentElement.classList.add('ij-sd');
    const place = () => { measure(); photos.forEach((p, i) => { const u = p.querySelector('.ij-f'); if (!u) return; u.classList.add('in');
      const cards = u.__c || (u.__c = [u.querySelector('.ij-head'), ...u.querySelectorAll('li')]);
      cards.forEach((c, k) => { const a = tops[i] - stick + (k * 0.075 - 0.16) * vh; c.classList.add('on');
        c.style.setProperty('--ra', Math.max(0, a).toFixed(1) + 'px'); c.style.setProperty('--rb', Math.max(1, a + 0.13 * vh).toFixed(1) + 'px'); }); }); };
    let h = 0; const ro = new ResizeObserver(() => { const n = document.documentElement.scrollHeight; if (n !== h) { h = n; place(); } });
    ro.observe(document.body); addEventListener('resize', place); addEventListener('load', place); place();
    if (fs.length === photos.length) return;
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { measure(); ask(); }); addEventListener('load', () => { measure(); ask(); });
  measure(); ask();
})();
