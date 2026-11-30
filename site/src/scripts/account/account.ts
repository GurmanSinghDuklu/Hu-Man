/** /account/: each project with its brief's state, a way into the brief, and the preview box. */
import {
  api,
  requireLogin,
  el,
  sitePath,
  briefStateLabel,
  formatDate,
  money,
  setStatus,
  UNAVAILABLE,
  type Me,
} from './api';
import { projectTypeLabels } from '../../data/brief';

const root = document.querySelector<HTMLElement>('[data-account]');

type Project = Me['projects'][number];

/** Pay what's left: opens Stripe's own payment page. */
async function payFor(project: Project, button: HTMLButtonElement, waiver = false) {
  button.disabled = true;
  setStatus('Opening the secure payment page…');
  const { status, data } = await api<{ url: string }>(
    `/api/account/pay?p=${encodeURIComponent(project.id)}`,
    { method: 'POST', body: { waiver } },
  );
  if (status === 200 && data.url?.startsWith('https://')) {
    location.href = data.url;
    return;
  }
  button.disabled = false;
  setStatus(data.error ?? UNAVAILABLE, 'warn');
}

const TALK_SENT = 'Thanks. A real person will reply by email within 48 hours.';

async function talkTo(project: Project, about: 'launch' | 'change', message = '') {
  const { status } = await api(`/api/account/request/talk?p=${encodeURIComponent(project.id)}`, {
    method: 'POST',
    body: { about, message },
  });
  setStatus(status === 200 ? TALK_SENT : UNAVAILABLE, status === 200 ? 'ok' : 'warn');
}

/** An instant portfolio: ready (three choices) or live (change it, own domain). */
function instantCard(project: Project) {
  const card = el('article', { class: 'acct-card', 'data-preview-card': project.id });
  const open = (text: string, href: string, external = false) =>
    el(
      'a',
      {
        class: 'pill-btn',
        href,
        target: '_blank',
        rel: external ? 'noopener noreferrer' : 'noopener',
      },
      text,
      el('span', { class: 'visually-hidden', text: ' (opens in a new tab)' }),
    );

  if (project.stage === 'live' && project.liveUrl) {
    card.append(
      el('h2', { text: 'Your portfolio is live' }),
      el(
        'p',
        { class: 'acct-small' },
        'It’s at ',
        el('a', {
          class: 'acct-link',
          href: project.liveUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: project.liveUrl,
        }),
        '.',
      ),
      el('div', { class: 'acct-actions' }, open('Visit my portfolio', project.liveUrl, true)),
    );

    // A) Contact us to change it.
    const change = el('form', { class: 'acct-form', novalidate: '' });
    change.append(
      el('h3', { text: 'Want something changed?' }),
      el(
        'div',
        { class: 'acct-field' },
        el('label', { for: `chg-${project.id}`, text: 'What would you like changed?' }),
        el('textarea', { id: `chg-${project.id}`, name: 'message', rows: '3', maxlength: '1000' }),
      ),
      el(
        'div',
        { class: 'acct-actions' },
        el('button', {
          type: 'submit',
          class: 'btn btn--outline',
          text: 'Contact us to change it',
        }),
      ),
    );
    change.addEventListener('submit', (event) => {
      event.preventDefault();
      void talkTo(
        project,
        'change',
        (change.elements.namedItem('message') as HTMLTextAreaElement).value,
      );
    });
    card.append(change);

    // B) Connect my own domain.
    card.append(domainBlock(project));
    return card;
  }

  if (project.stage === 'paid') {
    card.append(
      el('h2', { text: 'Paid. Going live' }),
      el('p', {
        class: 'acct-small',
        text: 'Thank you. Your portfolio is being published; this page will show its address shortly. If it doesn’t within a few minutes, we’ll sort it and email you.',
      }),
      el(
        'div',
        { class: 'acct-actions' },
        open('See my portfolio', sitePath(project.previewPath ?? '/account/')),
      ),
    );
    return card;
  }

  // Ready: the three choices.
  card.append(
    el('h2', { text: 'Your portfolio is ready' }),
    el('p', {
      class: 'acct-small',
      text: 'We’ve built it from your design and details. Only you can see it for now. Have a look on your phone and computer, then choose what happens next. Want something changed? Choose “Speak with us”.',
    }),
    el(
      'div',
      { class: 'acct-actions' },
      open('See my portfolio', sitePath(project.previewPath ?? '/account/')),
    ),
    el('h3', { text: 'What would you like to do?' }),
  );

  const waiverId = `waiver-${project.id}`;
  const waiver = el('input', { type: 'checkbox', id: waiverId });
  const payButton = el('button', {
    type: 'button',
    class: 'pill-btn',
    text: `Pay ${money(project.duePence)} and publish`,
  });
  payButton.addEventListener('click', () => {
    if (!(waiver as HTMLInputElement).checked) {
      setStatus('Please tick the box first, to say you want it published straight away.', 'warn');
      (waiver as HTMLInputElement).focus();
      return;
    }
    void payFor(project, payButton, true);
  });
  const talkButton = el('button', {
    type: 'button',
    class: 'btn btn--outline',
    text: 'Speak with us',
  });
  talkButton.addEventListener('click', () => void talkTo(project, 'launch'));
  const laterButton = el('button', {
    type: 'button',
    class: 'btn btn--outline',
    text: 'Pay later',
  });
  laterButton.addEventListener('click', () =>
    setStatus(
      'No problem. It’s saved here as a draft: come back and publish it whenever you’re ready.',
      'ok',
    ),
  );

  card.append(
    el(
      'dl',
      { class: 'acct-dl' },
      el(
        'div',
        {},
        el('dt', { text: '1. Pay now and publish' }),
        el('dd', {
          text: `${money(project.duePence)}, paid once by card on Stripe’s secure page. It goes live straight away on its own web address, and you can connect your own domain after.`,
        }),
      ),
    ),
    el(
      'label',
      { class: 'acct-choice', for: waiverId },
      waiver,
      el('span', {
        text: 'I want my portfolio published straight away. I understand that once it’s live I lose my 14-day right to cancel.',
      }),
    ),
    el('div', { class: 'acct-actions' }, payButton),
    el(
      'dl',
      { class: 'acct-dl' },
      el(
        'div',
        {},
        el('dt', { text: '2. Speak with us' }),
        el('dd', {
          text: 'Talk it through first, and we’ll help you launch it. A real person replies by email.',
        }),
      ),
    ),
    el('div', { class: 'acct-actions' }, talkButton),
    el(
      'dl',
      { class: 'acct-dl' },
      el(
        'div',
        {},
        el('dt', { text: '3. Pay later' }),
        el('dd', { text: 'It stays saved here as a draft for as long as you use your account.' }),
      ),
    ),
    el('div', { class: 'acct-actions' }, laterButton),
  );
  return card;
}

