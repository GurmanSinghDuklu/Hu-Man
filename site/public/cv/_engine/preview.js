/*
 * Preview mode for the walkthrough CVs, used by the live tiles on /portfolio (the same job as
 * public/concepts/preview.js, which the other designs use). Only runs when the page is opened with
 * ?preview (inside a tile's iframe). It:
 *  - hides the directory button, footer and scrollbars (walkthrough.css, html.is-preview),
 *  - waits until the engine has drawn its first clip, then tells the tile (postMessage 'hm-ready'),
 *  - scrolls the page by itself in a loop (dwell on the hero, walk to the hub and into the first
 *    store, glide back). It drives the window scroll: Lenis and ScrollTrigger follow it,
 *  - moves a ghost cursor with synthetic pointer events and follows the real cursor while the tile
 *    reports it ('hm-pointer'), and stops while the tab is hidden ('hm-pause').
 * Nothing runs under prefers-reduced-motion (the engine shows the stacked page then). Own file, no
 * inline script or style: the /cv/* CSP forbids both. No network, no storage.
 * Frames: the engine loads only the variant for the iframe's width (desktop 1440 or mobile 390).
 */
(() => {
  if (!new URLSearchParams(location.search).has('preview')) return;

  const root = document.documentElement;
  root.classList.add('is-preview');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const TRAVEL = 7.6; // viewport heights walked: intro, atrium, escalators, the hub, into the first shop
  const SPEED = 1.15; // viewport heights per second, going down
  const HERO_DWELL = 3500;
  const END_DWELL = 1800;
  const RETURN = 2400;
  const REAL_HOLD = 1800;

  let paused = false;
  let real = null;
  let realAt = 0;
  const ghost = { x: innerWidth * 0.5, y: innerHeight * 0.55 };
  let lastEl = null;

  addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
    const d = e.data;
    if (d.type === 'hm-pointer') {
      if (typeof d.x !== 'number') {
        real = null;
        return;
      }
      real = { x: d.x * innerWidth, y: d.y * innerHeight };
      realAt = performance.now();
    } else if (d.type === 'hm-pause') {
      paused = !!d.paused;
    }
  });

  const send = (x, y) => {
    const el = document.elementFromPoint(x, y) || document.body;
    const init = { clientX: x, clientY: y, bubbles: true, cancelable: true, composed: true, view: window };
    if (el !== lastEl) {
      if (lastEl) lastEl.dispatchEvent(new PointerEvent('pointerout', { ...init, relatedTarget: el, pointerType: 'mouse' }));
      el.dispatchEvent(new PointerEvent('pointerover', { ...init, relatedTarget: lastEl, pointerType: 'mouse' }));
      lastEl = el;
    }
    el.dispatchEvent(new PointerEvent('pointermove', { ...init, pointerType: 'mouse', isPrimary: true }));
  };

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const maxScroll = () => Math.max(0, (document.scrollingElement || root).scrollHeight - innerHeight);

  let phase = 'hero';
  let phaseAt = performance.now();
  let last = performance.now();
  let y = 0;
  let upFrom = 0;
  let target = 0;

  const frame = (now) => {
    const dt = Math.min(64, now - last);
    last = now;
    if (paused || document.hidden) {
      phaseAt += dt;
      requestAnimationFrame(frame);
      return;
    }
    const elapsed = now - phaseAt;
    const max = maxScroll();
    if (phase === 'hero' && elapsed > HERO_DWELL && max > 0) {
      phase = 'down';
      phaseAt = now;
      y = scrollY;
      target = Math.min(max, TRAVEL * innerHeight);
    } else if (phase === 'down') {
      y += (SPEED * innerHeight * dt) / 1000;
      if (y >= target) {
        y = target;
        phase = 'end';
        phaseAt = now;
      }
      scrollTo(0, y);
    } else if (phase === 'end' && elapsed > END_DWELL) {
      phase = 'up';
      phaseAt = now;
      upFrom = scrollY;
    } else if (phase === 'up') {
      const t = Math.min(1, elapsed / RETURN);
      scrollTo(0, upFrom * (1 - ease(t)));
      if (t >= 1) {
        phase = 'hero';
        phaseAt = now;
      }
    }

    const s = now / 1000;
    const real_ = real && now - realAt < REAL_HOLD;
    const goal = real_
      ? real
      : {
          x: innerWidth * (0.5 + 0.3 * Math.sin(s * 0.53)),
          y: innerHeight * (0.52 + 0.2 * Math.sin(s * 0.79 + 1.1)),
        };
    const k = real_ ? 0.35 : 0.06;
    ghost.x += (goal.x - ghost.x) * k;
    ghost.y += (goal.y - ghost.y) * k;
    send(ghost.x, ghost.y);
    requestAnimationFrame(frame);
  };

  // Ready once the engine has drawn its first clip (html.wt-ready), or has given up and left the
  // plain stacked page (no wt-active): either way there is something to show.
  const started = performance.now();
  const wait = setInterval(() => {
    const ready = root.classList.contains('wt-ready');
    const gaveUp = !root.classList.contains('wt-active') && document.readyState === 'complete';
    if (!ready && !gaveUp && performance.now() - started < 30000) return;
    clearInterval(wait);
    try {
      parent.postMessage({ type: 'hm-ready' }, location.origin);
    } catch {
      // Not framed by us: nothing to tell.
    }
    requestAnimationFrame((t) => {
      last = t;
      phaseAt = t;
      frame(t);
    });
  }, 200);
})();
