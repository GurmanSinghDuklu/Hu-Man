/**
 * The home hero's globe (2026-12-04): the continents as dots on a slowly turning Earth, behind the
 * fingerprint head, which stays still in front ("a human, all around the world"). Canvas 2D, no
 * library. The sea is the lens's own flowing brand gradient (CSS); this only draws the land.
 *
 * Land: 9,000 points spread evenly over a sphere (a Fibonacci lattice), one bit each for land or
 * sea, from Natural Earth's 1:110m land outline (public domain). The same formula places the points
 * here, so the map costs 1.5 kB.
 *
 * Turns once every 40 s with the Earth's tilt, starting with the UK in view (we're in Leeds). Runs
 * only while on screen and the tab is visible; under reduced motion it draws one still frame.
 */
const MASK =
  'AAAAAAAJASEhJIWEhIAUEHAAJkLIABgZAAdi7MjMHJlpMfNs7pXNt732Nv/+zt9ff3vve+3t/P+dtbv2Vv7+ytv5eytr9+2t/J2VkfN3Ul7OyEm5Oyk7Z+S03J2QnzN3UnbOyMmZOTE/5+bk3JyQ23Nzen5Ozc25OTk35+b03Jyek3Nzek5Ozc25OTUnp+b23Jyak3Nzak5Ozcm4GTU3p2ZUnJyak3Ezak5OzYg4GT2n52bUnIyaUTEyYk5PzKg4GTGn5uTEnJyYUzFyYkZNyIkYOTGn5sTknJyQUzFiYkZNyMkZOSUjZsTUjJiQ0TNiakZPiKgZMSGjJ8TUjJ6QUTNiSkZNyKkZNSWjJsSUnJqSU3NiSk5NiSk5NSWnpMSUnJKSU1NKSk5BiSkpJSWjpJSUnJISU1FKSk5BqSkpJSWioJQUnJJSU1BKCk5JKSkoJSWjpJQUnJJSQVJKCkxJKSkgJYWChJQUmJJCU0FqCgwJKSkgJYWCgJRUGBJSQUBqKg8JqSkgJIWCgNQUEBJSUUBICgkBqSkgFIWAgNAUFoJSQkAoCgkBqSkgFIWEgFAUEgJSQkAoCgkBKSggBIWEgJAUFgJSQEEoCgkBIaEgBLSEghBQEgJCQkEoKAkFIaEgFLSEghBQFgpSUkEIKAkFIaAgBJSEghBQEApKUEEAKElFBaAgBBSEggBQEIoKUEEAKEgFBaAgEBWAggBQEIoKUEEgKkAFBaAgEBWgogBUAIoKQEEgKkAFBaAAFBWggkJUAAoKQEEgKkJFBaAAFBShgkJUAI6KQAEhKgJFxaCAFBShAmJQQAqKQAExKAAFxaCAFBShAmJQQAqKUAEhKAAFhKiAFBSAAmJQAAqKQAEpKAAFhKCAFBSAAkJQAAoKQAEpKAAFhKAAFBSBAkJQAAoKQBEoKAAFhKAIFBSBIlJQAIoIQFEoKABFhKAAFBWBolBQAIoMQBEoKgJFJaAIFBmBolBQBIoIQBEoIgJFIaAIFBGBIlBEBIoKQBEoIgJHoagIFBGhIlBEBIoCUBEoIgJFoIgIFAWhIlAEBIqCUBEoAkJFoAgIFAEhIlAEBIrAEREoAkJFoAgIFAEhIlAEBIpAERAoAkJEoAgIFAEjIlAEhIpAERAoAkJEoAgIFAEiIFAAhIhAERAoAERAoAAIEAACIEAAhIAAARAgAARAgAAIAAACIEAACAAAARAAAARAgAAQAAACAQAACAAAAQAAAAQAAAAQAAAAIAAACAQAACAAAAQAAAAQCAAAAAAACAAAACAQAAAAAAAQAAAAQAAACAAAACAAAAAAAAAQAAAAQAAAAAAAACAAAAAAAAAAAAACQAAAAAAAACAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAABACQgBAQUgJCSkjJKSkhJaWkdJSW1tJSWnpPT+n5PT/v5/X8vt/f8/N/fv/v7///';
const N = 9000;
const TURN_SECONDS = 40;
const TILT = (23.4 * Math.PI) / 180;
const START_LON = 1.55; // Leeds is at 1.55 W: start with it facing us

