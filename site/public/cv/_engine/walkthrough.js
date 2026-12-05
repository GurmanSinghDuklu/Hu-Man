/**
 * Walkthrough CV engine (vanilla ES module, no framework).
 *
 * One fixed <canvas> shows frames from pre-rendered WebP sequences; native scroll (smoothed by Lenis)
 * drives one GSAP master timeline (ScrollTrigger scrub) that plays the frames and slides the content
 * panels in. Everything is described by cv.json (`scenes`, `chapters`) and frames/manifest.json.
 *
 * Without JavaScript, with prefers-reduced-motion, or if the frames/libraries fail to load, the
 * engine does nothing and the prerendered stacked page (keyframe stills + text) stays as it is.
 *
 * Page contract: <script type="module" src="../_engine/walkthrough.js" data-wt-cv="cv.json"
 * data-wt-manifest="frames/manifest.json"></script> and an empty or prerendered <main id="wt">.
 */

const here = new URL('.', import.meta.url);
const tag = document.querySelector('script[data-wt-cv]');
const root = document.getElementById('wt');
const html = document.documentElement;

const MOBILE_QUERY = '(max-width: 820px)';
const MAX_INFLIGHT = 8;
const AHEAD = 120; // frames to load ahead of the scroll position, in the direction of travel
const BEHIND = 36;
const KEEP = 260; // decoded frames further than this from the scroll position are released
// Coarse to fine: every 8th frame of the window first, then every 4th, 2nd, then the rest, so a
// quick scroll always has a frame on each side to blend between instead of jumping.
const STRIDES = [8, 4, 2, 1];
const GATE_STRIDE = 4; // the first clip is shown once every 4th frame of it is in
const BLEND_REACH = 12; // how far (frames) to look for loaded neighbours to blend between
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ARROW_SVG =
  '<svg viewBox="0 0 24 44" width="24" height="44" aria-hidden="true" focusable="false"><path d="M12 2v36M3 29l9 10 9-10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

main().catch((err) => {
  console.warn('[walkthrough] falling back to the stacked page:', err);
  teardown();
});

function teardown() {
  html.classList.remove('wt-active', 'wt-loading');
  document.querySelector('.wt-stage')?.remove();
  document.querySelector('.wt-loader')?.remove();
}

function loadScript(file) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL(`vendor/${file}`, here).href;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`could not load ${file}`));
    document.head.appendChild(s);
  });
}