/** "Connect my own domain": start it, show the one DNS setting, check it, or disconnect. */
function domainBlock(project: Project) {
  const box = el('section', { class: 'acct-form', 'aria-labelledby': `dom-${project.id}` });
  const render = (info?: { status: string; domain?: string; target?: string }) => {
    box.replaceChildren(el('h3', { id: `dom-${project.id}`, text: 'Your own domain' }));
    const status =
      info?.status ?? (project.customDomain ? (project.customDomainStatus ?? 'pending') : 'none');
    const domain = info?.domain ?? project.customDomain ?? '';
    if (status === 'active') {
      const off = el('button', { type: 'button', class: 'acct-danger', text: 'Disconnect it' });
      off.addEventListener('click', async () => {
        if (
          !window.confirm(`Disconnect ${domain}? Your portfolio stays live on its Hu/man address.`)
        )
          return;
        await api(`/api/account/domain?p=${encodeURIComponent(project.id)}`, { method: 'DELETE' });
        location.reload();
      });
      box.append(
        el('p', { class: 'acct-small', text: `Connected: your portfolio is live at ${domain}.` }),
        el('div', { class: 'acct-actions' }, off),
      );
      return;
    }
    if (status === 'pending') {
      const check = el('button', { type: 'button', class: 'btn btn--outline', text: 'Check now' });
      check.addEventListener('click', async () => {
        const { status: code, data } = await api<{
          status: string;
          domain: string;
          target: string;
        }>(`/api/account/domain?p=${encodeURIComponent(project.id)}`);
        if (code === 200) {
          render(data);
          setStatus(
            data.status === 'active'
              ? `${data.domain} is connected.`
              : 'Not yet. It can take a few hours after you add the record.',
            data.status === 'active' ? 'ok' : '',
          );
        } else setStatus(UNAVAILABLE, 'warn');
      });
      box.append(
        el('p', {
          class: 'acct-small',
          text: `At the company you bought ${domain} from, add this record. Then press Check now. It can take from a few minutes to a few hours.`,
        }),
        el(
          'dl',
          { class: 'acct-dl' },
          el('div', {}, el('dt', { text: 'Type' }), el('dd', { text: 'CNAME' })),
          el('div', {}, el('dt', { text: 'Name' }), el('dd', { text: domain })),
          el(
            'div',
            {},
            el('dt', { text: 'Target (value)' }),
            el('dd', { text: info?.target ?? 'sites.humansoftwareagency.com' }),
          ),
        ),
        el('div', { class: 'acct-actions' }, check),
      );
      return;
    }
    const form = el('form', { class: 'acct-form', novalidate: '' });
    form.append(
      el('p', {
        class: 'acct-small',
        text: 'Already own a domain, like www.yourname.co.uk? Connect it and your portfolio moves there. Buying the domain is up to you.',
      }),
      el(
        'div',
        { class: 'acct-field', 'data-field': 'domain' },
        el('label', { for: `dn-${project.id}`, text: 'Your domain' }),
        el('input', {
          id: `dn-${project.id}`,
          name: 'domain',
          type: 'text',
          inputmode: 'url',
          placeholder: 'www.yourname.co.uk',
        }),
        el('p', { class: 'acct-field__error', 'data-error-for': 'domain' }),
      ),
      el(
        'div',
        { class: 'acct-actions' },
        el('button', { type: 'submit', class: 'btn btn--outline', text: 'Connect my own domain' }),
      ),
    );
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const domainValue = (form.elements.namedItem('domain') as HTMLInputElement).value;
      const { status: code, data } = await api<{ status: string; domain: string; target: string }>(
        `/api/account/domain?p=${encodeURIComponent(project.id)}`,
        { method: 'POST', body: { domain: domainValue } },
      );
      if (code === 200) render(data);
      else setStatus(data.error ?? UNAVAILABLE, 'warn');
    });
    box.append(form);
  };
  render();
  return box;
}

