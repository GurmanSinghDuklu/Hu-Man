import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { startServer } from './serve.mjs';

const PORT = 4332;
const SITE_URL = `http://localhost:${PORT}/`;
const PAGES = [
  '',
  'services/',
  'pricing/',
  'about/',
  'how-we-build/',
  'business-websites/',
  'agentic-ai-ready/',
  'web-design-leeds/',
  'web-design-manchester/',
  'guides/',
  'guides/website-cost-leeds/',
  'guides/squarespace-or-custom-website/',
  'guides/get-recommended-by-google-and-chatgpt/',
  'guides/move-website-without-losing-rankings/',
  'guides/ai-enquiry-assistant-small-business/',
  'work/essence/',
  'work/the-calculator-app/',
  'free-ai-check/',
  'portfolio/',
  'brand/',
  'contact/',
  'thanks/',
  'start/',
  'privacy/',
  'cookies/',
  'terms/',
  'user-agreement/',
  'login/',
  'account/setup/',
  '404.html',
];

const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

async function run() {
  const server = await startServer(distDir, PORT);

  try {
    const browser = await chromium.launch();
    try {
      // bypassCSP lets the scan add its no-transitions style; the site's own policy is unchanged.
      const context = await browser.newContext({ bypassCSP: true });
      const page = await context.newPage();
      for (const path of PAGES) {
        // 'load', not 'networkidle': /start/ streams a long video, so the network never goes quiet.
        await page.goto(SITE_URL + path, { waitUntil: 'load' });
        await page.waitForTimeout(800);
        // /contact/'s falling-tiles intro: scan the page it leaves behind, not the cover.
        await page.waitForFunction(() => !document.querySelector('[data-intro]'), null, {
          timeout: 15000,
        });
        // Scroll-reveal content starts at opacity 0 and axe skips invisible
        // elements, so force every reveal on before scanning. Transitions go first, so staggered
        // reveals (up to ~1.6 s) are measured finished, not half faded.
        await page.addStyleTag({
          content: '*,*::before,*::after{transition:none!important;transition-delay:0s!important}',
        });
        await page.evaluate(() =>
          document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in')),
        );
        await page.waitForTimeout(1000);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
          .analyze();

        const label = `/${path}`;
        if (results.violations.length === 0) {
          console.log(`axe ${label}: 0 violations`);
        } else {
          console.error(`axe ${label}: ${results.violations.length} violation(s)`);
          for (const v of results.violations) {
            console.error(`\n[${v.impact}] ${v.id}: ${v.help}`);
            for (const node of v.nodes) {
              console.error(`  - ${node.target.join(', ')}`);
            }
          }
          process.exitCode = 1;
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
