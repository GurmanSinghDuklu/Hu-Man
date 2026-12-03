/**
 * Every page's search and sharing details in one place: the <title>, meta description, the
 * breadcrumb label, the headline on its social image, and the schema type. The pages, the schema,
 * the social images (scripts/generate-og-images.mjs) and llms.txt all read from here.
 *
 * Titles stay under 60 characters and descriptions near 150, so search results show them whole.
 */
import { fromPrice, priceOf, tiers, portfolioTiers } from './pricing';
import { checklist } from './process';

export type PageKey =
  | 'index'
  | 'services'
  | 'pricing'
  | 'get-started'
  | 'business-websites'
  | 'portfolio'
  | 'brand'
  | 'about'
  | 'how-we-build'
  | 'agentic-ai-ready'
  | 'free-ai-check'
  | 'web-design-leeds'
  | 'web-design-manchester'
  | 'guides'
  | 'guide-website-cost-leeds'
  | 'guide-squarespace-or-custom'
  | 'guide-google-and-chatgpt'
  | 'guide-moving-website'
  | 'guide-ai-enquiry-assistant'
  | 'work-essence'
  | 'work-calculator'
  | 'contact'
  | 'thanks'
  | 'start'
  | 'privacy'
  | 'cookies'
  | 'terms'
  | 'user-agreement'
  | 'portfolio-start'
  | 'auth-done'
  | 'login'
  | 'account'
  | 'account-setup'
  | 'account-brief'
  | 'admin'
  | 'admin-client'
  | '404';

export interface PageInfo {
  key: PageKey;
  /** Path from the site root, with the trailing slash. */
  path: string;
  title: string;
  description: string;
  /** Breadcrumb and llms.txt link text. */
  label: string;
  /** The headline on the page's social image. */
  ogHeadline: string;
  /** The schema.org type of the page itself. */
  schemaType: 'WebPage' | 'AboutPage' | 'CollectionPage' | 'FAQPage' | 'ContactPage';
  /** Kept out of search results, the sitemap and llms.txt (404, the form's thank-you page). */
  noindex?: boolean;
  /** A middle step in the breadcrumb (guides sit under Guides, case studies under Our work). */
  parent?: { label: string; path: string };
}

const words = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];
export const tierCount = words[tiers.length] ?? String(tiers.length);

