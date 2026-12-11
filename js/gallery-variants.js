// Gallery variations (review page only). A (the archive wall) and the shared viewer now live in site.js. Nothing loops at rest: B's mosaic runs 16 steps once per photo,
// C's floating preview moves only on pointer moves, and the lightbox only reacts to clicks and keys.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // B: each photo resolves from a coarse mosaic to sharp in 16 quantised steps, once, when it arrives
  const mosaic = ph => {
    const img = $('img', ph), cv = $('canvas', ph), cx = cv.getContext('2d');
    const w = cv.width = Math.max(1, Math.round(ph.clientWidth)), h = cv.height = Math.max(1, Math.round(ph.clientHeight));
    const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s, sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    const tmp = document.createElement('canvas'), tx = tmp.getContext('2d'); cx.imageSmoothingEnabled = false;
    let step = 0;
    const draw = () => { const t = step / 15, block = Math.max(1, Math.round(72 * Math.pow(1 - t, 2.2)));
      tmp.width = Math.max(1, Math.ceil(w / block)); tmp.height = Math.max(1, Math.ceil(h / block));
      tx.drawImage(img, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height); cx.clearRect(0, 0, w, h); cx.drawImage(tmp, 0, 0, tmp.width, tmp.height, 0, 0, w, h);
      if (++step < 16) setTimeout(() => requestAnimationFrame(draw), 55); else ph.classList.add('done'); };
    draw();
  };
  const frames = $$('.gb-frame');
  if (frames.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
      const f = e.target, ph = $('.gb-ph', f), img = $('img', ph); f.classList.add('in');
      if (RM) { ph.classList.add('done'); return; }
      (img.complete && img.naturalWidth ? Promise.resolve() : img.decode()).then(() => mosaic(ph), () => ph.classList.add('done')); }), { threshold: .3 });
    frames.forEach(f => io.observe(f));
  }

  // C: floating preview follows the pointer over the list; rows open the lightbox
  const gc = $('.gc');
  if (gc) {
    const rows = $$('.gc-row', gc), fl = $('.gc-float', gc), fimg = $('img', fl);
    const open = window.summitViewer($('#glbC'), () => rows);
    rows.forEach(r => r.addEventListener('click', () => { fl.classList.remove('on'); open(r); }));
    if (matchMedia('(hover:hover)').matches) {
      let q = 0, x = 0, y = 0;
      const place = () => { q = 0; fl.style.setProperty('--x', `${x + 28}px`); fl.style.setProperty('--y', `${y - fl.offsetHeight / 2}px`); };
      rows.forEach(r => r.addEventListener('pointerenter', () => { const im = $('img', r); fimg.src = im.currentSrc || im.src; fl.classList.add('on'); }));
      $$('ul', gc).forEach(u => u.addEventListener('pointerleave', () => fl.classList.remove('on')));
      gc.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!q) q = requestAnimationFrame(place); });
      addEventListener('scroll', () => fl.classList.remove('on'), { passive: true });
    }
  }
})();
