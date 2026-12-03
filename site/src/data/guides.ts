/**
 * The guides under /guides/ (docs/04-seo-plan.md "Content plan", 3 Dec 2026). Draft copy awaiting
 * Gurman's sign-off. Each guide is one page: its words, FAQ (which also feeds the page's FAQPage
 * schema and llms-full.txt) and the pages it links to.
 *
 * Rules for this file: prices only through src/data/pricing.ts, so a guide can never quote an old
 * price; no market averages or statistics without a source we can link; no promises of rankings,
 * AI answers or sales; say plainly when something isn't the right fit for a reader.
 */
import type { FaqItem } from './faq';
import { carePlanFrom, fromPrice, priceOf, tiers } from './pricing';

export type GuideKey =
  | 'guide-website-cost-leeds'
  | 'guide-squarespace-or-custom'
  | 'guide-google-and-chatgpt'
  | 'guide-moving-website'
  | 'guide-ai-enquiry-assistant';

export interface GuideSection {
  title: string;
  paragraphs?: string[];
  /** A plain list after the paragraphs. */
  list?: string[];
  /** Paragraphs after the list. */
  after?: string[];
}

export interface Guide {
  key: GuideKey;
  slug: string;
  /** The h1. */
  title: string;
  /** One short paragraph under the h1: the answer first. */
  lede: string;
  /** Shown as "Updated …" and used as the schema's dates (ISO). */
  published: string;
  updated: string;
  /** Minutes to read, rounded. Worked out from the words below. */
  minutes?: number;
  sections: GuideSection[];
  faq: FaqItem[];
  /** Pages to read next: path and link text (link text says where it goes). */
  next: { path: string; text: string }[];
  /** Outside sources the guide relies on: shown at the foot as a short list. */
  sources?: { url: string; text: string }[];
}

const tierLines = tiers.map((t) =>
  t.id === 'custom'
    ? `${t.name}: ${t.what.toLowerCase()}, priced after a call.`
    : `${t.name}, ${t.price}: ${t.what.charAt(0).toLowerCase()}${t.what.slice(1)}. ${t.timeline}.`,
);

