/**
 * Orders from the checkout (/get-started/): POST /api/account/order, for a logged-in account.
 * NOTHING IS PAID here. The order is free to place; the team reviews it and gets in touch, the
 * customer sees a preview and pays later from their account (payments.js, unchanged).
 *
 *   { service: 'portfolio', concept?: slug|name, tier, addons?: [], express?: bool }
 *   { service: 'brand', direction: <case study id | gallery slug | 'own'> }
 *
 * It makes (or, for a customer who comes back before sending their details, updates) one project
 * with an order reference, tells the studio "[New order] …" / "[New brand request] …", and answers
 * where to go next: the portfolio request form or the brand brief, with the project attached.
 * Free of Cloudflare-only imports (the email class comes in on env.EmailMessage).
 */
import { json, fail, readJson } from './http.js';
import { portfolioConcepts } from '../../src/data/portfolioConcepts.ts';
import {
  priceOrder,
  tierLabel,
  directionName,
  money,
  expressOption,
} from '../../src/data/order.ts';
import { tellStudio } from './mail.js';

const REF_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newRef = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `HM-${[...bytes].map((b) => REF_CHARS[b % REF_CHARS.length]).join('')}`;
};

/** A design by slug or by name; null when it isn't one of ours. */
export const findConcept = (value) => {
  const text = typeof value === 'string' ? value.trim() : '';
  return portfolioConcepts.find((c) => c.slug === text || c.name === text) ?? null;
};

const optionsText = (opts) => {
  if (opts.service === 'brand') return `Direction: ${opts.directionName}`;
  return [
    `Tier: ${opts.tierName} (${money(opts.onePence)} to pay later)`,
    opts.addons.length ? `Add-ons: ${opts.addons.map((a) => a.label).join(', ')}` : '',
    opts.express ? `${expressOption.label}: yes` : '',
    opts.yearPence ? `Plus ${money(opts.yearPence)} a year` : '',
  ]
    .filter(Boolean)
    .join('\n');
};

/** The studio's email for a new (or changed) order. */
export function orderEmail(user, project, opts, origin, changed = false) {
  const brand = opts.service === 'brand';
  const what = brand ? opts.directionName : (opts.conceptName ?? 'No design chosen yet');
  const subject = brand
    ? `[${changed ? 'Brand request changed' : 'New brand request'}] ${user.name} — ${what}`
    : `[${changed ? 'Order changed' : 'New order'}] ${user.name} — ${what} — ${opts.tierName}`;
  const text = [
    `${user.name} (${user.email}) ${changed ? 'changed their' : 'has placed a'} ${brand ? 'brand identity request' : 'portfolio order'}. No payment was taken.`,
    `Reference: ${project.order_ref}`,
    brand ? `Direction: ${what}` : `Design: ${what}`,
    optionsText(opts),
    '',
    brand
      ? 'Price: agreed after a free consultation. Offer them a call once their brief is in.'
      : 'Next: they add their details and CV, then we review within 1 working day and get in touch.',
    `Their page: ${origin}/admin/client/?id=${user.id}`,
  ]
    .filter((l) => l !== null)
    .join('\n');
  return { subject, text };
}