async function main() {
  if (!root || !tag) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.createElement('canvas').getContext?.('2d')) return;

  const [cv, manifest] = await Promise.all([
    fetch(new URL(tag.dataset.wtCv, document.baseURI)).then((r) => r.json()),
    fetch(new URL(tag.dataset.wtManifest, document.baseURI)).then((r) => r.json()),
  ]);
  if (!manifest.clips?.length) throw new Error('empty manifest');

  // Page without prerendered content: build it from cv.json (same markup, same CSS).
  if (!root.querySelector('.wt-scene')) {
    const { renderContent } = await import('./render.js');
    const { main: m, furniture } = renderContent(cv, manifest);
    root.innerHTML = m;
    if (!document.querySelector('.wt-dir')) root.insertAdjacentHTML('afterend', furniture);
  }

  await loadScript('gsap.min.js');
  await Promise.all([
    loadScript('ScrollTrigger.min.js'),
    loadScript('ScrollToPlugin.min.js'),
    loadScript('lenis.min.js').catch(() => null),
  ]);
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger, window.ScrollToPlugin);

  /* ---------- data ---------- */
  const mq = matchMedia(MOBILE_QUERY);
  let variant = mq.matches ? 'mobile' : 'desktop';
  const clips = [];
  let total = 0;
  const clipById = {};
  for (const c of manifest.clips) {
    const clip = {
      ...c,
      offset: total,
      imgs: new Array(c.frames),
      state: new Uint8Array(c.frames), // 0 idle, 1 loading, 2 ready, 3 failed
      aspect: c.width && c.height ? c.width / c.height : 1,
    };
    clips.push(clip);
    clipById[c.id] = clip;
    total += c.frames;
  }
  const frameUrl = (clip, f) =>
    new URL(`${clip[variant]}${String(f + 1).padStart(4, '0')}.webp`, document.baseURI).href;

  /* ---------- DOM ---------- */
  html.classList.add('wt-active', 'wt-loading');
  const stage = document.createElement('div');
  stage.className = 'wt-stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = '<canvas class="wt-canvas"></canvas><div class="wt-shade"></div>';
  document.body.prepend(stage);
  const veil = document.createElement('div');
  veil.className = 'wt-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  const loader = document.createElement('div');
  loader.className = 'wt-loader';
  loader.setAttribute('role', 'status');
  loader.innerHTML = `<p class="wt-eyebrow">${cv.person.name}</p><p class="wt-loader-label">${cv.ui.loaderLabel}</p><div class="wt-loader-bar"><i></i></div><p class="wt-loader-pct">0%</p>`;
  document.body.appendChild(loader);
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const shade = stage.querySelector('.wt-shade');
  const track = root.querySelector('.wt-track');
  const hotspotLayers = [...root.querySelectorAll('.wt-hotspots')];
  const mallBtn = document.querySelector('.wt-mall');
  // One quiet "keep scrolling" arrow for the hub and the shops (the hero has its own).
  const arrow = document.createElement('button');
  arrow.type = 'button';
  arrow.className = 'wt-arrow';
  arrow.setAttribute('aria-label', cv.ui.scrollCue ?? 'Scroll down');
  arrow.innerHTML = ARROW_SVG;
  document.body.appendChild(arrow);

  /* ---------- scenes ---------- */
  const scenes = [];
  let sum = 0;
  for (const s of cv.scenes) {
    if (s.outro) continue;
    if (s.clip && !clipById[s.clip]) {
      if (!s.optional) console.warn(`[walkthrough] clip ${s.clip} is not in the manifest`);
      continue;
    }
    const sc = { ...s, type: s.intro ? 'intro' : s.clip ? 'clip' : 'hold', start: sum };
    sc.end = sum + s.scroll;
    sum = sc.end;
    sc.chapter = s.chapter ?? null;
    sc.el =
      sc.type === 'intro'
        ? root.querySelector('.wt-intro')
        : sc.type === 'hold'
          ? root.querySelector(`[data-hold="${s.hold}"]`)
          : null;
    if (sc.type === 'clip') {
      const clip = clipById[s.clip];
      const a = (s.from ?? 0) * (clip.frames - 1);
      const b = (s.to ?? 1) * (clip.frames - 1);
      sc.g0 = clip.offset + (s.reverse ? b : a);
      sc.g1 = clip.offset + (s.reverse ? a : b);
    }
    scenes.push(sc);
  }
  const sceneAt = (u) => scenes.find((s) => u < s.end) ?? scenes[scenes.length - 1];
  const hubHold = cv.hubHold ?? 'hub';
  const firstOf = (pred) => scenes.find(pred);
  const targets = {
    walk: () => scenes.find((s) => s.type !== 'intro').start,
    hub: () => firstOf((s) => s.type === 'hold' && s.hold === hubHold).start,
  };
  for (const ch of cv.chapters)
    targets[ch.id] = () => (firstOf((s) => s.chapter === ch.id) ?? scenes[0]).start;
  for (const s of scenes) {
    if (s.type === 'hold' && !s.chapter && !(s.hold in targets)) {
      const name = s.hold;
      targets[name] = () => firstOf((x) => x.type === 'hold' && x.hold === name).start;
    }
  }

  /* ---------- frame loading ---------- */
  let inflight = 0;
  let center = 0; // global frame the loader works around
  let dir = 1; // scroll direction, so loading runs ahead of the reader
  let priority = null; // overrides `center` while a programmatic jump is under way
  const firstClip = clips[0];
  const onStride = (clip, f, stride) => f % stride === 0 || f === clip.frames - 1;
  const gateTotal = [...Array(firstClip.frames).keys()].filter((f) => onStride(firstClip, f, GATE_STRIDE)).length;
  let gateDone = 0;
  let onFirstProgress = () => {};
  const gateOpen = () => gateDone >= gateTotal;

  function flatLookup(i) {
    for (let k = clips.length - 1; k >= 0; k--) if (i >= clips[k].offset) return [clips[k], i - clips[k].offset];
    return [clips[0], 0];
  }

  function load(i) {
    const [clip, f] = flatLookup(i);
    clip.state[f] = 1;
    inflight++;
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clip.state[f] = ok ? 2 : 3;
      inflight--;
      if (clip === firstClip && onStride(clip, f, GATE_STRIDE)) {
        gateDone++;
        onFirstProgress(Math.min(1, gateDone / gateTotal));
      }
      if (ok) dirty = true;
      pump();
    };
    // Decode before the frame counts as ready, so drawing it never stalls the scroll.
    img.onload = () =>
      (img.decode ? img.decode() : Promise.resolve()).then(
        () => done(true),
        () => done(true),
      );
    img.onerror = () => done(false);
    clip.imgs[f] = img;
    img.src = frameUrl(clip, f);
  }

  const stateOf = (i) => {
    const [clip, f] = flatLookup(i);
    return [clip, f, clip.state[f]];
  };

  /** The next frame to fetch: coarse frames near the reader first, in the direction of travel. */
  function nextToLoad() {
    if (!gateOpen()) {
      for (const stride of [GATE_STRIDE, 1]) {
        for (let f = 0; f < firstClip.frames; f++)
          if (firstClip.state[f] === 0 && onStride(firstClip, f, stride)) return f;
      }
    }
    const c = Math.round(priority ?? center);
    const ahead = priority !== null ? 48 : AHEAD;
    const behind = priority !== null ? 12 : BEHIND;
    for (const stride of STRIDES) {
      for (let d = 0; d <= ahead; d++) {
        for (const i of d <= behind && d > 0 ? [c + dir * d, c - dir * d] : [c + dir * d]) {
          if (i < 0 || i >= total) continue;
          const [clip, f, st] = stateOf(i);
          if (st === 0 && onStride(clip, f, stride)) return i;
        }
      }
    }
    // Nothing left near the reader: a rough pass over the whole walk, so jumps land on something.
    for (let i = 0; i < total; i++) {
      const [clip, f, st] = stateOf(i);
      if (st === 0 && onStride(clip, f, 8)) return i;
    }
    return -1;
  }

  function pump() {
    while (inflight < MAX_INFLIGHT) {
      const i = nextToLoad();
      if (i < 0) break;
      load(i);
    }
  }

  /** Lets go of decoded frames far from the reader (the browser cache keeps the files). */
  function release() {
    const c = Math.round(priority ?? center);
    for (const clip of clips) {
      for (let f = 0; f < clip.frames; f++) {
        if (clip.state[f] !== 2 || onStride(clip, f, 8)) continue;
        if (Math.abs(clip.offset + f - c) > KEEP) {
          clip.imgs[f] = undefined;
          clip.state[f] = 0;
        }
      }
    }
  }

  function bestFrame(g) {
    const [clip, f] = flatLookup(Math.round(g));
    for (let k = 0; k < clip.frames; k++) {
      for (const j of [f - k, f + k]) {
        if (j >= 0 && j < clip.frames && clip.state[j] === 2) return clip.imgs[j];
      }
    }
    return null;
  }

  /* ---------- drawing ---------- */
  const state = { g: 0, fy: cv.focus?.[1] ?? 0.5 };
  const fx = cv.focus?.[0] ?? 0.5;
  let dirty = true;
  let vw = innerWidth;
  let vh = innerHeight;
  let dpr = 1;
  let lastRectKey = '';

  function sizeCanvas() {
    vw = innerWidth;
    vh = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.imageSmoothingQuality = 'high';
    dirty = true;
    lastRectKey = '';
    lastKey = '';
  }

  /** The cover-fit rectangle (CSS px) of a frame with this aspect ratio. Hotspots use it too. */
  function coverRect(aspect) {
    let w = vw;
    let h = vw / aspect;
    if (h < vh) {
      h = vh;
      w = vh * aspect;
    }
    return { x: (vw - w) * fx, y: (vh - h) * state.fy, w, h };
  }

  function drawImg(img, alpha) {
    if (!img || !img.naturalWidth) return;
    const r = coverRect(img.naturalWidth / img.naturalHeight);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, r.x * dpr, r.y * dpr, r.w * dpr, r.h * dpr);
  }

  function placeHotspots() {
    if (!hotspotLayers.length) return;
    const r = coverRect(clipById[manifest.clips[0].id].aspect);
    const key = [r.x, r.y, r.w, r.h].map((n) => n.toFixed(1)).join();
    if (key === lastRectKey) return;
    lastRectKey = key;
    for (const layer of hotspotLayers) {
      const st = layer.style;
      st.left = `${r.x}px`;
      st.top = `${r.y}px`;
      st.width = `${r.w}px`;
      st.height = `${r.h}px`;
      for (const b of layer.querySelectorAll('.wt-hotspot')) {
        b.style.left = `${b.dataset.x}%`;
        b.style.top = `${b.dataset.y}%`;
        b.style.width = `${b.dataset.w}%`;
        b.style.height = `${b.dataset.h}%`;
      }
    }
  }

  let lastKey = '';
  let drewOnce = false;

  function render() {
    if (!dirty) return;
    dirty = false;
    const g = clamp(state.g, 0, total - 1);
    if (g !== center) dir = g > center ? 1 : -1;
    center = g;
    const [clip, f] = flatLookup(Math.floor(g));
    const pos = g - clip.offset; // position inside this clip, in frames
    // The nearest loaded frames at or below and above the position, within reach.
    let a = -1;
    let b = -1;
    for (let k = 0; k <= BLEND_REACH; k++) {
      if (a < 0 && f - k >= 0 && clip.state[f - k] === 2) a = f - k;
      if (b < 0 && f + 1 + k < clip.frames && clip.state[f + 1 + k] === 2) b = f + 1 + k;
      if (a >= 0 && b >= 0) break;
    }
    if (a >= 0 && pos <= a) b = -1; // exactly on a loaded frame
    let key;
    if (a >= 0 && b >= 0) {
      // Cross-fade between the two by how far the scroll has gone from one to the other.
      const t = clamp((pos - a) / (b - a), 0, 1);
      key = `${clip.id}:${a}:${b}:${t.toFixed(3)}`;
      if (key !== lastKey) {
        drawImg(clip.imgs[a], 1);
        if (t > 0.02) drawImg(clip.imgs[b], t);
      }
    } else if (a >= 0 || b >= 0) {
      const only = a >= 0 ? a : b;
      key = `${clip.id}:${only}`;
      if (key !== lastKey) drawImg(clip.imgs[only], 1);
    } else if (!drewOnce) {
      // Nothing near yet (first paint only): any frame of the clip beats an empty canvas.
      const img = bestFrame(g);
      if (!img) return;
      key = 'best';
      drawImg(img, 1);
    } else {
      // Keep the last picture rather than jump to a far frame; it moves on as soon as frames land.
      return;
    }
    drewOnce = true;
    lastKey = key;
    ctx.globalAlpha = 1;
    placeHotspots();
  }

  /* ---------- timeline ---------- */
  let tl = null;
  let st = null;
  const kpiTweens = [];
  let currentChapter = '';

  function formatKpi(el, v) {
    const d = Number(el.dataset.decimals || 0);
    el.textContent = `${el.dataset.prefix ?? ''}${v.toFixed(d)}${el.dataset.suffix ?? ''}`;
  }

  function build() {
    tl?.kill();
    st?.kill();
    const mobile = mq.matches;
    vh = innerHeight;
    track.style.height = `${(sum + 1) * vh}px`;

    tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.eventCallback('onUpdate', () => {
      dirty = true;
    });
    state.fy = cv.focus?.[1] ?? 0.5;
    state.g = scenes.find((s) => s.type === 'clip')?.g0 ?? 0;

    const allLayers = root.querySelectorAll('.wt-layer');
    gsap.set(allLayers, { autoAlpha: 1 });
    const panels = root.querySelectorAll('.wt-layer .wt-panel');
    gsap.set(panels, { autoAlpha: 0, x: 0, y: 0, yPercent: 0 });
    gsap.set(root.querySelectorAll('.wt-hub-head, .wt-hotspots, .wt-hub-directory'), { autoAlpha: 0 });
    gsap.set(root.querySelector('.wt-hero'), { autoAlpha: 1, y: 0 });
    gsap.set(arrow, { autoAlpha: 0 });
    for (const el of root.querySelectorAll('.wt-kpi-v[data-value]')) formatKpi(el, 0);

    let fy = state.fy;
    gsap.set(shade, { opacity: 0.72 });
    let shadeNow = 0.72;
    for (const sc of scenes) {
      const S = sc.scroll;
      // Photos stay as clean as possible: only the intro and the shop sheets get a veil.
      const want = sc.type === 'intro' ? 0.1 : sc.type === 'clip' ? 0.04 : sc.chapter ? 0.34 : 0.08;
      if (sc.type === 'intro') {
        tl.to(shade, { opacity: want, duration: S * 0.7, ease: 'sine.inOut' }, sc.start + S * 0.25);
        shadeNow = want;
      } else if (want !== shadeNow) {
        tl.to(shade, { opacity: want, duration: Math.min(0.8, S * 0.7), ease: 'sine.inOut' }, sc.start);
        shadeNow = want;
      }
      const wantFy = sc.focusY ?? cv.focus?.[1] ?? 0.5;
      if (sc.type !== 'intro' && wantFy !== fy) {
        tl.to(state, { fy: wantFy, duration: Math.min(0.4, S) }, sc.start);
        fy = wantFy;
      }

      if (sc.type === 'clip') {
        tl.fromTo(state, { g: sc.g0 }, { g: sc.g1, duration: S, immediateRender: false }, sc.start);
      } else if (sc.type === 'intro') {
        tl.fromTo(
          sc.el.querySelector('.wt-hero'),
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -60, duration: S * 0.5, ease: 'power2.inOut', immediateRender: false },
          sc.start + S * 0.12,
        );
      } else if (!sc.chapter) {
        // The hub: storefront hotspots (desktop) or the directory list (mobile).
        const fadeIn = Math.min(0.3, S * 0.3);
        const fadeOut = Math.min(0.25, S * 0.25);
        const items = ['.wt-hotspots', '.wt-hub-head', '.wt-hub-directory'].map((q) => sc.el.querySelector(q));
        for (const el of items) {
          tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: fadeIn, ease: 'power1.out', immediateRender: false }, sc.start);
          tl.to(el, { autoAlpha: 0, duration: fadeOut, ease: 'power1.in' }, sc.end - fadeOut);
        }
        // The arrow invites the next scroll, but stays out of the way of the hotspots.
        tl.fromTo(arrow, { autoAlpha: 0 }, { autoAlpha: 0.9, duration: S * 0.2, immediateRender: false }, sc.start + S * 0.1);
        tl.to(arrow, { autoAlpha: 0, duration: S * 0.15 }, sc.end - S * 0.2);
      } else {
        chapterTimeline(sc, mobile);
      }
    }
    // Total length is exactly the scroll budget, so timeline time maps 1:1 onto viewport heights.
    tl.set({}, {}, sum);

    st = ScrollTrigger.create({
      animation: tl,
      trigger: track,
      start: 'top top',
      end: () => `+=${sum * innerHeight}`,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => updateChapter(self.progress * sum),
      onRefresh: (self) => updateChapter(self.progress * sum),
    });
    dirty = true;
  }

  function chapterTimeline(sc, mobile) {
    const S = sc.scroll;
    const at = (f) => sc.start + S * f;
    const sheet = sc.el.querySelector('.wt-sheet');
    // Roomy screens stack the stages from the top down; small ones swap one stage for the next.
    const stack = !mobile && innerHeight >= 700;
    sheet.classList.toggle('wt-sheet--replace', !stack);
    const boxes = [...sc.el.querySelectorAll('.wt-stagebox')];
    gsap.set(boxes, { autoAlpha: stack ? 1 : 0, y: 0 });
    const panels = [...sc.el.querySelectorAll('.wt-panel')];
    const N = boxes.length;
    const lo = 0.03;
    const hi = 0.9;
    const win = (i) => [lo + ((hi - lo) * i) / N, lo + ((hi - lo) * (i + 1)) / N];
    boxes.forEach((box, i) => {
      const [f0, f1] = win(i);
      const items = stack ? [...box.querySelectorAll('.wt-panel')] : [box];
      items.forEach((el, k) => {
        tl.fromTo(
          el,
          { autoAlpha: 0, y: -32 },
          { autoAlpha: 1, y: 0, duration: S * 0.15, ease: 'power3.out', immediateRender: false },
          at(f0 + k * 0.02),
        );
      });
      if (!stack && i < N - 1) {
        tl.to(box, { autoAlpha: 0, y: 28, duration: S * 0.09, ease: 'power2.in' }, at(f1 - 0.09));
      }
    });
    // Everything leaves with the camera at the very end.
    tl.to(stack ? panels : boxes, { autoAlpha: 0, y: -18, duration: S * 0.07, ease: 'power2.in' }, at(0.93));
    // The arrow is there until the last stage is on screen.
    const lastStart = win(N - 1)[0];
    tl.fromTo(arrow, { autoAlpha: 0 }, { autoAlpha: 0.9, duration: S * 0.1, immediateRender: false }, at(0.05));
    tl.to(arrow, { autoAlpha: 0, duration: S * 0.08 }, at(N > 1 ? lastStart + 0.1 : 0.4));
    // Count the KPI tiles up while their panel arrives.
    for (const el of sc.el.querySelectorAll('.wt-kpi-v[data-value]')) {
      const o = { v: 0 };
      const target = Number(el.dataset.value);
      tl.fromTo(
        o,
        { v: 0 },
        { v: target, duration: S * 0.16, ease: 'power2.out', immediateRender: false, onUpdate: () => formatKpi(el, o.v) },
        at(win(Math.min(1, N - 1))[0] + 0.04),
      );
    }
  }

  function updateChapter(u) {
    const sc = sceneAt(u);
    const id = sc?.chapter ?? '';
    if (id === currentChapter) return;
    currentChapter = id;
    document.body.dataset.chapter = id;
    const ch = cv.chapters.find((c) => c.id === id);
    if (mallBtn) mallBtn.dataset.goto = ch?.hub ?? hubHold;
  }

  /* ---------- smooth scroll + navigation ---------- */
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.075, smoothWheel: true, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop(); // until the first clip is loaded
  }
  gsap.ticker.add(() => {
    render();
  });
  setInterval(() => {
    release();
    pump();
  }, 400);

  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
  let veilTimer = 0;

  function goto(name, { immediate = false } = {}) {
    const fn = targets[name];
    if (!fn) return;
    const unit = fn();
    const y = Math.round(unit * innerHeight) + 1;
    const dist = Math.abs(y - scrollY());
    const far = dist > innerHeight * 1.4;
    const target = scenes.find((s) => s.start <= unit && unit < s.end);
    if (target?.type === 'clip') priority = target.g0;
    clearTimeout(veilTimer);
    const finish = () => {
      priority = null;
      veil.classList.remove('on', 'cut');
    };
    const jump = () => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
    if (immediate) {
      jump();
      finish();
      return;
    }
    if (far) {
      // A long way: fade to black, cut, and fade back once the picture there is ready, instead of
      // fast-forwarding through hundreds of frames.
      veil.classList.add('cut');
      veilTimer = setTimeout(() => {
        jump();
        ScrollTrigger.update();
        priority = state.g;
        pump();
        const started = performance.now();
        const wait = () => {
          const [clip, f] = flatLookup(Math.floor(clamp(state.g, 0, total - 1)));
          const ready = clip.state[f] === 2 || clip.state[Math.min(f + 1, clip.frames - 1)] === 2;
          if (ready || performance.now() - started > 1500) {
            dirty = true;
            requestAnimationFrame(() => requestAnimationFrame(finish));
          } else veilTimer = setTimeout(wait, 50);
        };
        wait();
      }, 380);
      return;
    }
    const duration = clamp(0.7 + 0.45 * Math.sqrt(dist / innerHeight), 0.8, 3.4);
    if (lenis) {
      lenis.scrollTo(y, { duration, easing: (t) => 1 - Math.pow(1 - t, 3), force: true, onComplete: finish });
    } else {
      gsap.to(window, { scrollTo: y, duration, ease: 'power3.out', onComplete: finish });
    }
    veilTimer = setTimeout(finish, duration * 1000 + 400);
    pump();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('[data-goto]');
    if (!a) return;
    e.preventDefault();
    const name = a.dataset.goto;
    goto(name);
    if (name !== 'walk') history.replaceState(null, '', `#${name === 'hub' ? hubHold : name}`);
  });
  arrow.addEventListener('click', () => {
    const y = scrollY() + innerHeight * 0.9;
    if (lenis) lenis.scrollTo(y, { duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3), force: true });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  });

  /* ---------- start ---------- */
  sizeCanvas();
  build();
  pump();
  onFirstProgress = (p) => {
    const pct = Math.round(p * 100);
    loader.querySelector('i').style.transform = `scaleX(${p})`;
    loader.querySelector('.wt-loader-pct').textContent = `${pct}%`;
  };

  await new Promise((resolve) => {
    const t = setTimeout(resolve, 15000);
    const check = () => {
      if (gateOpen()) {
        clearTimeout(t);
        resolve();
      } else setTimeout(check, 120);
    };
    check();
  });
  dirty = true;
  render();
  loader.classList.add('done');
  html.classList.remove('wt-loading');
  html.classList.add('wt-ready');
  setTimeout(() => loader.remove(), 900);
  lenis?.start();
  ScrollTrigger.refresh();
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash) goto(hash === hubHold ? 'hub' : hash, { immediate: true });

  // The pinned footnote (the sample / AI-generated label): tell the page how much room it takes at
  // the foot of the screen, so the "Select this portfolio" card and button sit above it.
  const note = document.querySelector('.wt-note');
  const noteRoom = () => {
    if (note) html.style.setProperty('--wt-note-h', `${Math.ceil(note.getBoundingClientRect().height) + 18}px`);
  };
  noteRoom();

  let lastW = innerWidth;
  let lastH = innerHeight;
  let resizeTimer = 0;
  addEventListener('resize', () => {
    sizeCanvas();
    noteRoom();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const newVariant = mq.matches ? 'mobile' : 'desktop';
      const changed = innerWidth !== lastW || Math.abs(innerHeight - lastH) > 150;
      if (!changed && newVariant === variant) return;
      lastW = innerWidth;
      lastH = innerHeight;
      if (newVariant !== variant) {
        variant = newVariant;
        for (const c of clips) {
          c.imgs.fill(undefined);
          c.state.fill(0);
        }
        gateDone = gateTotal; // no loader the second time round
      }
      build();
      ScrollTrigger.refresh();
      pump();
    }, 150);
  });

  if (location.search.includes('wtdebug')) window.__wt = { scenes, state, goto, clips, sum, lenis, tl: () => tl };
}