/** The preview, payment and live state of one project. */
function previewCard(project: Project) {
  if (
    project.route === 'instant' &&
    (project.stage === 'preview' || project.stage === 'live' || project.stage === 'paid')
  ) {
    return instantCard(project);
  }
  const card = el('article', { class: 'acct-card', 'data-preview-card': project.id });
  const openPreview = () =>
    el('a', {
      class: 'btn btn--outline',
      href: sitePath(project.previewPath ?? '/account/'),
      target: '_blank',
      rel: 'noopener',
      text: 'Open your preview',
    });

  if (project.stage === 'live' && project.liveUrl) {
    card.append(
      el('h2', { text: 'Your site is live' }),
      el(
        'p',
        { class: 'acct-small' },
        'It went live on ',
        formatDate(project.liveAt),
        '. Thank you for working with us.',
      ),
      el(
        'div',
        { class: 'acct-actions' },
        el(
          'a',
          {
            class: 'pill-btn',
            href: project.liveUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'Visit your site',
          el('span', { class: 'visually-hidden', text: ' (opens in a new tab)' }),
        ),
      ),
    );
    return card;
  }
  if (project.stage === 'paid') {
    card.append(
      el('h2', { text: 'Paid. Going live soon' }),
      el('p', {
        class: 'acct-small',
        text: `You paid ${money(project.paidPence)} on ${formatDate(project.paidAt)}. We’re connecting your domain now and will email you when it’s live.`,
      }),
      el('div', { class: 'acct-actions' }, openPreview()),
    );
    return card;
  }
  if (project.stage === 'preview') {
    const rows = [
      project.quotePence !== null && ['Fixed price', money(project.quotePence)],
      project.depositPaidAt && ['Deposit paid', money(project.depositPence ?? 0)],
      project.duePence > 0 && ['Left to pay', money(project.duePence)],
    ].filter(Boolean) as [string, string][];
    card.append(
      el('h2', { text: 'Your preview is ready' }),
      el('p', {
        class: 'acct-small',
        text: 'Click round it on your phone and computer. It’s just for you: nobody else can see it, and it goes live on your own address once it’s paid for.',
      }),
      el('div', { class: 'acct-actions' }, openPreview()),
    );
    if (rows.length) {
      card.append(
        el(
          'dl',
          { class: 'acct-dl' },
          ...rows.map(([term, value]) =>
            el('div', {}, el('dt', { text: term }), el('dd', { text: value })),
          ),
        ),
      );
    }
    if (project.duePence > 0) {
      const button = el('button', {
        type: 'button',
        class: 'pill-btn',
        text: `Pay ${money(project.duePence)} and go live`,
      });
      button.addEventListener('click', () => void payFor(project, button));
      card.append(
        el('div', { class: 'acct-actions' }, button),
        el('p', {
          class: 'acct-small',
          text: 'Payment is by card on Stripe’s secure page. We never see your card details.',
        }),
      );
    } else {
      card.append(
        el('p', { class: 'acct-small', text: 'We’ll confirm the final amount with you by email.' }),
      );
    }
    return card;
  }
  card.append(
    el('h2', { text: 'Your preview' }),
    el('p', {
      class: 'acct-small',
      text:
        project.stage === 'building'
          ? 'We’re building your site. Your preview will appear here as soon as it’s ready to look round.'
          : 'Your preview will appear here once we’ve built it. You’ll be able to look round it before anything goes live.',
    }),
  );
  return card;
}

/** After paying, Stripe brings them back with ?paid=1: wait for Stripe's confirmation to land. */
async function waitForPayment() {
  history.replaceState(null, '', location.pathname);
  setStatus('Thank you. Your payment is being confirmed; this page updates by itself.', 'ok');
  for (let i = 0; i < 12; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const { status, data } = await api<Me>('/api/account/me');
    if (status === 200 && data.projects.some((p) => p.stage === 'paid' || p.stage === 'live')) {
      setStatus('Payment confirmed. Thank you!', 'ok');
      for (const p of data.projects) {
        root
          ?.querySelector(`[data-preview-card="${CSS.escape(p.id)}"]`)
          ?.replaceWith(previewCard(p));
      }
      return;
    }
  }
}

async function start() {
  const me = await requireLogin();
  if (!me || !root) return;
  if (me.user.role === 'admin') {
    root.before(
      el(
        'p',
        { class: 'acct-small' },
        'You’re logged in as the team. ',
        el('a', { class: 'acct-link', href: sitePath('/admin/'), text: 'Go to clients' }),
        '.',
      ),
    );
  }
  root.querySelector('[data-account-hello]')!.textContent = `Hello, ${me.user.name}.`;
  const list = root.querySelector<HTMLElement>('[data-account-projects]')!;

  if (!me.projects.length) {
    list.append(
      el('p', {
        class: 'acct-small',
        text: 'There’s no project on your account yet. We’ll add it after our call.',
      }),
    );
  }
  for (const project of me.projects) {
    if (project.kind === 'request') {
      list.append(requestCard(project));
      if (project.route === 'instant' || project.previewPath) {
        const preview = previewCard(project);
        preview.dataset.projectId = project.id;
        list.append(preview);
      }
      continue;
    }
    const briefHref = sitePath(`/account/brief/?p=${encodeURIComponent(project.id)}`);
    const action =
      project.briefState === 'sent'
        ? el('a', { class: 'btn btn--outline', href: briefHref, text: 'Read your brief' })
        : el('a', {
            class: 'pill-btn',
            href: briefHref,
            text:
              project.briefState === 'not-started'
                ? 'Start your brief'
                : 'Carry on with your brief',
          });
    const facts = [
      project.orderRef ? `Order ${project.orderRef}` : '',
      projectTypeLabels[project.type],
      project.tier ? `Tier: ${project.tier.replace(/^Portfolio: /, '')}` : '',
      project.concept
        ? `${project.type === 'brand' ? 'Direction' : 'Design'}: ${project.concept}`
        : '',
      project.type === 'brand' ? 'Price agreed after your free consultation' : '',
    ].filter(Boolean);
    list.append(
      el(
        'article',
        { class: 'acct-card' },
        el('h2', { text: project.name }),
        el('p', { class: 'acct-small', text: facts.join(' · ') }),
        el('p', {
          class: 'acct-tag',
          'data-state': project.briefState,
          text: briefStateLabel[project.briefState],
        }),
        project.briefState === 'sent'
          ? el('p', {
              class: 'acct-small',
              text: `Sent on ${formatDate(project.sentAt)}. We’ll be in touch by email. Need to change something? Just ask us.`,
            })
          : el('p', {
              class: 'acct-small',
              text: 'Tell us what you want and send what we need. It saves as you go, so you can come back to it.',
            }),
        el('div', { class: 'acct-actions' }, action),
      ),
      previewCard(project),
    );
  }
  if (me.user.role === 'client') root.append(deleteCard());
  root.hidden = false;
  if (new URLSearchParams(location.search).get('paid')) void waitForPayment();
}

const ROUTE_LABEL = {
  details: 'Fill in details now',
  instant: 'Built from a design',
  custom: 'Custom made portfolio',
} as const;
/** Details can be added or changed for this long after sending (worker/accounts/requests.js). */
const EDIT_WINDOW_MS = 3 * 60 * 60 * 1000;
const ukTime = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));