export const pages: Record<PageKey, PageInfo> = {
  index: {
    key: 'index',
    path: '/',
    // Gurman's chosen home title (2026-10-13).
    title: 'Hu/man Software Agency | Your human in the loop.',
    description:
      'Leeds studio for websites, apps and software: agentic AI-ready as standard, with a real person from first call to long after launch. Free AI check.',
    label: 'Home',
    ogHeadline: 'Got an idea? We’ll build it, and build it to be found by AI.',
    schemaType: 'WebPage',
  },
  services: {
    key: 'services',
    path: '/services/',
    title: 'Websites, apps and software in Leeds | Hu/man',
    description:
      'Websites, e-commerce, mobile apps, branding and custom software from a Leeds studio, plus domains, hosting and support. A real person, start to finish.',
    label: 'Services',
    ogHeadline: 'Everything under one roof.',
    schemaType: 'WebPage',
  },
  pricing: {
    key: 'pricing',
    path: '/pricing/',
    title: `Website prices from ${fromPrice} | Hu/man, Leeds`,
    description: `Website prices from ${fromPrice} to ${priceOf('growth')} in ${tierCount} fixed tiers, plus custom apps and portals. Pay once, own it, and move up a tier by paying the difference.`,
    label: 'Pricing',
    ogHeadline: `Start at ${fromPrice}. Grow from there.`,
    schemaType: 'WebPage',
  },
  'get-started': {
    key: 'get-started',
    path: '/get-started/',
    title: 'Select your portfolio or brand | Hu/man',
    description:
      'Select a portfolio design or a brand direction, create a free account and add your details. No payment today: we review it and get in touch within 1 working day.',
    label: 'Order',
    ogHeadline: 'Select it. No payment today.',
    schemaType: 'WebPage',
    noindex: true,
  },
  portfolio: {
    key: 'portfolio',
    path: '/portfolio/',
    title: `Portfolio and CV websites from ${portfolioTiers[0].price} | Hu/man`,
    description: `Personal portfolio and CV websites for job seekers, graduates, creatives and freelancers, from ${portfolioTiers[0].price}. Mobile-first, readable by search and AI, with a PDF CV.`,
    label: 'Portfolio sites',
    ogHeadline: 'Be remembered, not just screened.',
    schemaType: 'WebPage',
  },
  brand: {
    key: 'brand',
    path: '/brand/',
    title: 'Brand identity by people, not prompts | Hu/man',
    description:
      'Logo, type, colour, mockups and guidelines drawn by people. Browse 131 concept directions, build a brand board, then talk it through on a free 1-hour call.',
    label: 'Brand identity',
    ogHeadline: 'Anyone can prompt a logo. Not everyone should.',
    schemaType: 'WebPage',
  },
  'business-websites': {
    key: 'business-websites',
    path: '/business-websites/',
    title: 'Business websites that fit your business | Hu/man',
    description:
      'Not too basic, not too much. We talk to you first, then build the website and software that suits your business and the people who use it.',
    label: 'Business websites',
    ogHeadline: 'The right fit, not the biggest.',
    schemaType: 'WebPage',
  },
  about: {
    key: 'about',
    path: '/about/',
    title: 'About Hu/man, a Leeds software studio, and FAQ',
    description:
      'Hu/man is a Leeds software studio building fast, secure, agentic AI-ready websites and apps, with a real person beside you. Plus your questions answered.',
    label: 'About',
    ogHeadline: 'Built by humans. Made to last.',
    schemaType: 'AboutPage',
  },
  'how-we-build': {
    key: 'how-we-build',
    path: '/how-we-build/',
    title: 'How we build fast, secure, AI-ready sites | Hu/man',
    description: `Not AI slop: one five-step method a human signs off, the technology under every build, and the ${checklist.length}-point checklist every site passes before it goes live.`,
    label: 'How we build',
    ogHeadline: 'Not AI slop.',
    schemaType: 'WebPage',
  },
  'agentic-ai-ready': {
    key: 'agentic-ai-ready',
    path: '/agentic-ai-ready/',
    title: 'What is an agentic AI-ready website? | Hu/man',
    description:
      'An agentic AI-ready website is one people, search engines and AI agents can read, trust and act on. What it means, what it takes, and how to check yours.',
    label: 'Agentic AI-ready',
    ogHeadline: 'What is an agentic AI-ready website?',
    schemaType: 'FAQPage',
  },
  'free-ai-check': {
    key: 'free-ai-check',
    path: '/free-ai-check/',
    title: 'Free AI check: is AI recommending you? | Hu/man',
    description:
      'Find out whether ChatGPT, Perplexity, Gemini and Google’s AI Overviews recommend your business, and what to fix. Free, no obligation, checked by a person.',
    label: 'Free AI check',
    ogHeadline: 'Is AI recommending your competitors?',
    schemaType: 'FAQPage',
  },
  'web-design-leeds': {
    key: 'web-design-leeds',
    path: '/web-design-leeds/',
    title: 'Web design in Leeds, met in person | Hu/man',
    description: `A Leeds software studio. We meet you in person across Leeds and West Yorkshire, then build a fast, agentic AI-ready website, from ${fromPrice}.`,
    label: 'Web design in Leeds',
    ogHeadline: 'Websites for Leeds businesses, made in Leeds.',
    schemaType: 'WebPage',
  },
  'web-design-manchester': {
    key: 'web-design-manchester',
    path: '/web-design-manchester/',
    title: 'Web design in Manchester, met in person | Hu/man',
    description: `We meet Manchester businesses in person, then build fast, agentic AI-ready websites at fixed prices, from ${fromPrice}. A Leeds studio, an hour away.`,
    label: 'Web design in Manchester',
    ogHeadline: 'Manchester businesses, met in person.',
    schemaType: 'WebPage',
  },
  // Guides (docs/04 "Content plan"; words in src/data/guides.ts, draft awaiting sign-off).
  guides: {
    key: 'guides',
    path: '/guides/',
    title: 'Guides for small business websites | Hu/man',
    description:
      'Straight answers on website costs, Squarespace or custom, moving without losing rankings, getting found by Google and ChatGPT, and what AI assistants can do.',
    label: 'Guides',
    ogHeadline: 'Straight answers for small business websites.',
    schemaType: 'CollectionPage',
  },
  'guide-website-cost-leeds': {
    key: 'guide-website-cost-leeds',
    path: '/guides/website-cost-leeds/',
    title: 'How much does a website cost in Leeds? | Hu/man',
    description: `What a small business website costs in Leeds, what moves the price, the running costs after launch and what to ask before you pay. Ours start at ${fromPrice}.`,
    label: 'How much does a website cost in Leeds?',
    ogHeadline: 'How much does a website cost in Leeds?',
    schemaType: 'WebPage',
    parent: { label: 'Guides', path: '/guides/' },
  },
  'guide-squarespace-or-custom': {
    key: 'guide-squarespace-or-custom',
    path: '/guides/squarespace-or-custom-website/',
    title: 'Squarespace or a custom website? | Hu/man',
    description:
      'When Squarespace or Wix is the right choice, where builders hold a small business back, what a custom site changes, and how to move off one safely.',
    label: 'Squarespace or a custom website?',
    ogHeadline: 'Squarespace or a custom website?',
    schemaType: 'WebPage',
    parent: { label: 'Guides', path: '/guides/' },
  },
  'guide-google-and-chatgpt': {
    key: 'guide-google-and-chatgpt',
    path: '/guides/get-recommended-by-google-and-chatgpt/',
    title: 'Getting recommended by Google and ChatGPT | Hu/man',
    description:
      'What actually helps a small business appear in Google’s AI Overviews and ChatGPT, what Google itself says, and why nobody can promise a place.',
    label: 'How to get recommended by Google and ChatGPT',
    ogHeadline: 'Getting recommended by Google and ChatGPT.',
    schemaType: 'WebPage',
    parent: { label: 'Guides', path: '/guides/' },
  },
  'guide-moving-website': {
    key: 'guide-moving-website',
    path: '/guides/move-website-without-losing-rankings/',
    title: 'Move your website without losing rankings | Hu/man',
    description:
      'A checklist for moving a small business website: keep addresses, map 301 redirects, check indexing, and what to watch in Search Console after the move.',
    label: 'How to move your website without losing rankings',
    ogHeadline: 'Move your website without losing rankings.',
    schemaType: 'WebPage',
    parent: { label: 'Guides', path: '/guides/' },
  },
  'guide-ai-enquiry-assistant': {
    key: 'guide-ai-enquiry-assistant',
    path: '/guides/ai-enquiry-assistant-small-business/',
    title: 'What an AI enquiry assistant can do | Hu/man',
    description:
      'What an AI enquiry assistant can and can’t do for a barber, salon or electrician, with examples, and how to run one honestly and safely.',
    label: 'What an AI enquiry assistant can and can’t do',
    ogHeadline: 'What an AI enquiry assistant can and can’t do.',
    schemaType: 'WebPage',
    parent: { label: 'Guides', path: '/guides/' },
  },
  // Case studies of the real projects (src/data/caseStudies.ts, draft awaiting sign-off).
  'work-essence': {
    key: 'work-essence',
    path: '/work/essence/',
    title: 'Essence Hair: salon website case study | Hu/man',
    description:
      'How we built a live, photo-led website for Essence Hair & Academy, a hair studio: clear services, a gallery and academy page, and booking one tap away.',
    label: 'Essence Hair',
    ogHeadline: 'Essence Hair: a photo-led salon website.',
    schemaType: 'WebPage',
    parent: { label: 'Our work', path: '/about/#work' },
  },
  'work-calculator': {
    key: 'work-calculator',
    path: '/work/the-calculator-app/',
    title: 'The Calculator App: redesign case study | Hu/man',
    description:
      'How we redesigned The Calculator App: 130+ free UK and US calculators with instant search, featured tools, category hubs and answers people search for.',
    label: 'The Calculator App',
    ogHeadline: 'The Calculator App: 130+ calculators, redesigned.',
    schemaType: 'WebPage',
    parent: { label: 'Our work', path: '/about/#work' },
  },
  contact: {
    key: 'contact',
    path: '/contact/',
    title: 'Contact Hu/man Software Agency, Leeds',
    description:
      'Tell us about your website, app or idea. A real person reads every message and replies by email. Or call us. Based in Leeds, working UK-wide.',
    label: 'Contact',
    ogHeadline: 'Talk to a human.',
    schemaType: 'ContactPage',
  },
  thanks: {
    key: 'thanks',
    path: '/thanks/',
    title: 'Thanks for your message | Hu/man',
    description: 'Your message has been sent. A real person will reply by email.',
    label: 'Thanks',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  start: {
    key: 'start',
    path: '/start/',
    title: 'Start your project | Hu/man',
    description:
      'Websites, apps and portfolios designed around you, not a template. Tell us what you need and a real person replies within 48 hours.',
    label: 'Start',
    ogHeadline: 'Your business starts with a human.',
    // The landing page for ads and links; indexed since 2026-11-11 (Gurman's call).
    schemaType: 'WebPage',
  },
  privacy: {
    key: 'privacy',
    path: '/privacy/',
    title: 'Privacy notice | Hu/man Software Agency',
    description:
      'How the Hu/man website handles your information: no tracking, and what happens when you email, call or message us, or log in as a client.',
    label: 'Privacy notice',
    ogHeadline: 'Privacy notice.',
    schemaType: 'WebPage',
  },
  cookies: {
    key: 'cookies',
    path: '/cookies/',
    title: 'Cookie policy | Hu/man Software Agency',
    description:
      'Public pages set no cookies and run no tracking. The one login cookie for clients, and the security cookie our host may set.',
    label: 'Cookie policy',
    ogHeadline: 'Cookie policy.',
    schemaType: 'WebPage',
  },
  terms: {
    key: 'terms',
    path: '/terms/',
    title: 'Terms and conditions | Hu/man Software Agency',
    description:
      'How working with Hu/man works: fixed quotes, a 50% deposit, three revision rounds, who owns the work, cancelling and what we don’t promise.',
    label: 'Terms and conditions',
    ogHeadline: 'Terms and conditions.',
    schemaType: 'WebPage',
  },
  'user-agreement': {
    key: 'user-agreement',
    path: '/user-agreement/',
    title: 'User agreement | Hu/man Software Agency',
    description:
      'The rules for using the Hu/man website, its forms and its enquiry endpoint, including what crawlers and AI assistants may do with our content.',
    label: 'User agreement',
    ogHeadline: 'User agreement.',
    schemaType: 'WebPage',
  },
  // The client area (worker/accounts/): never indexed, never in the sitemap or llms files.
  'portfolio-start': {
    key: 'portfolio-start',
    path: '/portfolio/start/',
    title: 'Start your portfolio | Hu/man',
    description:
      'Choose a portfolio design and send your details and CV, or chat with us first. A real person replies within 48 hours.',
    label: 'Start your portfolio',
    ogHeadline: 'Your experience, made visible.',
    schemaType: 'WebPage',
    noindex: true,
  },
  'auth-done': {
    key: 'auth-done',
    path: '/auth/done/',
    title: 'Signing you in | Hu/man',
    description: 'Finishing signing in with Google or Microsoft.',
    label: 'Signing in',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  login: {
    key: 'login',
    path: '/login/',
    title: 'Client login | Hu/man',
    description: 'Log in to your Hu/man account, or create one.',
    label: 'Client login',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  account: {
    key: 'account',
    path: '/account/',
    title: 'Your account | Hu/man',
    description: 'Your Hu/man project and brief.',
    label: 'Your account',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  'account-setup': {
    key: 'account-setup',
    path: '/account/setup/',
    title: 'Set up your account | Hu/man',
    description: 'Choose a password for your Hu/man client account.',
    label: 'Set up your account',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  'account-brief': {
    key: 'account-brief',
    path: '/account/brief/',
    title: 'Your project brief | Hu/man',
    description: 'Tell us what you want and send what we need to build it.',
    label: 'Your project brief',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  admin: {
    key: 'admin',
    path: '/admin/',
    title: 'Clients | Hu/man admin',
    description: 'Hu/man clients, setup links and briefs.',
    label: 'Clients',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  'admin-client': {
    key: 'admin-client',
    path: '/admin/client/',
    title: 'Client | Hu/man admin',
    description: 'A Hu/man client, their brief and their files.',
    label: 'Client',
    ogHeadline: 'Talk to a human.',
    schemaType: 'WebPage',
    noindex: true,
  },
  '404': {
    key: '404',
    path: '/404/',
    title: 'Page not found | Hu/man Software Agency',
    description: 'This page could not be found.',
    label: 'Page not found',
    ogHeadline: 'Got an idea? We’ll build it, and build it to be found by AI.',
    schemaType: 'WebPage',
    noindex: true,
  },
};
