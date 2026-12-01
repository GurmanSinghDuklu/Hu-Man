/**
 * The checkout on /get-started/ (src/pages/get-started.astro). Order now, pay later: nothing is
 * charged anywhere in this flow.
 *   select  → the design/tier/add-ons (or a brand direction), priced from the page's own data
 *   account → the sign-in panel (components/account/AuthPanel.astro); skipped when already signed in
 *   placing → POST /api/account/order, then on to the details: the portfolio request form
 *             (/portfolio/start/?p=…) or the brand brief (/account/brief/?p=…)
 *   done    → ?done=<project>: order reference and next steps, after the details are sent
 * The selection lives in the address (?concept=, tier=, addon=, express=, service=brand&direction=),
 * so a reload or a Google/Microsoft sign-in round trip keeps it. Nothing is kept in browser storage.
 */
import { api, sitePath, el, setStatus, requireLogin, type Me } from './account/api';

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel)!;
const params = new URLSearchParams(location.search);

type Section = 'select' | 'account' | 'placing' | 'done';
const gbp = (pence: number) =>
  `£${(pence / 100).toLocaleString('en-GB', {
    minimumFractionDigits: pence % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

// ---------- data from the page ----------
const template = document.querySelector<HTMLTemplateElement>('template[data-co-concepts]')!;
const concepts = [...template.content.querySelectorAll<HTMLElement>('[data-slug]')].map((n) => ({
  slug: n.dataset.slug!,
  name: n.dataset.name!,
  role: n.dataset.role!,
  kind: n.dataset.kind!,
  tier: n.dataset.tier || '',
  locked: n.dataset.locked === '1',
  view: n.dataset.view!,
  thumb: n.dataset.thumb!,
  alt: n.dataset.alt!,
}));
const prices = $('[data-co-prices]');
const tierInfo = Object.fromEntries(
  [...prices.querySelectorAll<HTMLElement>('[data-tier]')].map((n) => [
    n.dataset.tier!,
    { pence: Number(n.dataset.pence), name: n.dataset.name! },
  ]),
);
const addonInfo = Object.fromEntries(
  [...prices.querySelectorAll<HTMLElement>('[data-addon]')].map((n) => [
    n.dataset.addon!,
    { pence: Number(n.dataset.pence), yearly: n.dataset.yearly === '1', label: n.dataset.label! },
  ]),
);
const expressNode = prices.querySelector<HTMLElement>('[data-express-pence]')!;
const EXPRESS = {
  pence: Number(expressNode.dataset.expressPence),
  tier: expressNode.dataset.expressTier!,
  label: expressNode.dataset.expressLabel!,
};

// ---------- state ----------
const brand = params.get('service') === 'brand' || params.has('direction');
const state = {
  service: brand ? ('brand' as const) : ('portfolio' as const),
  concept: params.get('concept') ?? '',
  tier: params.get('tier') ?? '',
  addons: params.getAll('addon'),
  express: params.get('express') === '1',
  direction: params.get('direction') ?? 'own',
};
const conceptOf = () => concepts.find((c) => c.slug === state.concept || c.name === state.concept);
if (!state.tier || !tierInfo[state.tier]) state.tier = conceptOf()?.tier || 'portfolio';
if (conceptOf()?.locked) state.tier = conceptOf()!.tier;
state.addons = state.addons.filter((a) => addonInfo[a]);
if (state.tier !== EXPRESS.tier) state.express = false;

function syncUrl() {
  const q = new URLSearchParams();
  if (state.service === 'brand') {
    q.set('service', 'brand');
    q.set('direction', state.direction);
  } else {
    if (conceptOf()) q.set('concept', conceptOf()!.slug);
    q.set('tier', state.tier);
    for (const a of state.addons) q.append('addon', a);
    if (state.express) q.set('express', '1');
  }
  history.replaceState(null, '', `${location.pathname}?${q}`);
}

// ---------- steps ----------
const sections = [...document.querySelectorAll<HTMLElement>('[data-co]')];
const stepFor: Record<Section, number> = { select: 1, account: 2, placing: 3, done: 4 };
function show(name: Section) {
  for (const s of sections) s.hidden = s.dataset.co !== name;
  document.querySelectorAll<HTMLElement>('[data-co-step]').forEach((li) => {
    const n = Number(li.dataset.coStep);
    const current = n === stepFor[name];
    if (current) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
    li.toggleAttribute('data-state', false);
    if (n < stepFor[name]) li.dataset.state = 'done';
  });
  const heading = $<HTMLElement>(`[data-co="${name}"] .co__h`);
  if (document.readyState === 'complete') heading.focus({ preventScroll: true });
  $('[data-co-lede]').hidden = name === 'done';
}

// ---------- the selection ----------
function renderPick() {
  const art = $('[data-co-art]');
  art.replaceChildren();
  const view = $<HTMLAnchorElement>('[data-co-view]');
  const change = $<HTMLAnchorElement>('[data-co-change]');
  if (state.service === 'brand') {
    const select = $<HTMLSelectElement>('[data-co-direction]');
    select.value = state.direction;
    const name = select.selectedOptions[0]?.textContent ?? 'Your own direction';
    $('[data-co-kind]').textContent = 'Brand identity · Direction';
    $('[data-co-name]').textContent = state.direction === 'own' ? 'Your own direction' : name;
    $('[data-co-role]').textContent =
      'Logo, colour, type and guidelines, made by people. Starts with a free consultation.';
    view.hidden = state.direction === 'own';
    view.href = sitePath(
      state.direction === 'own' ? '/brand/#gallery' : `/brand/#${state.direction}`,
    );
    change.href = sitePath('/brand/#gallery');
    change.textContent = 'See all directions';
    return;
  }
  const c = conceptOf();
  $('[data-co-kind]').textContent = c ? `Concept · ${c.kind}` : 'CV portfolio';
  $('[data-co-name]').textContent = c?.name ?? 'No design chosen yet';
  $('[data-co-role]').textContent =
    c?.role ?? 'Pick a tier now and choose your design later, or see them all first.';
  if (c?.thumb) {
    art.append(el('img', { src: c.thumb, alt: c.alt, width: '560', height: '350' }));
  }
  const badge = $<HTMLElement>('[data-co-badge]');
  const own = c?.tier ? tierInfo[c.tier] : undefined;
  badge.hidden = !own;
  if (own) {
    badge.dataset.tier = c!.tier;
    badge.textContent = `Built on ${own.name} · ${gbp(own.pence)}`;
  }
  view.hidden = !c;
  if (c) view.href = c.view;
  change.href = sitePath('/portfolio/#concepts');
  change.textContent = c ? 'Change design' : 'See the designs';
}

