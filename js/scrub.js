// Scroll-film landing variation (Bobby, 2026-12-09, "award winning, interactive"): the visitor's scroll drives the Flow film.
// The stage is pinned; scrolling forward plays the film, scrolling back rewinds it. When the film ends it docks beside the
// words (desktop: the right column) and the words arrive one at a time, all from scroll position, so stopping the scroll
// stops everything and reversing reverses it. Phone (Bobby, 2026-12-10): the film never shrinks; it steps back 5% so a frame
// of page shows around it, then scrolls away with the words following underneath, revealed as they come up. Once docked, a mouse moved across the film replays it.
// Nothing runs at rest: work happens only on scroll, resize or pointer move.
(() => {
  const sh = document.getElementById('sh'); if (!sh) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pin = $('.sh-pin', sh), stage = $('.sh-stage', sh), film = $('.sh-film', sh), v = $('video', film), slot = $('.sh-slot', sh);
  const copy = $('.sh-copy', sh), mark = $('.sh-mark', sh), cue = $('.sh-cue', sh), hint = $('.sh-hint', sh);
  const phone = matchMedia('(max-width:809.98px)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), map = (x, a, b) => clamp((x - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, soft = t => 1 - Math.pow(1 - t, 3);
  // progress windows (share of the pinned runway)
  const DESK = { FILM: [0.0, 0.66], DOCK: [0.67, 0.81], WORDS: [0.8, 0.97], MARK: [0.38, 0.6] };
  const PHONE = { FILM: [0.0, 0.8], DOCK: [0.8, 0.96], MARK: [0.46, 0.72] }, BACK = 0.95;

  // split the headline into words (keeps <em>); every other unit is a block
  const h1 = $('.sh-h1', sh);
  const wrap = node => { [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) { const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) f.append(t); else { const s = document.createElement('span'); s.className = 'sh-w'; s.textContent = t; f.append(s); } }); n.replaceWith(f); }
    else if (n.nodeType === 1) wrap(n); }); };
  wrap(h1);
  const units = [$('.kicker', copy), ...$$('.sh-w', h1), ...$$('.sh-u', copy).filter(e => !e.classList.contains('kicker'))];
  const links = $$('a,button', copy);

  // ---- film source: pick before anything loads; desktop gets an in-memory copy for instant seeking, iOS streams (Range) ----
  let mode = '', dur = 8, want = 0, busy = false, url = '';
  const seek = () => { if (v.readyState < 1) return; if (v.seeking) { busy = true; return; } if (Math.abs(v.currentTime - want) > 0.015) v.currentTime = want; };
  v.addEventListener('seeked', () => { if (busy) { busy = false; seek(); } });
  v.addEventListener('loadedmetadata', () => { dur = v.duration || 8; unlock(); render(); });
  // iOS: pausing from inside the 'playing' event while play() is still pending leaves WebKit's player running even though
  // v.paused reads true (seen in the Simulator: 'pause' at 0.00 s, then 'ended' 8 s later). An explicit seek after the pause
  // re-syncs the player, so the pause waits for play()'s promise and is always followed by a real seek (never a no-op).
  let unlocking = false;
  const unlock = () => { if (unlocking) return; unlocking = true; const done = () => { unlocking = false; v.pause(); v.currentTime = Math.max(0.001, want); };
    const p = v.play(); if (p && p.then) p.then(done, () => { unlocking = false; }); else done(); };
  ['touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { if (v.paused) unlock(); }, { capture: true, passive: true, once: true }));
  v.addEventListener('playing', () => { if (!unlocking) v.pause(); });
  v.addEventListener('ended', () => { seek(); });
  const load = () => {
    const p = phone.matches, m = p ? 'p' : 'd'; if (m === mode) return; mode = m;
    const src = p ? v.dataset.srcP : v.dataset.src;
    v.poster = p ? v.dataset.posterP : v.dataset.poster;
    if (url) { URL.revokeObjectURL(url); url = ''; }
    if (iOS || !window.fetch) { v.src = src; v.load(); return; }
    // one download only: fetch into memory, and fall back to streaming the file if that fails
    v.removeAttribute('src'); v.load();
    fetch(src).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (mode !== m) return; url = URL.createObjectURL(b); v.src = url; v.load(); }).catch(() => { if (mode === m) { v.src = src; v.load(); } });
  };

  // ---- layout cache (measured on resize only) ----
  let top0 = 0, run = 1, dock = { s: 1, tx: 0, ty: 0 }, vh = 800;
  const measure = () => {
    const navh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navh')) || 56;
    top0 = sh.getBoundingClientRect().top + scrollY - navh;
    run = Math.max(1, sh.offsetHeight - pin.offsetHeight);
    const st = stage.getBoundingClientRect();
    vh = innerHeight;
    if (phone.matches) {
      // step back 5% around the centre; the words hang below the pinned stage, so the runway's end makes room for them
      dock = { s: BACK, tx: st.width * (1 - BACK) / 2, ty: st.height * (1 - BACK) / 2 };
      sh.style.marginBottom = (copy.offsetHeight + 56) + 'px';
    } else {
      sh.style.marginBottom = '';
      slot.style.aspectRatio = `${st.width} / ${st.height}`;
      const sl = slot.getBoundingClientRect();
      dock = { s: sl.width / st.width, tx: sl.left - st.left, ty: sl.top - st.top };
    }
    if (hint) { hint.style.left = (dock.tx) + 'px'; hint.style.top = (dock.ty + st.height * dock.s + 14) + 'px'; hint.style.width = (st.width * dock.s) + 'px'; }
  };

  // ---- one frame of state from scroll position ----
  let hover = false, raf = 0;
  const render = () => {
    raf = 0;
    const ph = phone.matches, W = ph ? PHONE : DESK;
    const p = clamp((scrollY - top0) / run);
    const f = map(p, W.FILM[0], W.FILM[1]), d = ease(map(p, W.DOCK[0], W.DOCK[1]));
    if (!hover) { want = Math.max(0, Math.min(dur - 0.05, f * dur)); seek(); }
    const s = 1 + (dock.s - 1) * d;
    film.style.transform = `translate3d(${dock.tx * d}px,${dock.ty * d}px,0) scale(${s})`;
    film.style.setProperty('--s', s);
    sh.classList.toggle('docked', d > 0.999);
    if (cue) cue.style.opacity = 1 - map(p, 0, 0.035);
    if (mark) mark.style.opacity = 0.86 * soft(map(p, W.MARK[0], W.MARK[1]));
    // words: desktop reveals them inside the pinned runway; phone reveals them as they rise into view after the film lets go
    const w = ph ? map(scrollY - top0 - run, 0.05 * vh, 0.62 * vh) : map(p, W.WORDS[0], W.WORDS[1]);
    const n = units.length, span = 1 / n;
    units.forEach((u, i) => { const t = soft(map(w, i * span * 0.82, i * span * 0.82 + span * 2.2)); u.style.opacity = t; u.style.transform = t >= 1 ? '' : `translate3d(0,${(1 - t) * 0.42}em,0)`; });
    const live = w >= 0.76; links.forEach(a => { a.tabIndex = live ? 0 : -1; }); copy.classList.toggle('live', live);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(render); };

  // ---- docked + mouse: move across the film to replay it ----
  film.addEventListener('pointermove', e => {
    if (!fine.matches || !sh.classList.contains('docked')) return;
    const r = film.getBoundingClientRect(); hover = true; want = clamp((e.clientX - r.left) / r.width) * (dur - 0.05); seek();
  });
  film.addEventListener('pointerleave', () => { if (!hover) return; hover = false; ask(); });

  const setup = () => { load(); measure(); render(); };
  addEventListener('scroll', ask, { passive: true });
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(setup); });
  addEventListener('pageshow', setup);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); render(); });
  setup();
})();