/** A portfolio request from /portfolio/start/. */
function requestCard(project: Project) {
  const sent = project.briefState === 'sent';
  const sentAt = project.sentAt ? Number(project.sentAt) : 0;
  const until = sent && sentAt ? sentAt + EDIT_WINDOW_MS : 0;
  const open = !sent || until > Date.now();
  const facts = [
    project.orderRef ? `Order ${project.orderRef}` : '',
    project.route ? ROUTE_LABEL[project.route as keyof typeof ROUTE_LABEL] : '',
    project.concept ? `Design: ${project.concept}` : '',
    project.tier ? `Tier: ${project.tier.replace(/^Portfolio: /, '')}` : '',
    project.order?.onePence !== undefined ? `${money(project.order.onePence)} to pay later` : '',
  ].filter(Boolean);
  const edit = sitePath(`/portfolio/start/?p=${encodeURIComponent(project.id)}`);
  // Deletable until money has changed hands (worker/accounts/requests.js, deleteRequest).
  const deletable = !project.paidAt && !project.depositPaidAt && !project.liveAt;
  const card = el(
    'article',
    { class: 'acct-card', 'data-project-id': project.id },
    el('h2', { text: project.name }),
    el('p', { class: 'acct-small', text: facts.join(' · ') }),
    el('p', {
      class: 'acct-tag',
      'data-state': sent ? 'sent' : 'draft',
      text: sent ? 'Request sent' : 'Not sent yet',
    }),
    el('p', {
      class: 'acct-small',
      text: sent
        ? `Sent on ${formatDate(project.sentAt)}. A real person will reply by email within 48 hours.${
            open
              ? ` You can add or change details until ${ukTime(until)} today.`
              : ' To add anything now, reply to our email.'
          }`
        : 'You started this but haven’t sent it yet.',
    }),
    open || deletable
      ? el(
          'div',
          { class: 'acct-actions' },
          open
            ? el('a', {
                class: sent ? 'btn btn--outline' : 'pill-btn',
                href: edit,
                text: sent ? 'Add or change details' : 'Finish your request',
              })
            : null,
          deletable ? deleteRequestButton(project) : null,
        )
      : null,
  );
  return card;
}

