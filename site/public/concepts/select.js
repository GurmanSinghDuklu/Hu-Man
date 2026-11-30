/*
 * "Select this portfolio" for the portfolio designs (public/concepts/<slug>/ and the walkthrough CV
 * at public/cv/<slug>/). One shared script and stylesheet (select.css, same folder), self-hosted and
 * CSP-friendly: no inline script, and every style comes from the stylesheet file (the /cv/* policy
 * forbids inline styles, so nothing here sets a style attribute).
 *
 * It adds three real links to the checkout, /get-started/?concept=<slug>, all saying no payment is
 * taken today:
 *   1. a fixed button (top right on wide screens, bottom centre on phones),
 *   2. a card that slides in once the visitor is about halfway down, and can be dismissed,
 *   3. a panel at the very end of the page ("Like this one? Select it").
 * It does nothing when the page is open with ?preview (the live tiles on /portfolio). No network, no
 * storage, no tracking.
 */
(() => {
  const script = document.currentScript;
  if (!script || !script.src) return;
  if (new URLSearchParams(location.search).has('preview')) return;
  const match = location.pathname.match(/\/(concepts|cv)\/([^/]+)\/?/);
  if (!match) return;
  const slug = decodeURIComponent(match[2]);
  const isCv = match[1] === 'cv';

  // The tier each design is built on (same as src/data/portfolioConcepts.ts: scripts/seo-check.mjs
  // fails the build if they drift). Names and prices are src/data/pricing.ts.
  const TIERS = {
    'sofia-marchetti': 'portfolio-pro',
    'imran': 'portfolio-pro',
    'lucia': 'profile',
    'ivy': 'profile',
    'nadia': 'portfolio-pro',
    'aiko': 'portfolio',
    'clara': 'profile',
    'priya': 'portfolio',
    'noor': 'portfolio',
    'chloe': 'portfolio-pro',
    'dan': 'profile',
    'sofia': 'portfolio-pro',
    'ellie': 'portfolio-pro',
    'maya': 'portfolio-pro',
    'ryan': 'profile',
    'marcus': 'profile',
    'grace': 'profile',
    'hannah': 'portfolio-pro',
    'leah': 'profile',
    'theo': 'portfolio',
    'kai': 'portfolio',
    'tom': 'profile',
    'amira': 'profile',
  };
  const TIER_INFO = {
    profile: { name: 'Profile', price: '£156' },
    portfolio: { name: 'Portfolio', price: '£264' },
    'portfolio-pro': { name: 'Portfolio Pro', price: '£932' },
  };
  const tier = TIER_INFO[TIERS[slug]];

  const here = new URL(script.src);
  const checkout = new URL(`../get-started/?concept=${encodeURIComponent(slug)}`, here).href;
  const wall = new URL('../portfolio/', here).href;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('select.css', here).href;
  document.head.append(css);

  const LABEL = 'Select this portfolio';
  const link = (cls, text) => {
    const a = document.createElement('a');
    a.className = cls;
    a.href = checkout;
    a.textContent = text;
    return a;
  };
  const text = (tag, cls, value) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = value;
    return el;
  };

  // "Portfolio Pro · £932", in the tier's colour (select.css). Nothing without a known tier.
  const tierBadge = () => {
    if (!tier) return null;
    return text('p', `hms-tier hms-tier--${TIERS[slug]}`, `Built on ${tier.name} · ${tier.price}`);
  };

  const root = document.documentElement;
  root.classList.add('hms-on');
  if (isCv) root.classList.add('hms-cv');

  // 1. The fixed button.
  const top = link('hms-top', LABEL);
  top.setAttribute('data-hms', 'top');

  // 2. The card that slides in past halfway.
  const mid = document.createElement('aside');
  mid.className = 'hms-mid';
  mid.setAttribute('aria-label', 'Select this portfolio');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'hms-mid__close';
  close.setAttribute('aria-label', 'Dismiss');
  close.textContent = '×';
  mid.append(
    text('p', 'hms-mid__text', 'Like what you see?'),
    text('p', 'hms-mid__sub', 'Select it and make it yours. No payment today.'),
    ...(tier ? [tierBadge()] : []),
    link('hms-btn', LABEL),
    close,
  );

  // 3. The panel at the end.
  const end = document.createElement('section');
  end.className = 'hms-end';
  end.setAttribute('aria-labelledby', 'hms-end-title');
  const endTitle = text('h2', 'hms-end__title', 'Like this one? Select it.');
  endTitle.id = 'hms-end-title';
  const secondary = document.createElement('a');
  secondary.className = 'hms-end__more';
  secondary.href = wall;
  secondary.textContent = 'See all the designs';
  end.append(
    text('p', 'hms-end__kicker', 'Hu/man'),
    endTitle,
    ...(tier ? [tierBadge()] : []),
    text(
      'p',
      'hms-end__text',
      'Select it, create a free account and add your details. We review it within 1 working day and get in touch. You see a preview before you pay anything: no payment today.',
    ),
    link('hms-btn hms-btn--big', LABEL),
    secondary,
  );

  const mount = () => {
    document.body.append(top, mid);
    // On the CV page the footer carries the credit line: put the panel just before it so the walk
    // still ends on the page's own outro, then this, then the footer.
    const foot = isCv ? document.querySelector('.wt-foot') : null;
    if (foot) foot.before(end);
    else document.body.append(end);
  };
  if (document.body) mount();
  else addEventListener('DOMContentLoaded', mount, { once: true });

  // The card: shown once past halfway (and not already at the end panel); the × puts it away.
  let dismissed = false;
  let atEnd = false;
  const progress = () => {
    const el = document.scrollingElement || root;
    const max = el.scrollHeight - innerHeight;
    return max > 0 ? el.scrollTop / max : 0;
  };
  const update = () => {
    const show = !dismissed && !atEnd && progress() > 0.5;
    mid.classList.toggle('is-in', show);
    root.classList.toggle('hms-mid-in', show);
  };
  let ticking = false;
  addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    },
    { passive: true },
  );
  close.addEventListener('click', () => {
    dismissed = true;
    update();
    top.focus();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      atEnd = entries.some((e) => e.isIntersecting);
      update();
    }).observe(end);
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mid.classList.contains('is-in')) close.click();
  });
  update();

  // The fixed button belongs top right, but a design's own menu or button often sits there: when
  // something clickable is under it, it moves to the bottom right instead (class hms-low).
  const place = () => {
    const r = top.getBoundingClientRect();
    if (!r.width || root.classList.contains('hms-low')) return;
    const points = [
      [r.left + 6, r.top + 6],
      [r.right - 6, r.top + 6],
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + 6, r.bottom - 6],
      [r.right - 6, r.bottom - 6],
    ];
    const busy = points.some(([x, y]) =>
      document
        .elementsFromPoint(x, y)
        .some(
          (el) =>
            !el.closest('.hms-top, .hms-mid, .hms-end') &&
            el.closest('nav, header, a, button, [role="button"], [role="tab"]'),
        ),
    );
    if (busy) root.classList.add('hms-low');
  };
  for (const ms of [300, 1200, 3000]) setTimeout(place, ms);
  addEventListener('load', place, { once: true });
})();
