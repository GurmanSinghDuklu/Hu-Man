/**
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
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'line_items[0][price_data][currency]': 'gbp',
        'line_items[0][price_data][unit_amount]': TIER_PRICES[tier],
        'line_items[0][price_data][product_data][name]': tier.charAt(0).toUpperCase() + tier.slice(1),
        'line_items[0][quantity]': '1',
        mode: 'payment',
        success_url: `${env.SITE_URL || 'https://humansoftwareagency.com'}/thanks/?session={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.SITE_URL || 'https://humansoftwareagency.com'}/get-started/`,
        customer_email: email,
        metadata: JSON.stringify({
          type: 'new_order',
          name,
          tier,
          service,
          website: website || '',
        }),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Stripe error:', error);
      return fail(500, 'Payment service error.');
    }

    const session = await response.json();
    return json({ url: session.url });
  } catch (error) {
    console.error('Order error:', error);
    return fail(500, 'Error creating checkout.');
  }
}