function totals() {
  let once = tierInfo[state.tier]?.pence ?? 0;
  let year = 0;
  for (const a of state.addons) {
    if (addonInfo[a].yearly) year += addonInfo[a].pence;
    else once += addonInfo[a].pence;
  }
  if (state.express) once += EXPRESS.pence;
  return { once, year };
}

function renderOptions() {
  const locked = conceptOf()?.locked ?? false;
  document.querySelectorAll<HTMLInputElement>('input[name="tier"]').forEach((input) => {
    input.checked = input.value === state.tier;
    input.disabled = locked && input.value !== state.tier;
    input.closest<HTMLElement>('.co-tier')!.toggleAttribute('data-off', input.disabled);
  });
  $('[data-co-locked]').hidden = !locked;
  // A gentle heads-up, never a block: they may pick a lower tier than the design is built on.
  const warn = $<HTMLElement>('[data-co-tierwarn]');
  const built = conceptOf()?.tier;
  const lower =
    !!built && !locked && (tierInfo[state.tier]?.pence ?? 0) < (tierInfo[built]?.pence ?? 0);
  warn.hidden = !lower;
  warn.textContent = lower
    ? `This design is built on ${tierInfo[built!].name}. On ${tierInfo[state.tier].name} you would get a simpler version of it, and we would tell you what changes when we review your details. You can still choose it.`
    : '';
  document.querySelectorAll<HTMLInputElement>('input[name="addon"]').forEach((input) => {
    input.checked = state.addons.includes(input.value);
  });
  const express = $<HTMLElement>('[data-co-express]');
  express.hidden = state.tier !== EXPRESS.tier;
  $<HTMLInputElement>('input[name="express"]').checked = state.express;
  const { once, year } = totals();
  $('[data-co-sum]').textContent = gbp(once);
  const yearEl = $('[data-co-year]');
  yearEl.hidden = !year;
  yearEl.textContent = year ? `Plus ${gbp(year)} a year (keep-it-live hosting)` : '';
}

const NEXT_SELECT_PORTFOLIO = [
  'Create your free account. Email, Google or Microsoft.',
  'Add your details and CV. We can read your CV to fill the form in.',
  'We review it within 1 working day and get in touch.',
  'You see a preview, then pay from your account. Nothing before that.',
];
const NEXT_SELECT_BRAND = [
  'Create your free account. Email, Google or Microsoft.',
  'Fill in a short brand brief, and save the directions you like.',
  'We read it and offer you a free consultation call.',
  'We agree the price with you after the call. Nothing is paid before that.',
];

function render() {
  const portfolio = state.service === 'portfolio';
  $('[data-co-portfolio]').hidden = !portfolio;
  $('[data-co-brand]').hidden = portfolio;
  renderPick();
  if (portfolio) renderOptions();
  const list = $('[data-co-next]');
  list.replaceChildren(
    ...(portfolio ? NEXT_SELECT_PORTFOLIO : NEXT_SELECT_BRAND).map((t) => el('li', { text: t })),
  );
  $('[data-co-summary]').textContent = summaryText();
  syncUrl();
}

