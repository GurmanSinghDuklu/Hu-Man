/**
 * What a customer can order from the checkout (/get-started/), shared by the page and the Worker
 * (worker/accounts/orders.js) so both price and validate the same way. Written in plain, erasable
 * TypeScript so Node's tests and wrangler can load it directly.
 *
 * Nothing is charged when an order is placed: the total is "to pay later", from their account, after
 * we've reviewed it and they've seen a preview. Prices come only from src/data/pricing.ts.
 * Brand identity has no prices: it is agreed after a free consultation.
 */
import { portfolioTiers, portfolioExpress, cvRewrite, keepLive } from './pricing.ts';
import { gallery, caseStudies } from './brandStudio.ts';

export type OrderService = 'portfolio' | 'brand';

/** "£1,234", "+£110" or "£64/year" as whole pence (the leading amount only). */
export const penceOf = (price: string): number =>
  Math.round(parseFloat(price.replace(/[^0-9.]/g, '')) * 100);

export const money = (pence: number): string =>
  `£${(pence / 100).toLocaleString('en-GB', {
    minimumFractionDigits: pence % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

export interface OrderAddOn {
  id: 'cv-rewrite' | 'keep-live';
  label: string;
  /** Whole pence. */
  pence: number;
  /** Charged every year rather than once. */
  yearly: boolean;
}

export const portfolioAddOnOptions: OrderAddOn[] = [
  { id: 'cv-rewrite', label: cvRewrite.name, pence: penceOf(cvRewrite.price), yearly: false },
  { id: 'keep-live', label: keepLive.name, pence: penceOf(keepLive.price), yearly: true },
];

/** Express is offered on this tier only (docs/02). */
export const EXPRESS_TIER = 'profile';
export const expressOption = {
  label: portfolioExpress.title,
  pence: penceOf(portfolioExpress.price),
  text: portfolioExpress.text,
};

/** How a tier is written on a project ("Portfolio: Portfolio Pro"), as src/data/brief.ts expects. */
export const tierLabel = (tierId: string): string | null => {
  const tier = portfolioTiers.find((t) => t.id === tierId);
  return tier ? `Portfolio: ${tier.name}` : null;
};

export interface PortfolioSelection {
  tier: string;
  addons: string[];
  express: boolean;
}

export interface PricedOrder {
  tierName: string;
  addons: OrderAddOn[];
  express: boolean;
  /** Everything charged once, in whole pence. */
  oncePence: number;
  /** Charged each year, in whole pence. */
  yearlyPence: number;
}

/** Cleans a selection (unknown add-ons dropped, Express only on its tier) and prices it. */
export function priceOrder(raw: Partial<PortfolioSelection>): PricedOrder | null {
  const tier = portfolioTiers.find((t) => t.id === raw.tier);
  if (!tier) return null;
  const wanted = new Set(Array.isArray(raw.addons) ? raw.addons : []);
  const addons = portfolioAddOnOptions.filter((a) => wanted.has(a.id));
  const express = raw.express === true && tier.id === EXPRESS_TIER;
  const oncePence =
    penceOf(tier.price) +
    addons.filter((a) => !a.yearly).reduce((n, a) => n + a.pence, 0) +
    (express ? expressOption.pence : 0);
  const yearlyPence = addons.filter((a) => a.yearly).reduce((n, a) => n + a.pence, 0);
  return { tierName: tier.name, addons, express, oncePence, yearlyPence };
}

/** Brand directions someone can choose: the five case studies, then the gallery. 'own' = their own. */
export interface BrandDirection {
  id: string;
  name: string;
  group: 'Case study' | 'Gallery';
}
export const brandDirections: BrandDirection[] = [
  ...caseStudies.map((c) => ({ id: c.id, name: c.name, group: 'Case study' as const })),
  ...gallery
    .filter((g) => !caseStudies.some((c) => c.id === g.slug))
    .map((g) => ({ id: g.slug, name: g.name, group: 'Gallery' as const })),
];
export const OWN_DIRECTION = 'own';
export const directionName = (id: string): string | null =>
  id === OWN_DIRECTION
    ? 'Our own direction'
    : (brandDirections.find((d) => d.id === id)?.name ?? null);

/** The checkout's address for a selection, used by every "Select" button. */
export const checkoutPath = (
  params: Record<string, string | undefined>,
  base = '/get-started/',
): string => {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) q.set(key, value);
  const text = q.toString();
  return text ? `${base}?${text}` : base;
};