const guideList: Guide[] = [
  {
    key: 'guide-website-cost-leeds',
    slug: 'website-cost-leeds',
    title: 'How much does a website cost in Leeds?',
    lede: `It depends on what the site has to do. With us, a one-page site is ${fromPrice} and a full build with online booking, payments and an AI enquiry agent is ${priceOf('growth')}, each at a fixed price agreed before work starts. Here is what moves the price up or down, and what to ask any web designer before you pay.`,
    published: '2026-12-03',
    updated: '2026-12-03',
    sections: [
      {
        title: 'Our prices, in full',
        paragraphs: [
          'We publish our prices so you can compare before you call anyone. Every website below is paid for once, with no monthly fee unless you choose a care plan:',
        ],
        list: tierLines,
        after: [
          'Every tier is mobile-first and agentic AI-ready, meaning search engines and AI tools can read the business name, services, prices and area straight from the page.',
        ],
      },
      {
        title: 'What makes a website cost more',
        paragraphs: [
          'Two sites can look similar and cost very different amounts. The price follows the work, and these are the things that add work:',
        ],
        list: [
          'Number of pages. A one-page site is quicker to plan, write and test than ten service pages.',
          'Custom design. A design drawn for your business takes longer than adapting a layout.',
          'Features that handle money or appointments. Online booking, deposits and payments need setting up with a provider such as Stripe, Square or SumUp, and testing end to end.',
          'Moving an old site. Keeping your page addresses or redirecting each one protects what you have built up in Google, and it takes time to map.',
          'Words and photos. If you send them ready, the job is faster. If they need writing or taking, that is extra work.',
          'AI features. An enquiry assistant has to be given your real information and tested against real questions before it goes live.',
        ],
      },
      {
        title: 'Costs after launch',
        paragraphs: [
          'A website has a few running costs, whoever builds it. Your domain name is renewed every year with the company you registered it with. Hosting has to be paid for by someone, and payment providers take a fee on each card payment.',
          `If you want us to look after it, our care plans start from ${carePlanFrom} and include hosting, security, backups and small changes. They run month to month and you can cancel any time.`,
        ],
      },
      {
        title: 'What to ask any web designer before you pay',
        list: [
          'Is the price fixed, and what exactly is included?',
          'How many rounds of changes are included?',
          'Will the domain name and accounts be in my name?',
          'Do I own the site once it is paid for, and can I move it to someone else?',
          'Is there a monthly fee, and what happens if I stop paying it?',
          'Who answers if something breaks after launch?',
        ],
        after: [
          'With us: the price is fixed after a free call, three rounds of revisions are included, your domain and accounts stay in your name, and once you have paid in full the site is yours.',
        ],
      },
    ],
    faq: [
      {
        q: 'What is the cheapest website you build?',
        a: `Essential, a one-page site, is ${fromPrice}. It is mobile-first, has a contact form and basic SEO, and is agentic AI-ready.`,
      },
      {
        q: 'Do you charge a monthly fee?',
        a: `No, websites are paid for once. A care plan is optional and starts from ${carePlanFrom}.`,
      },
      {
        q: 'Can I start small and add more later?',
        a: 'Yes. If you move up a tier later, you pay only the difference between the two prices.',
      },
      {
        q: 'Do you add VAT?',
        a: 'No. We are not registered for VAT, so no VAT is added to our prices.',
      },
    ],
    next: [
      { path: '/pricing/', text: 'See every tier on the pricing page' },
      { path: '/web-design-leeds/', text: 'Web design in Leeds, met in person' },
      { path: '/guides/squarespace-or-custom-website/', text: 'Squarespace or a custom website?' },
    ],
  },
  {
    key: 'guide-squarespace-or-custom',
    slug: 'squarespace-or-custom-website',
    title: 'Squarespace or a custom website?',
    lede: 'Squarespace is a good choice if you want to build and edit a site yourself and are happy with a monthly subscription. A custom site is the better choice when you want it fast, built around how your business works, readable by AI tools, and entirely yours. Here is how to tell which you are.',
    published: '2026-12-03',
    updated: '2026-12-03',
    sections: [
      {
        title: 'When Squarespace is the right choice',
        paragraphs: [
          'We would rather say this plainly than lose your trust. Website builders such as Squarespace and Wix are a sensible choice when:',
        ],
        list: [
          'you want to build the site yourself and enjoy doing it;',
          'you need something online this week and the budget is very small;',
          'a standard layout fits your business well enough;',
          'you are happy to keep paying the subscription for as long as the site is live.',
        ],
      },
      {
        title: 'Where builders start to hold you back',
        list: [
          'The subscription never ends. Stop paying and the site goes offline.',
          'You rent the platform. You can export some content, but the design and much of the structure stay with the platform, so moving away later usually means rebuilding.',
          'Templates look alike. Many businesses in the same trade end up on the same few designs.',
          'You get the platform’s choices for speed and code, and only the settings it offers for search and structured data.',
          'Booking, payments and enquiry handling have to fit the platform’s own tools or add-ons.',
        ],
      },
      {
        title: 'What a custom site changes',
        list: [
          'You own it. Once it is paid for, the files, the design made for you and the domain are yours, and any developer can work on it.',
          'It is built for speed, with only the code the page needs.',
          'It is built around your business: your services, your prices, how your customers book.',
          'It is agentic AI-ready: clear page structure and structured data, so search engines and AI tools can read who you are, what you do, what it costs and where you work.',
          'No platform subscription. You pay for hosting, and only for the help you choose.',
        ],
        after: [
          `The trade-off is the cost up front. Our websites start from ${fromPrice} for one page; a full multi-page build with custom design and an owner dashboard you edit yourself is ${priceOf('launch')}.`,
        ],
      },
      {
        title: 'Moving off Squarespace or Wix',
        paragraphs: [
          'Moving is mostly about not losing what Google already knows about you. We keep your page addresses where we can, and redirect every one that changes to its new home, then check them after launch. Moving off Wix or Squarespace with redirects is part of our Launch tier.',
        ],
      },
    ],
    faq: [
      {
        q: 'Is Squarespace bad for SEO?',
        a: 'No. Squarespace sites can rank. The limits are control: you get the speed, code and structured data options the platform offers, and no more.',
      },
      {
        q: 'Will I lose my Google rankings if I leave Squarespace?',
        a: 'Not if the move is done carefully: keep addresses where possible and redirect the rest. No one can promise rankings will stay identical, but redirects protect what you have earned.',
      },
      {
        q: 'Can I still edit a custom site myself?',
        a: `Yes. From our Launch tier (${priceOf('launch')}) you get your own owner dashboard to change words, prices and photos.`,
      },
    ],
    next: [
      {
        path: '/guides/move-website-without-losing-rankings/',
        text: 'How to move a website without losing rankings',
      },
      { path: '/pricing/', text: 'Compare our five tiers' },
      { path: '/agentic-ai-ready/', text: 'What agentic AI-ready means' },
    ],
  },
  {
    key: 'guide-google-and-chatgpt',
    slug: 'get-recommended-by-google-and-chatgpt',
    title: 'How to get your business recommended by Google and ChatGPT',
    lede: 'Nobody can promise that Google’s AI Overviews or ChatGPT will name your business. What you can do is make your business easy to find, easy to read and easy to trust, which is what search engines and AI tools draw on. Here is what actually helps, and what to be wary of.',
    published: '2026-12-03',
    updated: '2026-12-03',
    sections: [
      {
        title: 'What Google says',
        paragraphs: [
          'Google’s own guidance says there are no extra requirements to appear in AI Overviews or AI Mode, and no special optimisation for them. A page has to be indexed and eligible to show in search with a snippet, and the same fundamentals apply as for ordinary search: helpful, people-first content that is easy to crawl.',
        ],
      },
      {
        title: 'Let the crawlers in',
        paragraphs: [
          'An AI tool cannot recommend a page it was never allowed to read. Check three things:',
        ],
        list: [
          'Your robots.txt does not block search engines or the AI crawlers you want, such as OAI-SearchBot, which OpenAI uses to show sites in ChatGPT search.',
          'Your host or firewall is not blocking them. Some hosts and security services block AI crawlers by default, so check the settings rather than assume.',
          'Your site is in Google Search Console and Bing Webmaster Tools, with a sitemap submitted. Bing’s index also feeds Microsoft Copilot.',
        ],
      },
      {
        title: 'Say the facts plainly, on the page',
        paragraphs: [
          'Write down what a customer, or an AI, needs to know, in words rather than only in pictures:',
        ],
        list: [
          'your business name, what you do and where you work;',
          'your services, with prices or starting prices;',
          'opening hours and how to book or get a quote;',
          'answers to the questions people actually ask you.',
        ],
        after: [
          'Then add structured data (schema.org) that says the same thing in a form machines read directly. It must match what the page shows.',
        ],
      },
      {
        title: 'Look the same everywhere',
        paragraphs: [
          'Keep your name, phone number and area identical on your website, your Google Business Profile and any directories. Set up and verify a Google Business Profile, choose the most specific category, and add your services and real photos. Ask happy customers for genuine reviews and reply to them. Never buy or invent reviews: it breaks UK consumer law and the platforms’ rules.',
        ],
      },
      {
        title: 'Be careful with promises',
        paragraphs: [
          'If anyone guarantees a place in AI answers or the top of Google, ask how. They cannot control it. What can be measured is whether you appear: run the same list of local searches each month in Google, ChatGPT and Perplexity and note which businesses and sources come up.',
        ],
      },
    ],
    faq: [
      {
        q: 'Can you guarantee my business appears in ChatGPT or AI Overviews?',
        a: 'No one can. We set up the things search engines and AI tools draw on, then check whether you appear and tell you honestly.',
      },
      {
        q: 'Do I need a special file for AI, like llms.txt?',
        a: 'It does no harm, and some tools read it, but it is not required. Clear pages, structured data and letting the crawlers in matter more.',
      },
      {
        q: 'What is the free AI check?',
        a: 'A person checks whether ChatGPT, Perplexity, Gemini, Claude, Copilot and Google’s AI Overviews recommend your business, and sends you a list of what to fix. It is free, with a reply within 48 hours.',
      },
    ],
    next: [
      { path: '/free-ai-check/', text: 'Get a free AI check of your website' },
      { path: '/agentic-ai-ready/', text: 'What agentic AI-ready means' },
      { path: '/guides/website-cost-leeds/', text: 'How much does a website cost in Leeds?' },
    ],
    sources: [
      {
        url: 'https://developers.google.com/search/docs/appearance/ai-features',
        text: 'Google Search Central: AI features and your website',
      },
      {
        url: 'https://platform.openai.com/docs/bots',
        text: 'OpenAI: overview of OpenAI crawlers',
      },
    ],
  },
  {
    key: 'guide-moving-website',
    slug: 'move-website-without-losing-rankings',
    title: 'How to move your website without losing Google rankings',
    lede: 'The safest move keeps every page address that works and sends each one that changes to its new home with a permanent (301) redirect. Do that, keep the content that earned your place, and watch Search Console for a few weeks after. Here is the checklist we follow.',
    published: '2026-12-03',
    updated: '2026-12-03',
    sections: [
      {
        title: 'Before the move',
        list: [
          'List every page on the old site: its sitemap, a crawl, and the pages Search Console says get visits.',
          'Decide each page’s new address. Keep the same address wherever you can.',
          'Write a redirect map: each old address to the one new page that best replaces it. Not everything to the home page.',
          'Keep the words, titles and descriptions that pages ranked for, unless you are improving them.',
          'Make sure you can log in to the domain, the old host and Search Console before you start.',
        ],
      },
      {
        title: 'On the day',
        list: [
          'Switch on the redirects as permanent (301) redirects at the same time as the new site goes live.',
          'Check the new site is not blocked from search: no leftover “noindex” tags or a robots.txt that blocks everything.',
          'Update internal links so they point straight to the new addresses, not through redirects.',
          'Submit the new sitemap in Google Search Console and Bing Webmaster Tools.',
          'Moving to a new domain as well? Use Search Console’s Change of Address tool, and keep the old domain registered so its redirects keep working.',
        ],
      },
      {
        title: 'The weeks after',
        list: [
          'Test a sample of old addresses each week to confirm they land on the right page.',
          'Watch Search Console for pages not found and crawl errors, and fix them.',
          'Avoid chains of redirects (A to B to C): point each old address straight to its final page.',
        ],
        after: [
          'Some movement in search results for a few weeks is normal while search engines process the change. A careful move protects what you have earned, but nobody can promise identical rankings afterwards.',
        ],
      },
    ],
    faq: [
      {
        q: 'Will my rankings drop when I move?',
        a: 'Some short-term movement is normal. Keeping addresses and redirecting the rest protects what you have earned. No one can promise identical rankings.',
      },
      {
        q: 'How long should redirects stay in place?',
        a: 'As long as you can, and at least a year. Keeping them costs little and links elsewhere on the web may point at old addresses for years.',
      },
      {
        q: 'Do you handle the move for me?',
        a: `Yes. Moving off Wix or Squarespace with redirects is included in our Launch tier (${priceOf('launch')}).`,
      },
    ],
    next: [
      { path: '/guides/squarespace-or-custom-website/', text: 'Squarespace or a custom website?' },
      { path: '/how-we-build/', text: 'How we build and test every site' },
      { path: '/contact/', text: 'Talk to us about moving your site' },
    ],
    sources: [
      {
        url: 'https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes',
        text: 'Google Search Central: site moves with URL changes',
      },
    ],
  },
  {
    key: 'guide-ai-enquiry-assistant',
    slug: 'ai-enquiry-assistant-small-business',
    title: 'What an AI enquiry assistant can and can’t do for a small business',
    lede: 'An AI enquiry assistant can answer common questions from your own prices, hours and FAQs at any time of day, collect a customer’s details and hand them to you. It cannot know anything you haven’t told it, it can make mistakes, and it should never pretend to be a person. Here is how that plays out for a barber, a salon and an electrician.',
    published: '2026-12-03',
    updated: '2026-12-03',
    sections: [
      {
        title: 'What it does well',
        list: [
          'Answers the same questions you answer every day: prices, opening hours, where you are, whether you take walk-ins.',
          'Works when you can’t pick up: during a cut, up a ladder, after closing.',
          'Collects the details you need, such as name, contact details, the job and a photo, and passes them to you.',
          'Points people to the next step: a booking link or a quote form.',
        ],
      },
      {
        title: 'What it can’t do',
        list: [
          'Know anything you haven’t given it. It answers from your information, so that information has to be right.',
          'Be right every time. AI can make mistakes, which is why you approve its answers before launch and it hands over when unsure.',
          'Give safety, medical or legal advice. An electrician’s assistant can book an inspection; it must not tell someone a fault is safe.',
          'Replace you. It handles the routine questions so the real conversations reach you faster.',
        ],
      },
      {
        title: 'Three examples',
        paragraphs: [
          'A barber: “How much is a skin fade?” The assistant answers with your price and offers the next free slot from your booking system.',
          'A salon: “Can I get a colour on Saturday?” It shares what the booking page shows, or takes the request and passes it to you to confirm.',
          'An electrician: “Can you fit an EV charger?” It explains you give fixed quotes, asks for the address, a photo of the consumer unit and the best time to call, then sends you the lot.',
        ],
      },
      {
        title: 'How to do it responsibly',
        list: [
          'It says it is an assistant, not a person.',
          'You approve what it says to customers before it goes live.',
          'It hands over to a person when it isn’t sure, or when someone asks.',
          'It collects only the personal data it needs, and you know which companies process it.',
          'It is tested against real questions before launch, and checked after.',
        ],
      },
    ],
    faq: [
      {
        q: 'Will customers know they are talking to AI?',
        a: 'Yes. Ours always say they are an assistant, and hand over to a person when unsure or when asked.',
      },
      {
        q: 'Which tier includes an AI enquiry agent?',
        a: `Growth (${priceOf('growth')}): the full build with online booking, payments and an AI enquiry agent.`,
      },
      {
        q: 'Is it safe for customer data?',
        a: 'It only uses the information you give it, collects as little personal data as it needs, and we explain which providers process the data before launch. If we handle your customers’ data, we agree a data processing agreement with you first.',
      },
    ],
    next: [
      { path: '/services/', text: 'See all our services' },
      { path: '/pricing/', text: 'Compare tiers, including Growth' },
      {
        path: '/guides/get-recommended-by-google-and-chatgpt/',
        text: 'How to get recommended by Google and ChatGPT',
      },
    ],
  },
];

/** Reading time from the words in a guide, at about 220 words a minute. */
function minutesFor(g: Guide): number {
  const text = [
    g.lede,
    ...g.sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.list ?? []), ...(s.after ?? [])]),
    ...g.faq.flatMap((f) => [f.q, f.a]),
  ].join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / 220));
}

export const guides: Guide[] = guideList.map((g) => ({ ...g, minutes: minutesFor(g) }));

export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
export const guideByKey = (key: string) => guides.find((g) => g.key === key);

/** The guides index (/guides/). */
export const guidesIntro = {
  label: 'Guides',
  title: 'Straight answers for small business websites.',
  lede: 'What websites cost, when a builder is enough, how to move without losing rankings, and what AI can and can’t do for you. Written by the people who build them, with no promises we can’t keep.',
};
