import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, req, loggedIn, bodyOf } from './test-env.js';
import { handleAccounts } from './index.js';
import { priceOrder, directionName, checkoutPath } from '../../src/data/order.ts';

const call = (env, ...args) => handleAccounts(req(...args), env);
const subjectOf = (raw) =>
  Buffer.from(raw.match(/Subject: =\?UTF-8\?B\?([^?]+)\?=/)[1], 'base64').toString('utf8');

async function setUp() {
  const env = makeEnv();
  const admin = await loggedIn(env, 'admin@example.co.uk', 'admin');
  const client = await loggedIn(env, 'client@example.co.uk');
  return { env, admin, client };
}

test('pricing: tiers, add-ons, Express only on Profile', () => {
  const pro = priceOrder({
    tier: 'portfolio-pro',
    addons: ['cv-rewrite', 'keep-live', 'nope'],
    express: true,
  });
  assert.equal(pro.oncePence, 93200 + 3000);
  assert.equal(pro.yearlyPence, 6400);
  assert.equal(pro.express, false);
  const profile = priceOrder({ tier: 'profile', express: true });
  assert.equal(profile.oncePence, 15600 + 11000);
  assert.equal(priceOrder({ tier: 'start' }), null);
  assert.equal(directionName('own'), 'Our own direction');
  assert.equal(directionName('pura'), 'Pura');
  assert.equal(
    checkoutPath({ concept: 'sofia-marchetti', tier: 'portfolio-pro' }),
    '/get-started/?concept=sofia-marchetti&tier=portfolio-pro',
  );
});

test('a portfolio order is free, stored on the account, and the team is told', async () => {
  const { env, admin, client } = await setUp();
  const res = await call(env, 'POST', '/api/account/order', {
    cookie: client,
    body: {
      service: 'portfolio',
      concept: 'sofia-marchetti',
      tier: 'portfolio-pro',
      addons: ['cv-rewrite'],
    },
  });
  assert.equal(res.status, 200);
  const order = await res.json();
  assert.match(order.ref, /^HM-[A-Z0-9]{6}$/);
  assert.match(order.next, /^\/portfolio\/start\/\?p=.+&order=1$/);

  assert.equal(env.sent.length, 1);
  assert.equal(subjectOf(env.sent[0].raw), '[New order] Client — Sofia Marchetti — Portfolio Pro');
  const text = bodyOf(env.sent[0].raw);
  assert.match(text, new RegExp(order.ref));
  assert.match(text, /No payment was taken/);
  assert.match(text, /£962 to pay later/);

  const me = await (await call(env, 'GET', '/api/account/me', { cookie: client })).json();
  const project = me.projects[0];
  assert.equal(project.orderRef, order.ref);
  assert.equal(project.tier, 'Portfolio: Portfolio Pro');
  assert.equal(project.concept, 'Sofia Marchetti');
  assert.equal(project.kind, 'request');
  assert.equal(project.order.onePence, 96200);
  assert.equal(project.paidPence, null);

  // The request form's own read shows the order, and the admin sees it on the client's page.
  const saved = await (
    await call(env, 'GET', `/api/account/request?p=${order.projectId}`, { cookie: client })
  ).json();
  assert.equal(saved.orderRef, order.ref);
  assert.equal(saved.concept, 'Sofia Marchetti');
  const clients = await (await call(env, 'GET', '/api/admin/clients', { cookie: admin })).json();
  const detail = await (
    await call(env, 'GET', `/api/admin/clients/${clients.clients[0].id}`, { cookie: admin })
  ).json();
  assert.equal(detail.projects[0].orderRef, order.ref);
  assert.equal(detail.projects[0].order.tierName, 'Portfolio Pro');
});