function summaryText() {
  if (state.service === 'brand') {
    return `Brand identity · ${$('[data-co-name]').textContent} · Price agreed after your free consultation`;
  }
  const c = conceptOf();
  const { once } = totals();
  return `${c ? c.name : 'No design chosen yet'} · ${tierInfo[state.tier].name} · ${gbp(once)} to pay later`;
}

document.querySelectorAll<HTMLInputElement>('input[name="tier"]').forEach((input) =>
  input.addEventListener('change', () => {
    state.tier = input.value;
    if (state.tier !== EXPRESS.tier) state.express = false;
    render();
  }),
);
document.querySelectorAll<HTMLInputElement>('input[name="addon"]').forEach((input) =>
  input.addEventListener('change', () => {
    state.addons = [
      ...document.querySelectorAll<HTMLInputElement>('input[name="addon"]:checked'),
    ].map((i) => i.value);
    render();
  }),
);
$<HTMLInputElement>('input[name="express"]').addEventListener('change', (event) => {
  state.express = (event.target as HTMLInputElement).checked;
  render();
});
$<HTMLSelectElement>('[data-co-direction]').addEventListener('change', (event) => {
  state.direction = (event.target as HTMLSelectElement).value;
  render();
});

// ---------- continue → account → order ----------
async function placeOrder() {
  show('placing');
  const body =
    state.service === 'brand'
      ? { service: 'brand', direction: state.direction }
      : {
          service: 'portfolio',
          concept: conceptOf()?.slug,
          tier: state.tier,
          addons: state.addons,
          express: state.express,
        };
  const { status, data } = await api<{ next: string }>('/api/account/order', {
    method: 'POST',
    body,
  });
  if (status === 200 && data.next) {
    location.href = sitePath(data.next);
    return;
  }
  show('select');
  setStatus(
    status === 403
      ? 'This is a team account, so it can’t place orders. Use a customer account to try the checkout.'
      : (data.error ?? 'We couldn’t place your order just now. Please try again in a moment.'),
    'warn',
  );
}

$('[data-co-continue]').addEventListener('click', async () => {
  setStatus('');
  const session = await api<{ user: { role: string } | null }>('/api/auth/session');
  if (session.status === 200 && session.data.user) {
    await placeOrder();
    return;
  }
  show('account');
  $('[data-co-summary]').textContent = summaryText();
});
$('[data-co-back]').addEventListener('click', () => show('select'));
// Signed in (or just signed up) in the panel: the order is placed straight away.
$('[data-auth]').addEventListener('auth-done', (event) => {
  event.preventDefault();
  void placeOrder();
});

// ---------- done ----------
const DONE_PORTFOLIO = [
  'We review your details within 1 working day and get in touch by email.',
  'You see a preview of your portfolio. You pay nothing until you have seen it.',
  'Happy with it? Pay from your account and we put it live.',
  'Want to talk sooner? Book a free call.',
];
const DONE_BRAND = [
  'A person reads your brand brief.',
  'We offer you a free consultation call to talk it through. Book it now if you like.',
  'We agree the price with you after the call.',
  'You pay only when you’re happy with what was agreed.',
];

async function showDone(projectId: string) {
  const me = await requireLogin();
  if (!me) return;
  const project: Me['projects'][number] | undefined = me.projects.find((p) => p.id === projectId);
  if (!project || !project.orderRef) {
    show('select');
    setStatus('We couldn’t find that order. Start again below, or open your account.', 'warn');
    render();
    return;
  }
  const isBrand = project.kind === 'brand';
  show('done');
  $('[data-co-ref]').textContent = project.orderRef;
  const order = project.order;
  $('[data-co-done-summary]').textContent = isBrand
    ? `Brand identity · ${order?.directionName ?? project.concept ?? 'Your own direction'} · Price agreed after your free consultation`
    : [
        project.concept ?? 'No design chosen yet',
        order?.tierName,
        order?.onePence !== undefined ? `${gbp(order.onePence)} to pay later` : '',
      ]
        .filter(Boolean)
        .join(' · ');
  $('[data-co-done-title]').textContent =
    project.briefState === 'sent'
      ? isBrand
        ? 'Brief sent. Next: your free call'
        : 'Details sent. You’re all set'
      : 'Order placed';
  $('[data-co-done-next]').replaceChildren(
    ...(isBrand ? DONE_BRAND : DONE_PORTFOLIO).map((t) => el('li', { text: t })),
  );
  // A brand order's next step is the human call; a portfolio order's is its account.
  const actions = $('[data-co-done-actions]');
  const call = actions.querySelector<HTMLAnchorElement>('[data-co-done-call]')!;
  const account = actions.querySelector<HTMLAnchorElement>('.pill-btn')!;
  if (isBrand) {
    call.className = 'pill-btn';
    call.textContent = 'Book your free consultation';
    account.className = 'btn btn--outline';
    actions.replaceChildren(call, account);
  }
}

// ---------- start ----------
const done = params.get('done');
if (done) void showDone(done);
else {
  show('select');
  render();
}
