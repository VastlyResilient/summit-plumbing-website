// Film landing variation: the Flow film plays once, full screen, as an opening title; then it settles into a frame beside
// the words (desktop: scaled into the right column; phone: the logo band at the top, words below). Skip, scroll or a key
// settles it at once. Later visits in the session, and reduced motion, start settled. The film never loops: nothing draws at rest.
(() => {
  const fh = document.getElementById('fh'); if (!fh) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $('#fhStage'), film = $('#fhFilm'), v = $('video', film), slot = $('.fh-slot', fh), copy = $('.fh-copy', fh), skip = $('#fhSkip');
  const phone = matchMedia('(max-width:809.98px)'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const P16 = v.getAttribute('poster'), last = u => u.replace('-first.webp', '-last.webp');
  const SETTLE_AT = +(v.dataset.settle || 6.0);                       // desktop: settle while the move finishes inside the frame
  const LOGO = (v.dataset.band || '0.355,0.835').split(',').map(Number); // phone film: the band to keep, as a share of the 9:16 frame height
  const KEY = 'sm-film-' + (v.dataset.key || 'glass');
  let settled = false, mode = '';
  let seen = false; try { seen = sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, '1'); } catch (e) {}

  const set = (k, val) => film.style.setProperty(k, val);
  const place = () => {
    if (!settled) { ['--s', '--tx', '--ty', '--ct', '--cb'].forEach(k => film.style.setProperty(k, '')); return; }
    const st = stage.getBoundingClientRect();
    if (phone.matches) {
      const W = st.width, H = st.height, sc = Math.max(W / 720, H / 1280), vh = 1280 * sc, off = (vh - H) / 2;
      const top = Math.max(0, LOGO[0] * vh - off - 6), bot = Math.min(H, LOGO[1] * vh - off + 6), band = bot - top;
      const s = Math.min(1, Math.max(0.3, (H - copy.offsetHeight - 14) / band));
      set('--s', s); set('--tx', '0px'); set('--ty', (-top * s) + 'px'); set('--ct', top + 'px'); set('--cb', (H - bot) + 'px');
    } else {
      slot.style.aspectRatio = `${st.width} / ${st.height}`;
      const sl = slot.getBoundingClientRect();
      set('--s', sl.width / st.width); set('--tx', (sl.left - st.left) + 'px'); set('--ty', (sl.top - st.top) + 'px'); set('--ct', '0px'); set('--cb', '0px');
    }
  };
  const reveal = instant => {
    const rises = $$('.rise', fh), title = $('#heroTitle');
    if (instant) { rises.forEach(e => e.classList.add('in')); title && title.classList.add('fill'); return; }
    rises.forEach((e, i) => setTimeout(() => e.classList.add('in'), 500 + i * 90));
    setTimeout(() => title && title.classList.add('fill'), 350);
  };
  const early = () => settle(false);
  const earlyKey = e => { if ([' ', 'ArrowDown', 'PageDown', 'End', 'Tab'].includes(e.key)) settle(false); };
  const earlyScroll = () => { if (scrollY > 8) settle(false); };
  const listen = on => {
    const f = (on ? window.addEventListener : window.removeEventListener).bind(window);
    f('wheel', early, { passive: true }); f('touchmove', early, { passive: true }); f('keydown', earlyKey); f('scroll', earlyScroll, { passive: true });
  };
  function settle(instant) {
    if (settled) return; settled = true;
    fh.classList.toggle('go', !instant);
    fh.classList.add('set'); place(); reveal(instant); listen(false);
  }

  // Reduce Motion: the film still plays, but in its frame (no full-screen glide). Autoplay blocked (Low Power Mode, some
  // in-app browsers): a Play button on the frame, and the first tap anywhere starts it.
  const play = $('#fhPlay');
  const blocked = () => { settle(false); fh.classList.add('tap'); };
  const tryPlay = () => { const go = v.play(); if (go && go.catch) go.then(() => fh.classList.remove('tap'), blocked); };
  play.addEventListener('click', e => { e.stopPropagation(); tryPlay(); });
  const firstTap = () => { if (fh.classList.contains('tap')) tryPlay(); };
  document.addEventListener('touchend', firstTap, { passive: true, once: true }); document.addEventListener('click', firstTap, { once: true });
  const load = () => {
    const p = phone.matches; if (mode === (p ? 'p' : 'd')) return; mode = p ? 'p' : 'd';
    v.poster = p ? v.dataset.posterP : P16;
    v.src = p ? v.dataset.srcP : v.dataset.src;
    tryPlay();
  };
  v.addEventListener('timeupdate', () => { if (!settled && !phone.matches && v.currentTime >= SETTLE_AT) settle(false); });
  v.addEventListener('ended', () => { settle(false); v.poster = last(phone.matches ? v.dataset.posterP : P16); });
  v.addEventListener('error', () => settle(false));
  skip.addEventListener('click', () => settle(false));

  if (still || seen || scrollY > 8) settle(true);
  else { listen(true); setTimeout(() => { if (!settled && v.readyState < 2) settle(false); }, 4000); }   // a film that never starts must not hold the words back
  load();

  let raf = 0;
  addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const was = fh.classList.contains('go'); fh.classList.remove('go'); load(); place(); if (was) requestAnimationFrame(() => fh.classList.add('go')); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => settled && place());
})();
