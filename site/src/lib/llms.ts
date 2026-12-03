/**
 * The text of /llms.txt and /llms-full.txt (the llmstxt.org format): a plain Markdown account of
 * the studio for AI tools, built from the same data as the pages so it can never say something the
 * site doesn't. llms.txt is the short guide with links; llms-full.txt has every fact in one file.
 */
import { site } from '../config/site';
import { withBase } from '../config/paths';
import { pages, tierCount, type PageKey } from '../data/pages';
import { serviceAreas } from '../data/services';
import {
  tiers,
  fromPrice,
  priceOf,
  fastTrack,
  portfolioTiers,
  portfolioAddOns,
  portfolioExpress,
  carePlans,
  careRules,
  careFixPromise,
} from '../data/pricing';
import { faq, agenticFaq, checkFaq, contactFaq, portfolioFaq, brandFaq } from '../data/faq';
import { deliverables, brandSteps } from '../data/brandPage';
import { definition, ingredients } from '../data/agentic';
import { method, methodName, methodNote, checklist, compare, bonnet } from '../data/process';
import { projects } from '../data/projects';
import { mission, rules, promises } from '../data/about';

const abs = (path: string) => new URL(withBase(path), site.url).toString();
const plus = (text: string) => text.replace(/\s\+\s/g, ' and ');
const link = (key: PageKey) => `[${pages[key].label}](${abs(pages[key].path)})`;

const summary = `${site.fullName} is a software studio in ${site.location.town}, ${site.location.region}, UK. It designs and builds websites, e-commerce stores, mobile apps and custom software for individuals and small businesses, and looks after them after launch. Every site, from the ${fromPrice} Essential tier up, is agentic AI-ready as standard: fast, secure, and structured so people, search engines and AI agents can read it and act on it. A real person works with each client from the first call to long after launch.`;

const keyFacts = [
  `Name: ${site.fullName} (also written ${site.alternateNames.join(', ')})`,
  `Based in: ${site.location.town}, ${site.location.region}, United Kingdom (a service-area business; no public street address)`,
  `Locations: ${site.locations.join(' · ')}`,
  `Founded by: ${site.founderShort}`,
  'Works: in person in Leeds and West Yorkshire, remotely across the UK and worldwide',
  `Founded: ${site.founded}`,
  `Website prices: from ${fromPrice} to ${priceOf('growth')} in ${tierCount} fixed tiers; custom apps and portals priced on application`,
  `Contact: ${site.contact.email}, ${site.contact.phone}`,
  `Instagram: ${site.contact.instagram}`,
  'Free offer: a free AI check of an existing website, reviewed by a person, with a reply within 48 hours',
];

const pageKeys: PageKey[] = [
  'index',
  'services',
  'pricing',
  'agentic-ai-ready',
  'free-ai-check',
  'how-we-build',
  'business-websites',
  'web-design-leeds',
  'web-design-manchester',
  'guides',
  'guide-website-cost-leeds',
  'guide-squarespace-or-custom',
  'guide-google-and-chatgpt',
  'guide-moving-website',
  'guide-ai-enquiry-assistant',
  'work-essence',
  'work-calculator',
  'portfolio',
  'brand',
  'about',
  'contact',
];

/** How a person or an AI agent can make an enquiry without a mail app. */
const actions = () => [
  `- Send an enquiry: POST ${abs('/api/enquiry')} with JSON or form fields name, email and message (optional: topic, website, phone, tier, concept, service). topic is one of ai-check, website, idea, tier, other; for ai-check, website is required and message is optional; message is also optional when a service is given. A person reads every enquiry and replies by email. GET the same URL for the full field list.`,
  `- Ask for a free AI check: the same endpoint with topic "ai-check" and website, or the form at ${abs('/free-ai-check/')}.`,
  `- Contact page with a form, phone and email: ${abs('/contact/')}`,
];

