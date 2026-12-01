# Walkthrough CVs (`/cv/`)

A reusable scroll-driven "walk through a place" portfolio. One fixed canvas plays pre-rendered video
frames as you scroll; content panels slide over them. Static, no build step per client.

## Layout

```
public/cv/
  _engine/            shared by every client (do not copy per client)
    walkthrough.js    the engine (ES module)      walkthrough.css  styles
    render.js         cv.json -> HTML (used by prerender and as a no-prerender fallback)
    vendor/           gsap, ScrollTrigger, ScrollToPlugin 3.15.0, lenis 1.3.26 (self-hosted)
    fonts/            Montserrat (variable) + Newsreader italic, latin subsets
  <client>/
    index.html        thin page: head/meta + prerendered body + the engine script tag
    cv.json           all content + the scene list
    portrait.webp     hero image
    frames/manifest.json, frames/<clip-id>/d/0001.webp ..., frames/<clip-id>/m/...
scripts/walkthrough/  build-frames.mjs, prerender.mjs, make-dummy-clips.mjs
```

Standalone like `/print`: own CSP block in `public/_headers`, `isCv` in `scripts/seo-check.mjs`,
ignored by eslint and prettier. Unlike `/print` the pages are indexable (`index,follow`, canonical).

## Add a client

1. Copy `sofia-marchetti/` to `public/cv/<client>/`; edit `cv.json`, the `<title>`, description, canonical and og tags in `index.html`, and replace `portrait.webp`.
2. Make the clips (mp4, any aspect; square works), named in walk order: `01-atrium-to-hub.mp4`, `02-<store>.mp4`, ...
3. `node scripts/walkthrough/build-frames.mjs <clips-dir> public/cv/<client>/frames`
4. `node scripts/walkthrough/prerender.mjs public/cv/<client>` (writes the text into `index.html`; rerun after every `cv.json` or manifest change).
5. `npm run build` (runs the SEO check for the page). Preview locally: serve `public/` and open `/cv/<client>/`. Add `?wtdebug` to expose `window.__wt`.

No clips yet? `node scripts/walkthrough/make-dummy-clips.mjs public/cv/<client>/cv.json /tmp/dummy` makes placeholders for every clip named in `scenes`.

## build-frames

`build-frames.mjs <clips-dir> <frames-dir> [--fps 12] [--desktop-width 1280] [--mobile-width 720] [--quality 72] [--only <clip-id>]`
Needs ffmpeg and ffprobe. Writes `<id>/d/` (desktop) and `<id>/m/` (mobile) WebP sequences plus
`manifest.json` `{clips:[{id, frames, fps, width, height, desktop, mobile}]}` (paths are relative to the
page). Frames are never upscaled. Warns above 700 frames (the SEO check fails above 700). `--only`
rebuilds one clip and keeps the others in the manifest.

## cv.json

| Field | Meaning |
| --- | --- |
| `person` | `name`, `title`, `location`, `oneLiner`, `portrait` (path), `portraitAlt` |
| `ui` | Texts: `scrollCue`, `loaderLabel`, `directoryTitle`, `directoryButton`, `hubTitle`, `hubHint`, `backToMall`, `footerNote` (the fixed sample note) |
| `hubHold` | id of the hub hold (default `"hub"`); target of "Back to the mall" |
| `focus` | `[x, y]` 0-1, which part of the frame stays visible when it is cropped to the screen (default `[0.5, 0.5]`; sample uses `[0.5, 0.45]`) |
| `chapters[]` | `id`, `brand`, `role`, `years`, `location`, `summary`, `highlights[]`, `kpis[]`, `skills[]`, `projects[]`, `hotspot` |
| `chapters[].kpis[]` | `{value, prefix?, suffix?, decimals?, label}` counts up; or `{text, label}` for a word instead of a number |
| `chapters[].projects[]` | `{name, note}` |
| `chapters[].hotspot` | `{x, y, w, h}` in percent (see below) |
| `scenes[]` | The walk, in order (see below) |
| `skills[]`, `education[]` (`{name, place, year}`), `certs[]` | Outro |
| `contact` | `email`, `links[]` (`{label, href}`) |
| `cta` | `heading`, `body`, `label`, `href` (the HU/MAN card) |

### scenes

| Scene | Fields |
| --- | --- |
| `{intro:true, scroll}` | Hero over the first frame of the first clip. |
| `{clip, scroll, chapter, from?, to?, reverse?, focusY?, optional?}` | Plays a clip as you scroll. `scroll` is in viewport heights. `from`/`to` (0-1) play part of a clip, so a clip can be split and a rough section given a short scroll range (clip 01 does this around its escalator cut). `reverse:true` plays it backwards (walking back out). `focusY` overrides `focus[1]` from this scene on. `optional:true` skips the scene if the clip is not in the manifest. |
| `{hold, scroll, chapter}` | Last frame of the previous scene stays while content scrolls over it. A hold with a `chapter` shows that chapter's panels; a hold without one is the hub (hotspots, or the directory list on mobile). The same hold id can appear several times (the hub, between stores): it is rendered once and reused. |
| `{outro:true}` | Skills, education, contact and the CTA card, in normal flow over the last frame. |

`chapter` on every scene of a store lets the directory highlight it. Jumping to a store (hotspot,
directory, `#<id>` in the URL) scrolls to the first scene with that chapter. Back to the mall jumps
to the first hub hold.

### Hotspot coordinates

`x, y, w, h` are percentages of the **whole frame image** (top-left origin), not of the screen. The engine
applies the same cover-fit crop as the canvas (and the current `focus`), so the buttons stay glued to
the storefronts on any viewport. Measure them on the hub frame (the last frame of the first clip) and
check at 1440x900; adjust `focus[1]` if the shopfront row sits too high or low. On screens under 820px
wide hotspots are replaced by the directory list.

## Behaviour notes

- Reduced motion, no JavaScript, or a failure loading libraries/frames: the engine does nothing and the prerendered page shows (keyframe stills plus all text).
- Loading: the first clip loads fully behind a progress loader; the rest streams ahead of the scroll position (6 requests in flight at first, then 4). Frames are kept as images (the browser holds the decoded copies), not as bitmaps.
- Desktop gets the `d/` frames, widths up to 820px get `m/`.
- Placeholder contact details use a `.example` address because the SEO check rejects `example.com`.

## Select this portfolio and the live tile
Add `<script src="../../concepts/select.js" defer></script>` (three Select buttons, none under `?preview`) and
`<script src="../_engine/preview.js" defer></script>` (the auto-scrolling `?preview` for the /portfolio tile) to
each new walkthrough CV, and add its slug and tier to `src/data/portfolioConcepts.ts` and the table in
`public/concepts/select.js`. `/cv/*` is framed by our own pages only (`frame-ancestors 'self'`).