test('coming back before sending details updates the same order', async () => {
  const { env, client } = await setUp();
  const first = await (
    await call(env, 'POST', '/api/account/order', {
      cookie: client,
      body: { service: 'portfolio', concept: 'Noor Haddad', tier: 'profile' },
    })
  ).json();
  const again = await (
    await call(env, 'POST', '/api/account/order', {
      cookie: client,
      body: { service: 'portfolio', concept: 'Noor Haddad', tier: 'portfolio' },
    })
  ).json();
  assert.equal(again.projectId, first.projectId);
  assert.equal(again.ref, first.ref);
  assert.equal(env.sent.length, 2);
  assert.match(subjectOf(env.sent[1].raw), /^\[Order changed\]/);
  const me = await (await call(env, 'GET', '/api/account/me', { cookie: client })).json();
  assert.equal(me.projects.length, 1);
  assert.equal(me.projects[0].tier, 'Portfolio: Portfolio');
});

test('the walkthrough CV is built on Portfolio Pro only', async () => {
  const { env, client } = await setUp();
  const res = await call(env, 'POST', '/api/account/order', {
    cookie: client,
    body: { service: 'portfolio', concept: 'sofia-marchetti', tier: 'profile' },
  });
  assert.equal(res.status, 400);
  assert.equal(env.sent.length, 0);
});

test('checks: signed out, team account, bad tier, unknown design or direction', async () => {
  const { env, admin, client } = await setUp();
  const post = (cookie, body) => call(env, 'POST', '/api/account/order', { cookie, body });
  assert.equal((await post(undefined, { service: 'portfolio', tier: 'profile' })).status, 401);
  assert.equal((await post(admin, { service: 'portfolio', tier: 'profile' })).status, 403);
  assert.equal((await post(client, { service: 'portfolio', tier: 'gold' })).status, 400);
  assert.equal(
    (await post(client, { service: 'portfolio', tier: 'profile', concept: 'zzz' })).status,
    400,
  );
  assert.equal((await post(client, { service: 'brand', direction: 'zzz' })).status, 400);
  assert.equal((await post(client, { service: 'hat' })).status, 400);
  assert.equal(
    (
      await call(env, 'POST', '/api/account/order', {
        cookie: client,
        origin: null,
        body: { service: 'portfolio', tier: 'profile' },
      })
    ).status,
    403,
  );
});

test('with no studio mailbox set up the order still works', async () => {
  const { env, client } = await setUp();
  delete env.SEND_EMAIL;
  const res = await call(env, 'POST', '/api/account/order', {
    cookie: client,
    body: { service: 'portfolio', tier: 'profile', express: true },
  });
  assert.equal(res.status, 200);
});

test('a brand order has no price, its own brief, and tells the team', async () => {
  const { env, client } = await setUp();
  const res = await call(env, 'POST', '/api/account/order', {
    cookie: client,
    body: { service: 'brand', direction: 'pura' },
  });
  assert.equal(res.status, 200);
  const order = await res.json();
  assert.match(order.next, /^\/account\/brief\/\?p=/);
  assert.equal(subjectOf(env.sent[0].raw), '[New brand request] Client — Pura');
  assert.match(bodyOf(env.sent[0].raw), /agreed after a free consultation/);

  const me = await (await call(env, 'GET', '/api/account/me', { cookie: client })).json();
  assert.equal(me.projects[0].type, 'brand');
  assert.equal(me.projects[0].kind, 'brand');
  assert.equal(me.projects[0].concept, 'Pura');

  // The brief uses the brand questions and sends.
  const brief = await (
    await call(env, 'GET', `/api/account/brief?p=${order.projectId}`, { cookie: client })
  ).json();
  assert.equal(brief.project.type, 'brand');
  assert.equal(brief.project.orderRef, order.ref);
  const answers = {
    businessName: 'Pura Olive',
    whatYouDo: 'Olive oil',
    brandGoals: ['logo', 'x'],
    consent: true,
  };
  const sent = await call(env, 'POST', `/api/account/brief/send?p=${order.projectId}`, {
    cookie: client,
    body: { answers },
  });
  assert.equal(sent.status, 200);
  assert.equal(env.sent.length, 2);
  assert.match(subjectOf(env.sent[1].raw), /^\[Brand brief\]/);
  const stored = await (
    await call(env, 'GET', `/api/account/brief?p=${order.projectId}`, { cookie: client })
  ).json();
  assert.deepEqual(stored.answers.brandGoals, ['logo']);
});