export function llmsTxt(): string {
  return [
    `# ${site.fullName}`,
    '',
    `> ${summary}`,
    '',
    ...keyFacts.map((fact) => `- ${fact}`),
    '',
    '## Pages',
    '',
    ...pageKeys.map(
      (key) =>
        `- ${link(key)}: ${pages[key].description} Markdown: ${abs(`${pages[key].path}index.html.md`)}`,
    ),
    // The live Worker (worker/pages.js) answers this; the GitHub Pages preview has no Worker.
    ...(import.meta.env.BASE_URL === '/'
      ? [
          '',
          'Every page above also returns its Markdown copy when requested with `Accept: text/markdown`.',
        ]
      : []),
    '',
    '## Services',
    '',
    ...serviceAreas.map((area) => `- ${plus(area.title)}: ${area.short}`),
    '',
    '## Actions',
    '',
    ...actions(),
    '',
    '## Optional',
    '',
    `- [Full details for AI tools](${abs('/llms-full.txt')}): every service, price, build stage and answer, then the full text of every page, in one file`,
    `- ${link('privacy')}: no tracking on this site, and no cookies on its public pages`,
    `- ${link('cookies')}: public pages set no cookies; logging in to an account sets one login cookie`,
    `- ${link('terms')}: terms for client work (fixed quotes, 50% deposit, three revision rounds, ownership on final payment)`,
    `- ${link('user-agreement')}: terms for using the website, its forms and the enquiry endpoint; crawlers and AI assistants are welcome`,
    '',
  ].join('\n');
}

