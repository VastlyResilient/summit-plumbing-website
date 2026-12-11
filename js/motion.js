// Subtle scroll motion, review set (Bobby 2026-12-10: "what are some elegant, and subtle scrolling animations we can add in?"
// then "give variations to see it"). window.MX picks the effects: '1'..'7' or 'all'. Every effect either plays once or is
// tied to scroll position, worked out in one rAF per scroll event, so nothing draws while the page sits still.
(() => {
  const sel = String(window.MX || ''); if (!sel) return;
  const on = k => sel === 'all' || sel.split(',').includes(String(k));
  const H = document.documentElement; H.classList.add('mx');
  for (let k = 1; k <= 8; k++) if (on(k)) H.classList.add('mx' + k);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = [], films = []; // films keep running under Reduce Motion (owner rule: the film runs there too)

  // 1 · a water line: a hairline pipe runs down the left edge as you read, with a joint at each section title
  if (on(1)) {
    const top = ($('.about') || $('main') || document.body);
    const line = document.createElement('div'); line.className = 'mx-line'; line.setAttribute('aria-hidden', 'true');
    line.innerHTML = '<i class="mx-fill"></i><b class="mx-drop"></b>'; document.body.appendChild(line);
    const heads = $$('.sec-head .h2, .ra-h').map(h => { const j = document.createElement('span'); j.className = 'mx-joint'; line.appendChild(j); return { h, j }; });
    let y0 = 0, len = 1;
    const place = () => { y0 = top.getBoundingClientRect().top + scrollY; const end = ($('#faq') || $('footer') || document.body).getBoundingClientRect().bottom + scrollY;
      len = Math.max(1, end - y0); line.style.top = y0 + 'px'; line.style.height = len + 'px';
      heads.forEach(o => { const r = o.h.getBoundingClientRect(); o.y = r.top + scrollY + r.height / 2 - y0; o.j.style.top = o.y + 'px'; }); };
    place(); addEventListener('resize', place); addEventListener('load', place); setTimeout(place, 1500);
    frames.push(() => { const d = cl(scrollY + innerHeight * .62 - y0, 0, len); line.style.setProperty('--d', d.toFixed(1) + 'px');
      heads.forEach(o => o.j.classList.toggle('on', d >= o.y)); });
  }

  // 2 · job photos settle: each photo starts a touch close and eases back to its true framing as it locks in place
  if (on(2)) {
    const ps = $$('.istack .photo');
    // on the scroll thread where CSS scroll timelines exist (Bobby 2026-12-11, cards "laggy when I swipe"): same 1.09 to
    // 1.0 settle and ease, from the photo's flow top minus one screen to minus a tenth of a screen, worked out in px here
    if (!still && ps.length && CSS.supports && CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 1px 2px')) {
      H.classList.add('mx2sd');
      const ftop = el => { let y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
      const place = () => { const vh = innerHeight; ps.forEach(p => p.style.position = 'relative'); const ts = ps.map(ftop); ps.forEach(p => p.style.position = '');
        ps.forEach((p, i) => { const img = p.querySelector('img'); if (!img) return; img.style.setProperty('--sa', Math.max(0, ts[i] - vh).toFixed(1) + 'px'); img.style.setProperty('--sb', Math.max(1, ts[i] - vh * .1).toFixed(1) + 'px'); }); };
      let h = 0; new ResizeObserver(() => { const n = H.scrollHeight; if (n !== h) { h = n; place(); } }).observe(document.body);
      addEventListener('resize', place); addEventListener('load', place); place();
    } else frames.push(() => { const vh = innerHeight; ps.forEach(p => { const r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return;
      const t = cl((vh - r.top) / (vh * .9)); p.style.setProperty('--mz', (1.09 - .09 * (1 - Math.pow(1 - t, 3))).toFixed(4)); }); });
  }

  // 3 · the review quote: a soft highlight is drawn under the strongest words as you read down through it
  if (on(3)) {
    const sec = $('.about'), keys = /^(highly|skilled,|knowledgeable,|genuinely|cares)$/;
    const ws = sec ? $$('.about-in h2', sec).filter(h => keys.test(h.textContent.trim())) : [];
    ws.forEach(h => h.classList.add('mx-hl'));
    if (sec) frames.push(() => { const r = sec.getBoundingClientRect(), vh = innerHeight; if (r.top > vh || r.bottom < 0) return;
      const p = cl((vh * .78 - r.top) / (r.height * .9 + vh * .1)) * (ws.length + .4);
      ws.forEach((h, i) => h.style.setProperty('--hl', cl(p - i).toFixed(3))); });
  }

  // 4 · the four steps: a thin line runs along them as you scroll, and each step number lights as the line reaches it
  if (on(4)) {
    const hb = $('.hb2'), sec = $('#how');
    if (hb && sec) {
      const cards = $$('.hb2-card', hb), rail = document.createElement('div'); rail.className = 'mx-rail'; rail.setAttribute('aria-hidden', 'true');
      rail.innerHTML = '<i class="mx-rfill"></i>' + cards.map((c, i) => `<span style="--x:${(i + .5) / cards.length}"><b>0${i + 1}</b></span>`).join('');
      hb.before(rail); const dots = $$('span', rail);
      frames.push(() => { const r = hb.getBoundingClientRect(), vh = innerHeight; if (r.top > vh * 1.2 || r.bottom < -vh) return;
        const p = cl((vh * .85 - r.top) / (vh * .55)); rail.style.setProperty('--p', p.toFixed(4));
        dots.forEach((d, i) => { const lit = p >= (i + .5) / cards.length - .001; d.classList.toggle('on', lit); cards[i].classList.toggle('mx-lit', lit); }); });
    }
  }

  // 5 · section titles rise out of a soft mask, then a short line draws in underneath (once)
  if (on(5)) {
    const hs = $$('.sec-head .h2, .ra-h');
    hs.forEach(h => { h.removeAttribute('data-r'); h.classList.add('mx-h'); h.innerHTML = `<span class="mx-hm"><span class="mx-hi">${h.innerHTML}</span></span>`; });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('mx-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    hs.forEach(h => io.observe(h));
  }

  // 6 · towns come in one by one alongside the map's pins, each with a single soft ripple
  if (on(6)) {
    const lis = $$('.towns li'), map = $('.amap');
    lis.forEach((li, i) => li.style.setProperty('--k', i));
    const go = () => { $('.towns') && $('.towns').classList.add('mx-in');
      if (map) $$('.pin', map).forEach((p, i) => { const c = $('.dot', p) || $('circle', p); if (!c || !c.animate) return;
        const ring = c.cloneNode(); ring.removeAttribute('class'); ring.setAttribute('class', 'mx-ring'); p.insertBefore(ring, p.firstChild);
        ring.animate([{ transform: 'scale(1)', opacity: .7 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 1300, delay: 2000 + i * 140, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }); }); };
    const t = $('.towns'); if (t) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: .3 }); io.observe(t); }
  }

  // 7 · depth on the glass bands: the photo drifts a little slower than the page, so the glass line seems to float above it
  if (on(7)) {
    const bs = $$('.gband');
    frames.push(() => { const vh = innerHeight; bs.forEach(b => { const r = b.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return;
      const t = cl((vh - r.top) / (vh + r.height)) - .5; b.style.setProperty('--py', (t * -70).toFixed(1) + 'px'); b.style.setProperty('--cy', (t * 26).toFixed(1) + 'px'); }); });
  }

  // 8 · living glass: the shower band becomes an Omni film (Flow, made from the band's own illustration) that moves forward
  //     as you scroll through it and holds still when you stop. Phones show a cover crop of the same 16:9 film.
  if (on(8)) {
    const b = $$('.gband').find(g => /shower/.test((g.querySelector('img') || {}).src || ''));
    if (b) {
      const v = document.createElement('video'); v.className = 'mx-vid'; v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      // resolve against this script's own address: on the GitHub Pages test copy the site lives under a sub-path
      const me = (document.querySelector('script[src*="motion.js"]') || {}).src || location.href;
      v.poster = new URL('../film/shower-16x9-first.webp', me).href; v.src = new URL('../film/shower-16x9.mp4', me).href; b.prepend(v); b.classList.add('mx-live');
      // same iOS handling as the hero film (scrub.js): load explicitly, play-then-pause once metadata is in (WebKit draws
      // nothing from seeks until a muted inline video has played), and always follow the pause with a real seek
      let want = 0, unlocking = false;
      const seek = () => { if (v.readyState < 1 || v.seeking) return; if (Math.abs(v.currentTime - want) > 0.02) v.currentTime = want; };
      const unlock = () => { if (unlocking) return; unlocking = true; const done = () => { unlocking = false; v.pause(); v.currentTime = Math.max(0.001, want); };
        const p = v.play(); if (p && p.then) p.then(done, () => { unlocking = false; }); else done(); };
      v.addEventListener('seeked', seek); v.addEventListener('loadedmetadata', () => { unlock(); seek(); });
      v.addEventListener('playing', () => { if (!unlocking) v.pause(); });
      ['touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { if (v.paused) unlock(); }, { capture: true, passive: true, once: true }));
      v.load();
      const f8 = () => { const r = b.getBoundingClientRect(), vh = innerHeight; if (r.top > vh || r.bottom < 0) return;
        const t = cl((vh - r.top) / (vh + r.height * .6)); want = t * ((v.duration || 8) - .05); seek(); };
      frames.push(f8); films.push(f8);
    }
  }

  if (still) { H.classList.add('mx-still'); $$('.mx-h').forEach(h => h.classList.add('mx-in')); const t = $('.towns'); if (t) t.classList.add('mx-in');
    frames.length = 0; frames.push(...films); if (!films.length) return; }
  let q = 0; const run = () => { q = 0; frames.forEach(f => f()); };
  const ask = () => { if (!q) q = requestAnimationFrame(run); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
})();
