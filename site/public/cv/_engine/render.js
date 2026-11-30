/**
 * Walkthrough CV: turns cv.json (+ the frames manifest) into the page's HTML.
 *
 * Pure functions, no DOM: the same module runs in Node (scripts/walkthrough/prerender.mjs writes
 * the result into index.html so the text is in the HTML for search engines and for visitors without
 * JavaScript) and in the browser (walkthrough.js uses it only if the page was not prerendered).
 *
 * The markup is the "plain stacked" reading version. walkthrough.css turns it into the scroll-driven
 * walk when the engine adds `wt-active` to <html>.
 */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

const attr = (name, value) => (value === undefined || value === null ? '' : ` ${name}="${esc(value)}"`);

/** The scenes whose clip (if any) is present in the manifest, each with its index in cv.scenes. */
export function activeScenes(cv, manifest) {
  const have = new Set((manifest?.clips ?? []).map((c) => c.id));
  return cv.scenes
    .map((s, index) => ({ ...s, index }))
    .filter((s) => !s.clip || have.has(s.clip));
}

function kpiHtml(k) {
  if (k.value === undefined)
    return `<li class="wt-kpi"><span class="wt-kpi-v">${esc(k.text)}</span><span class="wt-kpi-l">${esc(k.label)}</span></li>`;
  const decimals = k.decimals ?? 0;
  const shown = `${k.prefix ?? ''}${Number(k.value).toFixed(decimals)}${k.suffix ?? ''}`;
  return `<li class="wt-kpi"><span class="wt-kpi-v" data-value="${esc(k.value)}" data-decimals="${decimals}"${attr('data-prefix', k.prefix)}${attr('data-suffix', k.suffix)}>${esc(shown)}</span><span class="wt-kpi-l">${esc(k.label)}</span></li>`;
}

function chapterHtml(cv, ch, scene) {
  const ui = cv.ui;
  const projects = (ch.projects ?? [])
    .map(
      (p) =>
        `<li><strong>${esc(p.name)}</strong>${p.note ? `<span>${esc(p.note)}</span>` : ''}</li>`,
    )
    .join('');
  return `
<section class="wt-scene wt-hold wt-chapter" id="${esc(ch.id)}" data-kind="hold" data-scene="${scene.index}" data-hold="${esc(scene.hold)}" data-chapter="${esc(ch.id)}" data-scroll="${scene.scroll}" aria-labelledby="${esc(ch.id)}-h">
  <div class="wt-layer">
    <article class="wt-panel wt-panel--role" data-side="left">
      <p class="wt-eyebrow">${esc(ch.years)} <span aria-hidden="true">&middot;</span> ${esc(ch.location)}</p>
      <h2 id="${esc(ch.id)}-h">${esc(ch.brand)}</h2>
      <p class="wt-role">${esc(ch.role)}</p>
      <p>${esc(ch.summary)}</p>
    </article>
    <div class="wt-panel wt-panel--highlights" data-side="right">
      <h3 class="wt-eyebrow">Highlights</h3>
      <ul class="wt-list">${ch.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    </div>
    <div class="wt-panel wt-panel--kpis" data-side="left">
      <h3 class="wt-eyebrow">In numbers</h3>
      <ul class="wt-kpis">${ch.kpis.map(kpiHtml).join('')}</ul>
      <h3 class="wt-eyebrow">Skills</h3>
      <ul class="wt-chips">${ch.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>
    <div class="wt-panel wt-panel--projects" data-side="right">
      <h3 class="wt-eyebrow">Selected projects</h3>
      <ul class="wt-projects">${projects}</ul>
      <a class="wt-back" href="#${esc(cv.hubHold ?? 'hub')}" data-goto="hub"><span aria-hidden="true">&larr;</span> ${esc(ui.backToMall)}</a>
    </div>
  </div>
</section>`;
}

function directoryList(cv, cls) {
  return `<ol class="${cls}">${cv.chapters
    .map(
      (ch, i) =>
        `<li><a href="#${esc(ch.id)}" data-goto="${esc(ch.id)}" aria-label="${esc(`${ch.brand}, ${ch.years}. Go to this store.`)}"><span class="wt-dir-n" aria-hidden="true">${i + 1}</span><span class="wt-dir-b">${esc(ch.brand)}</span><span class="wt-dir-y">${esc(ch.years)}</span></a></li>`,
    )
    .join('')}</ol>`;
}

function hubHtml(cv, scene) {
  const ui = cv.ui;
  const hotspots = cv.chapters
    .map(
      (ch) =>
        `<button type="button" class="wt-hotspot" data-goto="${esc(ch.id)}" data-x="${ch.hotspot.x}" data-y="${ch.hotspot.y}" data-w="${ch.hotspot.w}" data-h="${ch.hotspot.h}" aria-label="${esc(`${ch.brand}, ${ch.years}. Walk into this store.`)}"><span class="wt-hotspot-tag"><b>${esc(ch.brand)}</b><i>${esc(ch.years)}</i></span></button>`,
    )
    .join('');
  return `
<section class="wt-scene wt-hold wt-hub" id="${esc(scene.hold)}" data-kind="hold" data-scene="${scene.index}" data-hold="${esc(scene.hold)}" data-chapter="" data-scroll="${scene.scroll}" aria-labelledby="wt-hub-h">
  <div class="wt-layer">
    <div class="wt-hub-head">
      <h2 id="wt-hub-h">${esc(ui.hubTitle)}</h2>
      <p>${esc(ui.hubHint)}</p>
    </div>
    <div class="wt-hotspots">${hotspots}</div>
    <nav class="wt-hub-directory" aria-label="${esc(ui.directoryTitle)}">
      <h3 class="wt-eyebrow">${esc(ui.directoryTitle)}</h3>
      ${directoryList(cv, 'wt-dir-list')}
    </nav>
  </div>
</section>`;
}