/** POST /api/account/order */
export async function placeOrder(request, env, user, origin, now = Date.now()) {
  const body = await readJson(request);
  if (!body) return fail(413, 'That’s too much to send in one go.');
  const service =
    body.service === 'brand' ? 'brand' : body.service === 'portfolio' ? 'portfolio' : '';
  if (!service) return fail(400, 'Choose what you’d like to order.');
  if (user.role !== 'client') return fail(403, 'Team accounts can’t place orders.');

  let opts;
  let columns;
  if (service === 'portfolio') {
    const priced = priceOrder({
      tier: body.tier,
      addons: body.addons,
      express: body.express,
    });
    if (!priced) return fail(400, 'Choose a tier.', { errors: { tier: 'Choose a tier.' } });
    const concept = body.concept ? findConcept(body.concept) : null;
    if (body.concept && !concept)
      return fail(400, 'We couldn’t find that design.', { errors: { concept: 'Unknown design.' } });
    if (concept?.tierLocked && concept.tier && body.tier !== concept.tier)
      return fail(400, `${concept.name} is built on Portfolio Pro.`, {
        errors: { tier: 'This design is built on Portfolio Pro.' },
      });
    opts = {
      service,
      conceptSlug: concept?.slug ?? null,
      conceptName: concept?.name ?? null,
      tier: body.tier,
      tierName: priced.tierName,
      addons: priced.addons.map((a) => ({ id: a.id, label: a.label })),
      express: priced.express,
      onePence: priced.oncePence,
      yearPence: priced.yearlyPence,
    };
    columns = {
      kind: 'request',
      type: 'portfolio',
      tier: tierLabel(body.tier),
      concept: concept?.name ?? null,
      name: `${user.name}’s portfolio`,
    };
  } else {
    const id = typeof body.direction === 'string' ? body.direction.trim() : '';
    const name = directionName(id);
    if (!name)
      return fail(400, 'Choose a direction, or start your own.', {
        errors: { direction: 'Choose a direction.' },
      });
    opts = { service, directionId: id, directionName: name, addons: [], express: false };
    columns = {
      kind: 'brand',
      type: 'custom',
      tier: null,
      concept: name,
      name: `${user.name}’s brand identity`,
    };
  }

  // A customer who comes back before sending their details updates that order, not a second one.
  const { results: open } = await env.DB.prepare(
    `SELECT projects.id, projects.order_ref, projects.order_options, briefs.state
     FROM projects LEFT JOIN briefs ON briefs.project_id = projects.id
     WHERE projects.user_id = ? AND projects.kind = ? AND projects.order_ref IS NOT NULL
     ORDER BY projects.created_at DESC`,
  )
    .bind(user.id, columns.kind)
    .all();
  const existing = open.find((p) => p.state !== 'sent');
  const optionsJson = JSON.stringify(opts);
  const where = (id) =>
    service === 'brand'
      ? `/account/brief/?p=${encodeURIComponent(id)}`
      : `/portfolio/start/?p=${encodeURIComponent(id)}&order=1`;

  if (existing) {
    const changed = existing.order_options !== optionsJson;
    if (changed) {
      await env.DB.prepare(
        'UPDATE projects SET tier = ?, concept = ?, order_options = ? WHERE id = ?',
      )
        .bind(columns.tier, columns.concept, optionsJson, existing.id)
        .run();
      const mail = orderEmail(user, existing, opts, origin, true);
      await tellStudio(env, mail.subject, mail.text);
    }
    return json({
      ok: true,
      projectId: existing.id,
      ref: existing.order_ref,
      next: where(existing.id),
    });
  }

  const id = crypto.randomUUID();
  let ref = '';
  for (let attempt = 0; attempt < 5 && !ref; attempt++) {
    const candidate = newRef();
    try {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO projects (id, user_id, name, type, tier, concept, kind, route, status, created_at, order_ref, order_options, ordered_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'brief', ?, ?, ?, ?)`,
        ).bind(
          id,
          user.id,
          columns.name,
          columns.type,
          columns.tier,
          columns.concept,
          columns.kind,
          columns.kind === 'request' ? 'details' : null,
          now,
          candidate,
          optionsJson,
          now,
        ),
        env.DB.prepare(
          'INSERT INTO briefs (project_id, answers, updated_at) VALUES (?, ?, ?)',
        ).bind(id, '{}', now),
      ]);
      ref = candidate;
    } catch (error) {
      // A reference clash (one in a billion) tries again; anything else is a real failure.
      if (!/UNIQUE/i.test(String(error?.message ?? error))) throw error;
    }
  }
  if (!ref) return fail(500, 'We couldn’t place that just now. Please try again.');
  const mail = orderEmail(user, { order_ref: ref }, opts, origin);
  await tellStudio(env, mail.subject, mail.text);
  return json({ ok: true, projectId: id, ref, next: where(id) });
}
