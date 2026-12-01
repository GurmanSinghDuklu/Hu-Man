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

const ARROW =
  '<svg viewBox="0 0 24 44" width="24" height="44" aria-hidden="true" focusable="false"><path d="M12 2v36M3 29l9 10 9-10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function chapterHtml(cv, ch, scene) {
  const ui = cv.ui;
  const hubName = ch.hub ?? cv.hubHold ?? 'hub';
  const has = (k) => Array.isArray(ch[k]) && ch[k].length > 0;
  const projects = (ch.projects ?? [])
    .map(
      (p) =>
        `<li><strong>${esc(p.name)}</strong>${p.note ? `<span>${esc(p.note)}</span>` : ''}</li>`,
    )
    .join('');
  const back = `<a class="wt-back" href="#${esc(hubName)}" data-goto="${esc(hubName)}"><span aria-hidden="true">&larr;</span> ${esc(ui.backToMall)}</a>`;
  const skills = has('skills')
    ? `<h3 class="wt-eyebrow">${has('kpis') ? 'Skills' : 'In short'}</h3><ul class="wt-chips">${ch.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`
    : '';
  // Stage 1 = who and what; stage 2 = numbers and skills; stage 3 = projects. Blocks that a
  // chapter does not have are left out and the stages that remain are spread over its scroll.
  const kpis = has('kpis')
    ? `<div class="wt-panel wt-panel--kpis"><h3 class="wt-eyebrow">In numbers</h3><ul class="wt-kpis">${ch.kpis.map(kpiHtml).join('')}</ul>${skills}</div>`
    : skills
      ? `<div class="wt-panel wt-panel--kpis wt-panel--skills">${skills}</div>`
      : '';
  const proj = has('projects')
    ? `<div class="wt-panel wt-panel--projects"><h3 class="wt-eyebrow">Selected projects</h3><ul class="wt-projects">${projects}</ul>${back}</div>`
    : '';
  const backPanel = proj ? '' : `<div class="wt-panel wt-panel--back">${back}</div>`;
  const stage = (n, html) => (html.trim() ? `<div class="wt-stagebox" data-stage="${n}">${html}</div>` : '');
  return `
<section class="wt-scene wt-hold wt-chapter" id="${esc(ch.id)}" data-kind="hold" data-scene="${scene.index}" data-hold="${esc(scene.hold)}" data-chapter="${esc(ch.id)}" data-hub="${esc(hubName)}" data-scroll="${scene.scroll}" aria-labelledby="${esc(ch.id)}-h">
  <div class="wt-layer">
    <div class="wt-sheet">
      ${stage(
        1,
        `<article class="wt-panel wt-panel--role">
        <p class="wt-eyebrow">${esc(ch.years)} <span aria-hidden="true">&middot;</span> ${esc(ch.location)}</p>
        <h2 id="${esc(ch.id)}-h">${esc(ch.brand)}</h2>
        <p class="wt-role">${esc(ch.role)}</p>
        <p>${esc(ch.summary)}</p>
      </article>
      <div class="wt-panel wt-panel--highlights">
        <h3 class="wt-eyebrow">Highlights</h3>
        <ul class="wt-list">${ch.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      </div>`,
      )}
      ${stage(2, kpis + (kpis ? backPanel : ''))}
      ${stage(kpis ? 3 : 2, proj + (kpis ? '' : backPanel))}
    </div>
  </div>
</section>`;
}

function directoryList(chapters, cls) {
  return `<ol class="${cls}">${chapters
    .map(
      (ch, i) =>
        `<li><a href="#${esc(ch.id)}" data-goto="${esc(ch.id)}" aria-label="${esc(`${ch.brand}, ${ch.years}. Go to this store.`)}"><span class="wt-dir-n" aria-hidden="true">${i + 1}</span><span class="wt-dir-b">${esc(ch.brand)}</span><span class="wt-dir-y">${esc(ch.years)}</span></a></li>`,
    )
    .join('')}</ol>`;
}

function hubHtml(cv, scene) {
  const ui = cv.ui;
  const name = scene.hold;
  const text = cv.hubs?.[name] ?? { title: ui.hubTitle, hint: ui.hubHint };
  const here = cv.chapters.filter((c) => (c.hub ?? cv.hubHold ?? 'hub') === name);
  const hotspots = here
    .map(
      (ch) =>
        `<button type="button" class="wt-hotspot" data-goto="${esc(ch.id)}" data-x="${ch.hotspot.x}" data-y="${ch.hotspot.y}" data-w="${ch.hotspot.w}" data-h="${ch.hotspot.h}" aria-label="${esc(`${ch.brand}, ${ch.years}. Walk into this one.`)}"><span class="wt-hotspot-tag"><b>${esc(ch.brand)}</b><i>${esc(ch.years)}</i></span></button>`,
    )
    .join('');
  return `
<section class="wt-scene wt-hold wt-hub" id="${esc(name)}" data-kind="hold" data-scene="${scene.index}" data-hold="${esc(name)}" data-chapter="" data-scroll="${scene.scroll}" aria-labelledby="${esc(name)}-h">
  <div class="wt-layer">
    <div class="wt-hub-head">
      <h2 id="${esc(name)}-h">${esc(text.title)}</h2>
      <p>${esc(text.hint)}</p>
    </div>
    <div class="wt-hotspots">${hotspots}</div>
    <nav class="wt-hub-directory" aria-label="${esc(text.title)}">
      <h3 class="wt-eyebrow">${esc(text.title)}</h3>
      ${directoryList(here, 'wt-dir-list')}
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
        <a class="wt-cue" href="#${esc(cv.hubHold ?? 'hub')}" data-goto="walk" aria-label="${esc(cv.ui.scrollCue)}">${ARROW}</a>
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
<a class="wt-mall" href="#${esc(cv.hubHold ?? 'hub')}" data-goto="hub">${esc(ui.mallButton ?? ui.backToMall)}</a>
<footer class="wt-foot">
  <a class="wt-credit" href="https://humansoftwareagency.com/">HU/MAN</a>
  <p class="wt-note">${esc(ui.footerNote)}</p>
</footer>`;
  return { main, furniture };
}
