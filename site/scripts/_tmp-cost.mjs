import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
await startServer('dist', 4811);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 412, height: 823 } });
const cdp = await p.context().newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await p.goto('http://localhost:4811/', { waitUntil: 'load' });
await p.waitForTimeout(4000);
const r = await p.evaluate(() => new Promise((res) => {
  const long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
  const gaps = []; let last = performance.now(); let n = 0;
  const f = (t) => { gaps.push(t - last); last = t; if (++n < 120) requestAnimationFrame(f); else res({ long, avg: Math.round(gaps.reduce((a, b) => a + b) / gaps.length), max: Math.round(Math.max(...gaps)) }); };
  requestAnimationFrame(f);
}));
console.log('4x CPU, software canvas, globe running:', JSON.stringify(r));
await b.close(); process.exit(0);