/** Unit vectors of the land points (x east at lon 0, y north, z towards us at lon 0). */
function landPoints(): Float32Array {
  const bytes = Uint8Array.from(atob(MASK), (c) => c.charCodeAt(0));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const out: number[] = [];
  for (let i = 0; i < N; i++) {
    if (!(bytes[i >> 3] & (1 << (i & 7)))) continue;
    const y = 1 - ((i + 0.5) / N) * 2;
    const r = Math.sqrt(1 - y * y);
    const lon = ((i * golden) % (2 * Math.PI)) - Math.PI;
    // lon 0 faces the viewer (+z); east is +x.
    out.push(r * Math.sin(lon), y, r * Math.cos(lon));
  }
  return Float32Array.from(out);
}

const LEEDS = (() => {
  const lat = (53.8 * Math.PI) / 180;
  const lon = (-1.55 * Math.PI) / 180;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
})();

/** Resolves on the first pointer move, tap, scroll, wheel or key press. */
function firstInteraction(): Promise<void> {
  return new Promise((resolve) => {
    const events = ['pointermove', 'pointerdown', 'scroll', 'wheel', 'keydown', 'touchstart'];
    const go = () => {
      events.forEach((e) => removeEventListener(e, go, true));
      resolve();
    };
    events.forEach((e) => addEventListener(e, go, { capture: true, passive: true }));
  });
}

export async function initGlobe(lens: HTMLElement) {
  const canvas = lens.querySelector<HTMLCanvasElement>('canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const pts = landPoints();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let size = 0;
  let dpr = 1;

  function resize() {
    const box = lens.getBoundingClientRect().width;
    dpr = Math.min(devicePixelRatio || 1, 2);
    size = box;
    canvas!.width = Math.round(box * dpr);
    canvas!.height = Math.round(box * dpr);
  }

  // Front dots get brighter towards the middle; back dots show faintly through, like glass.
  const FRONT = ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.85)'];
  const BACK = 'rgba(255,255,255,0.1)';

  function draw(angle: number) {
    const c = ctx!;
    const w = canvas!.width;
    const R = (w / 2) * 0.94;
    const cx = w / 2;
    const cy = w / 2;
    const dot = Math.max(1, size / 260) * dpr;
    c.clearRect(0, 0, w, w);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const ct = Math.cos(TILT);
    const st = Math.sin(TILT);
    const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
    const back = new Path2D();
    for (let i = 0; i < pts.length; i += 3) {
      // Spin about the north pole, then tilt the axis towards the viewer's right.
      const x0 = pts[i] * ca + pts[i + 2] * sa;
      const z0 = -pts[i] * sa + pts[i + 2] * ca;
      const y0 = pts[i + 1];
      const x = x0 * ct - y0 * st;
      const y = x0 * st + y0 * ct;
      const px = cx + x * R;
      const py = cy - y * R;
      if (z0 < 0) {
        back.moveTo(px + dot * 0.6, py);
        back.arc(px, py, dot * 0.6, 0, Math.PI * 2);
        continue;
      }
      // Dots near the rim are smaller and fainter: that is what makes it read as a sphere.
      const r = dot * (0.55 + 0.45 * z0);
      const b = z0 > 0.66 ? 2 : z0 > 0.33 ? 1 : 0;
      buckets[b].moveTo(px + r, py);
      buckets[b].arc(px, py, r, 0, Math.PI * 2);
    }
    c.fillStyle = BACK;
    c.fill(back);
    buckets.forEach((p, k) => {
      c.fillStyle = FRONT[k];
      c.fill(p);
    });
    // Leeds: a small marker, when it is on our side of the world.
    const lx0 = LEEDS[0] * ca + LEEDS[2] * sa;
    const lz0 = -LEEDS[0] * sa + LEEDS[2] * ca;
    if (lz0 > 0.15) {
      const lx = lx0 * ct - LEEDS[1] * st;
      const ly = lx0 * st + LEEDS[1] * ct;
      c.beginPath();
      c.arc(cx + lx * R, cy - ly * R, dot * 2.2, 0, Math.PI * 2);
      c.fillStyle = '#39ff14';
      c.fill();
    }
  }

  // Angle 0 shows lon 0; turn so Leeds (1.55 W) faces us.
  let current = (START_LON * Math.PI) / 180;
  resize();
  draw(current);
  new ResizeObserver(() => {
    resize();
    draw(current);
  }).observe(lens);

  if (reduced) return;
  // Turning starts on the visitor's first interaction, like the site's shaders: starting it while
  // the page loads cost Lighthouse ~20 points on a slow phone (a long task at first paint).
  await firstInteraction();
  let visible = false;
  let raf = 0;
  let last = 0;
  const tick = (t: number) => {
    if (last) current += ((t - last) / 1000) * ((2 * Math.PI) / TURN_SECONDS);
    last = t;
    draw(current);
    raf = requestAnimationFrame(tick);
  };
  const run = () => {
    const on = visible && !document.hidden;
    if (on && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(lens);
  document.addEventListener('visibilitychange', run);
}