function introHtml(cv, scene) {
  const p = cv.person;
  return `
<section class="wt-scene wt-intro" id="top" data-kind="intro" data-scene="${scene.index}" data-scroll="${scene.scroll}" aria-labelledby="wt-name">
  <div class="wt-layer">
    <header class="wt-hero">
      <img class="wt-portrait" src="${esc(p.portrait)}" alt="${esc(p.portraitAlt ?? p.name)}" width="400" height="500">
      <div class="wt-hero-text">
        <p class="wt-eyebrow">Walkthrough CV</p>
        <h1 id="wt-name">${esc(p.name)}</h1>
        <p class="wt-title">${esc(p.title)} <span aria-hidden="true">&middot;</span> ${esc(p.location)}</p>
        <p class="wt-oneliner">${esc(p.oneLiner)}</p>
        <a class="wt-cue" href="#${esc(cv.hubHold ?? 'hub')}" data-goto="walk"><span>${esc(cv.ui.scrollCue)}</span><i aria-hidden="true"></i></a>
      </div>
    </header>
  </div>
</section>`;
}

function clipHtml(cv, scene, manifest) {
  const clip = manifest.clips.find((c) => c.id === scene.clip);
  const w = clip.width ?? 1280;
  const h = clip.height ?? 720;
  return `
<section class="wt-scene wt-clip" data-kind="clip" data-scene="${scene.index}" data-clip="${esc(scene.clip)}" data-chapter="${esc(scene.chapter ?? '')}" data-scroll="${scene.scroll}" aria-hidden="true">
  <figure class="wt-still"><img src="${esc(clip.desktop)}0001.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></figure>
</section>`;
}

function outroHtml(cv) {
  const edu = cv.education
    .map((e) => `<li><strong>${esc(e.name)}</strong><span>${esc(e.place)}, ${esc(e.year)}</span></li>`)
    .join('');
  const certs = cv.certs.map((c) => `<li>${esc(c)}</li>`).join('');
  const links = [
    `<li><a href="mailto:${esc(cv.contact.email)}">${esc(cv.contact.email)}</a></li>`,
    ...cv.contact.links.map(
      (l) => `<li><a href="${esc(l.href)}" rel="noopener">${esc(l.label)}</a></li>`,
    ),
  ].join('');
  return `
<section class="wt-outro" id="contact" aria-labelledby="wt-outro-h">
  <div class="wt-outro-inner">
    <div class="wt-panel wt-panel--static">
      <p class="wt-eyebrow">The whole mall</p>
      <h2 id="wt-outro-h">Skills overview</h2>
      <ul class="wt-chips">${cv.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>
    <div class="wt-panel wt-panel--static">
      <h2 class="wt-h3">Education &amp; certifications</h2>
      <ul class="wt-projects">${edu}</ul>
      <ul class="wt-list">${certs}</ul>
    </div>
    <div class="wt-panel wt-panel--static">
      <h2 class="wt-h3">Get in touch</h2>
      <ul class="wt-links">${links}</ul>
    </div>
    <aside class="wt-panel wt-panel--static wt-cta" aria-labelledby="wt-cta-h">
      <p class="wt-eyebrow">HU/MAN</p>
      <h2 id="wt-cta-h">${esc(cv.cta.heading)} <em>&mdash; HU/MAN</em></h2>
      <p>${esc(cv.cta.body)}</p>
      <a class="wt-btn" href="${esc(cv.cta.href)}">${esc(cv.cta.label)}</a>
    </aside>
  </div>
</section>`;
}

/** The whole <main> contents plus the fixed furniture (directory panel, credit, sample note). */
export function renderContent(cv, manifest) {
  const scenes = activeScenes(cv, manifest);
  const byId = Object.fromEntries(cv.chapters.map((c) => [c.id, c]));
  // A clip played twice (forward, then in reverse) and a hold that comes back (the hub) are
  // rendered once; the engine reuses the same elements for every scene that names them.
  const seen = new Set();
  const track = scenes
    .filter((s) => {
      if (s.outro) return false;
      const key = s.intro ? 'intro' : s.clip ? `clip:${s.clip}` : `hold:${s.hold}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((s) => {
      if (s.intro) return introHtml(cv, s);
      if (s.clip) return clipHtml(cv, s, manifest);
      if (s.chapter) return chapterHtml(cv, byId[s.chapter], s);
      return hubHtml(cv, s);
    })
    .join('');
  const ui = cv.ui;
  const main = `<div class="wt-track">${track}
<div class="wt-pad" aria-hidden="true"></div></div>${scenes.some((s) => s.outro) ? outroHtml(cv) : ''}`;
  const furniture = `
<div class="wt-dir">
  <button type="button" class="wt-dir-toggle" aria-expanded="false" aria-controls="wt-dir-panel">${esc(ui.directoryButton)}</button>
  <nav class="wt-dir-panel" id="wt-dir-panel" aria-label="${esc(ui.directoryTitle)}" hidden>
    <h2 class="wt-eyebrow">${esc(ui.directoryTitle)}</h2>
    ${directoryList(cv, 'wt-dir-list')}
  </nav>
</div>
<footer class="wt-foot">
  <a class="wt-credit" href="https://humansoftwareagency.com/">HU/MAN</a>
  <p class="wt-note">${esc(ui.footerNote)}</p>
</footer>`;
  return { main, furniture };
}