export function llmsFullTxt(): string {
  const out: string[] = [
    `# ${site.fullName}`,
    '',
    `> ${summary}`,
    '',
    `Source: ${abs('/')}. Everything here is also on the website; prices are in pounds sterling (GBP) and are the current published prices.`,
    '',
    '## Key facts',
    '',
    ...keyFacts.map((fact) => `- ${fact}`),
    '',
    '## Actions',
    '',
    ...actions(),
    '',
    `## What is an agentic AI-ready website? (${link('agentic-ai-ready')})`,
    '',
    definition,
    '',
    'What it takes:',
    '',
    ...ingredients.map((item, i) => `${i + 1}. ${item.title}: ${item.text}`),
    '',
    `Every website we build, from the ${fromPrice} Essential tier up, is agentic AI-ready as standard.`,
    '',
    ...agenticFaq.flatMap((item) => [`### ${item.q}`, '', item.a, '']),
    `## Free AI check (${link('free-ai-check')})`,
    '',
    'A free, no-obligation check, done by a person, of whether ChatGPT, Perplexity, Gemini, Claude, Copilot and Google’s AI Overviews recommend a business for its main search, who they recommend instead, whether AI crawlers can reach the site, whether its facts are clear and machine-readable, mobile speed and security basics. The findings and what to fix first come back by email within 48 hours.',
    '',
    ...checkFaq.flatMap((item) => [`### ${item.q}`, '', item.a, '']),
    '## About',
    '',
    `Our mission: give everyone, from sole traders to growing businesses, high-performing software and the kind of care you only get from a person who knows the project. AI helps us build faster. People make sure it’s right. (${link('about')})`,
    '',
    ...mission.map((m) => `- ${m.title}: ${m.text}`),
    '',
    '### Four rules we build by',
    '',
    ...rules.map((r) => `- ${r.title}: ${r.text}`),
    '',
    '### Our promise: if we get it wrong, we put it right',
    '',
    ...promises.map((p) => `- ${p.title}: ${p.text}`),
    '',
    `## Services (${link('services')})`,
    '',
    'Projects are paid once and the client owns them. Ongoing work marked "care plan" is covered by a monthly care plan.',
    '',
  ];
  for (const area of serviceAreas) {
    out.push(`### ${plus(area.title)}`, '', area.short, '');
    for (const item of area.items) out.push(`- ${item.text}${item.care ? ' (care plan)' : ''}`);
    out.push('');
  }
  out.push(
    `## Pricing (${link('pricing')})`,
    '',
    'Pay once. Every tier includes a person from first call to launch, three revision rounds and full ownership. Move up a tier any time and only pay the difference.',
    '',
    '| Tier | Price | What it is | What is included | Timeline |',
    '| --- | --- | --- | --- | --- |',
    ...tiers.map(
      (t) =>
        `| ${t.name} | ${t.price === 'Bespoke' ? 'Bespoke (price on application)' : t.price} | ${t.what}${t.tag ? ` (${t.tag})` : ''} | ${t.includes.join('; ')} | ${t.timeline} |`,
    ),
    '',
    `${fastTrack.title}: ${fastTrack.text}`,
    '',
    '### Care plans (monthly)',
    '',
    '| Plan | Price | What is included | For |',
    '| --- | --- | --- | --- |',
    ...carePlans.map((c) => `| ${c.name} | ${c.price} | ${c.includes.join('; ')} | ${c.forWho} |`),
    '',
    careRules,
    '',
    `Fix promise: ${careFixPromise}`,
    '',
    `## Portfolio and CV websites (${link('portfolio')})`,
    '',
    'Personal sites for individuals: job seekers, graduates, creatives and freelancers. We do not promise jobs, interviews or any result with applicant tracking systems.',
    '',
    ...portfolioTiers.flatMap((t) => [
      `### ${t.name}${t.tag ? ` (${t.tag})` : ''}: ${t.price}, ${t.timeline}`,
      '',
      `${t.summary}.`,
      '',
      ...t.includes.map((i) => `- ${i}`),
      '',
    ]),
    `Add-ons: ${portfolioAddOns.join('; ')}.`,
    '',
    `${portfolioExpress.title} (${portfolioExpress.price}): ${portfolioExpress.text}`,
    '',
    '### Questions about the CV designs',
    '',
    ...portfolioFaq.flatMap((item) => [`#### ${item.q}`, '', item.a, '']),
    `## Brand identity (${link('brand')})`,
    '',
    'Logo, type, colour, mockups and guidelines drawn by people. The page shows 131 original Concept directions, five complete Concept case studies (Pura, Latte, Kira Fit, Chancery & Hart and The Physio Lab) and a brand board: collect inspiration, pick a palette, logo direction and typeface, see mockups with your own name, then sign in to send it to us. A person replies. Prices are agreed on a free 1-hour call, not published.',
    '',
    'What a brand identity can include (exact deliverables are agreed on the call):',
    '',
    ...deliverables.map((d) => `- ${d.title}`),
    '',
    'How it works:',
    '',
    ...brandSteps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`),
    '',
    '### Questions about brand identity',
    '',
    ...brandFaq.flatMap((item) => [`#### ${item.q}`, '', item.a, '']),
    `## How we build (${link('how-we-build')})`,
    '',
    `${methodName} A person signs off each step.`,
    '',
    ...method.map((s, i) => `${i + 1}. ${s.title} (${s.when}): ${s.text}`),
    '',
    methodNote,
    '',
    '### What is under the bonnet',
    '',
    ...bonnet.map((b) => `- ${b.title}: ${b.text}`),
    '',
    '### Every site passes this checklist before go-live (checked by a person, not just automated)',
    '',
    ...checklist.map((c) => `- ${c}`),
    '',
    '### One-prompt AI site compared with a Hu/man build',
    '',
    ...compare.map(
      ([what, prompt, us]) =>
        `- ${plus(what)}: a one-prompt site is "${prompt}"; a Hu/man build is "${us}".`,
    ),
    '',
    'AI tools are useful, and we use them too. The difference is the work around them. No one can guarantee a place in AI answers; we do the groundwork properly.',
    '',
    `## Our work (${link('about')}, section Our work)`,
    '',
    ...projects.map(
      (p) =>
        `- ${p.name}${p.url ? ` (${p.url})` : ''}: ${p.summary} ${p.live ? 'Live.' : 'Concept, not live.'}`,
    ),
    '',
    '## Frequently asked questions',
    '',
  );
  for (const item of faq) out.push(`### ${item.q}`, '', item.a, '');
  out.push(
    '## Contact',
    '',
    `- Email: ${site.contact.email}`,
    `- Phone: ${site.contact.phone}`,
    `- Instagram: ${site.contact.instagram}`,
    `- Website: ${abs('/')}`,
    '',
    ...contactFaq.flatMap((item) => [`### ${item.q}`, '', item.a, '']),
  );
  return out.join('\n');
}
