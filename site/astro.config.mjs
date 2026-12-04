import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { productionUrl } from './src/config/domain.ts';
import { lastModified, pageFile } from './src/lib/lastModified.ts';
import aiReadable from './src/integrations/ai-readable.mjs';
import workerManifest from './src/integrations/worker-manifest.mjs';
import devFolderIndex from './src/integrations/dev-folder-index.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/** CSP hash of a script that a page inlines verbatim (`<script is:inline set:html={…}>`). */
const inlineHash = (file) =>
  `sha256-${createHash('sha256')
    .update(readFileSync(new URL(file, import.meta.url), 'utf8'))
    .digest('base64')}`;

const base = process.env.SITE_BASE ?? '/';

/** "https://…/about/" -> "about", "https://…/" -> "index" (the page's key, with any base removed). */
function pageKeyFor(url) {
  const path = new URL(url).pathname.slice(base.replace(/\/$/, '').length).replace(/^\/|\/$/g, '');
  return path || 'index';
}

export default defineConfig({
  // Preview builds (GitHub Pages) override both via SITE_URL and SITE_BASE.
  site: process.env.SITE_URL ?? productionUrl,
  base,
  // Every page is a folder (/about/), so links, canonicals and the sitemap all end in a slash.
  trailingSlash: 'always',
  output: 'static',
  // Dev server only (builds are unaffected; the user approved this on 2026-12-04): Vite 8.3 refuses
  // to serve any file whose path contains ':' (a Windows safeguard), and this project lives in
  // "Hu:Man", so under npm run dev every font, image, style and script failed. No allow list gets
  // past that check, so it is off for the dev server, which still listens on this machine only and
  // keeps Vite's CORS limits. If the folder is renamed without the ':', delete this block.
  vite: {
    server: { fs: { strict: false } },
  },
  compressHTML: true,
  // No code blocks on the site; Shiki's inline styles would also clash with the CSP.
  markdown: { syntaxHighlight: false },
  // Inline the (small) CSS so first paint doesn't wait on stylesheet requests.
  build: { inlineStylesheets: 'always' },
  security: {
    // A Content-Security-Policy <meta> on every page: Astro hashes each inline script and style,
    // so nothing else can run. Style attributes (the layout's --vars) are allowed on their own.
    // Headers that a <meta> can't carry (frame-ancestors, HSTS...) are in public/_headers.
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self'",
        "media-src 'self' blob:",
        // /portfolio's live wall frames the concept pages (same origin only).
        "frame-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self' mailto:",
        'upgrade-insecure-requests',
      ],
      // Astro hashes the scripts it bundles, not is:inline ones: those are hashed here from their files.
      scriptDirective: {
        hashes: [
          inlineHash('./src/scripts/inline/js-class.js'),
          inlineHash('./src/scripts/inline/contact-intro-gate.js'),
        ],
      },
      styleDirective: {
        resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }],
        // The one <style> Paper Shaders inserts (its canvas defaults, @paper-design/shaders
        // 0.0.81). Pinned version, so the hash is stable; `npm run motion-check` reports a CSP
        // console error if an upgrade changes it.
        hashes: ['sha256-bcX2M6hOeEgeI9Ttj3KtXWZuoRsKenyQAlXswSnLakA='],
      },
    },
  },
  integrations: [
    sitemap({
      // Noindex pages (404, the form's thank-you page) stay out.
      // The client area (login, account, admin) is never in the sitemap either.
      filter: (page) =>
        !/\/(404|thanks)\/?$/.test(page) &&
        !/\/(login|account|admin|auth)\//.test(page) &&
        !/\/portfolio\/start\/?$/.test(page) &&
        !/\/get-started\/?$/.test(page),
      serialize(item) {
        const lastmod = lastModified(pageFile(pageKeyFor(item.url)));
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
    // After the sitemap: Markdown copies of every page, full llms-full.txt, image sitemap.
    aiReadable(),
    // After that: the pages, fonts and headers the Worker needs (worker/pages.json).
    workerManifest({ base }),
    // Dev only: /concepts/<slug>/ serves its index.html, as every real host does.
    devFolderIndex(),
  ],
});
