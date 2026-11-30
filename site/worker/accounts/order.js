/**
 * NOT WIRED IN (2026-11-30): the old public "pay at order time" Stripe checkout. The checkout is now
 * order-now-pay-later (orders.js); kept for reference until the later pay step is settled.
 *
 * New customer checkout: POST /api/order
 * Form: { name, email, tier, service, website }
 * Creates Stripe Checkout session for the tier's full price.
 * On payment (webhook), creates a project in D1 and emails confirmation.
 */
import { json, fail, readJson } from './http.js';

const TIER_PRICES = {
  essential: 31800,
  start: 44600,
  launch: 93200,
  growth: 224000,
};

export async function handleOrder(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/order') return null;
  if (request.method !== 'POST') return fail(405);

  const body = (await readJson(request)) ?? {};
  const { name, email, tier, service, website } = body;

  if (!name?.trim() || !email?.trim() || !tier || !service?.trim()) {
    return fail(400, 'Missing required fields.');
  }
  if (!TIER_PRICES[tier]) {
    return fail(400, 'Invalid tier.');
  }

  if (!env.STRIPE_SECRET_KEY) {
    return fail(503, 'Payment not available. Contact us for details.');
  }

  try {
    const auth = btoa(`${env.STRIPE_SECRET_KEY}:`);
    const params = new URLSearchParams();
    params.append('line_items[0][price_data][currency]', 'gbp');
    params.append('line_items[0][price_data][unit_amount]', String(TIER_PRICES[tier]));
    params.append(
      'line_items[0][price_data][product_data][name]',
      tier.charAt(0).toUpperCase() + tier.slice(1),
    );
    params.append('line_items[0][price_data][product_data][tax_code]', 'txcd_10200000');
    params.append('line_items[0][quantity]', '1');
    params.append('mode', 'payment');
    params.append(
      'success_url',
      `${env.SITE_URL || 'https://humansoftwareagency.com'}/thanks/?session={CHECKOUT_SESSION_ID}`,
    );
    params.append(
      'cancel_url',
      `${env.SITE_URL || 'https://humansoftwareagency.com'}/get-started/`,
    );
    params.append('customer_email', email);
    params.append('metadata[type]', 'new_order');
    params.append('metadata[name]', name);
    params.append('metadata[tier]', tier);
    params.append('metadata[service]', service);
    params.append('metadata[website]', website || '');

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Stripe error status:', response.status, response.statusText);
      console.error('Stripe error body:', error);
      return fail(400, error || `Stripe error: ${response.status}`);
    }

    const session = await response.json();
    if (!session.url) {
      console.error('No URL in session:', session);
      return fail(500, 'No session URL returned.');
    }
    return json({ url: session.url });
  } catch (error) {
    console.error('Order error:', error.message, error.stack);
    return fail(500, error.message || 'Error creating checkout.');
  }
}