/** Delete this request: its answers, CV, pictures and order go, after a confirm. */
function deleteRequestButton(project: Project) {
  const button = el('button', {
    type: 'button',
    class: 'acct-danger',
    text: 'Delete this request',
  });
  button.addEventListener('click', async () => {
    const sure = window.confirm(
      `Delete ${project.orderRef ? `request ${project.orderRef}` : 'this request'}? Your answers, CV and pictures for it are removed and we stop work on it. Your account stays open. This can’t be undone.`,
    );
    if (!sure) return;
    button.disabled = true;
    const { status, data } = await api<{ error?: string }>(
      `/api/account/request?p=${encodeURIComponent(project.id)}`,
      { method: 'DELETE' },
    );
    if (status !== 200) {
      button.disabled = false;
      setStatus(data?.error ?? UNAVAILABLE, 'warn');
      return;
    }
    const list = button.closest<HTMLElement>('[data-account-projects]');
    list
      ?.querySelectorAll<HTMLElement>('[data-project-id]')
      .forEach((node) => node.dataset.projectId === project.id && node.remove());
    if (list && !list.children.length) {
      list.append(
        el('p', { class: 'acct-small', text: 'There’s no project on your account yet.' }),
      );
    }
    setStatus('Your request has been deleted.', 'ok');
  });
  return button;
}

/** Delete my account: everything about them goes, after a confirm. */
function deleteCard() {
  const button = el('button', { type: 'button', class: 'acct-danger', text: 'Delete my account' });
  button.addEventListener('click', async () => {
    const sure = window.confirm(
      'Delete your account and everything in it: your details, requests, CV and any portfolio we built? This can’t be undone.',
    );
    if (!sure) return;
    const { status } = await api('/api/account/me', { method: 'DELETE' });
    if (status === 200) location.replace(sitePath('/?deleted=1'));
    else setStatus(UNAVAILABLE, 'warn');
  });
  return el(
    'section',
    { class: 'acct-card', 'aria-labelledby': 'delete-title' },
    el('h2', { id: 'delete-title', text: 'Your data' }),
    el('p', {
      class: 'acct-small',
      text: 'Your details and CV are encrypted, stored privately in Europe and only seen by our team. You can delete everything at any time.',
    }),
    el('div', { class: 'acct-actions' }, button),
  );
}

void start();
