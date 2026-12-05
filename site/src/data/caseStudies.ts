/**
 * Case study pages for the real projects (/work/<slug>/; docs/04-seo-plan.md "Content plan" 6,
 * 3 Dec 2026). Draft copy awaiting Gurman's sign-off.
 *
 * Honesty rules (CLAUDE.md hard rules 1-3):
 * - Say what was built. No results, numbers or outcome claims ("more bookings") without evidence.
 * - Essence: a live website for Essence Hair & Academy, a hair studio. Never "client", never any
 *   mention of family. Never show its "What our clients say" section or star ratings: the full-page
 *   capture is cropped above it (src/assets/work/essence-scroll-top.jpg).
 * - The Calculator App: "redesigned from a basic, functional site". Its relationship (own product
 *   or client) isn't stated, so neither page calls it a client.
 * The brief and "what we built" lines come from the project data the site used before 15 Nov 2026.
 */
import { projects, type Project } from './projects';

export type CaseKey = 'work-essence' | 'work-calculator';

export interface CaseShot {
  /** File name in src/assets/work/ without .jpg. */
  src: string;
  alt: string;
  kind: 'wide' | 'tall' | 'phone';
}

export interface CaseStudy {
  key: CaseKey;
  slug: string;
  project: Project;
  /** What kind of work, for the label line. */
  type: string;
  scope: string[];
  year: number;
  title: string;
  lede: string;
  brief: string;
  built: string[];
  /** How it is put together, in plain words. */
  how: string[];
  shots: CaseShot[];
}

const byId = (id: Project['id']) => {
  const p = projects.find((x) => x.id === id);
  if (!p) throw new Error(`No project ${id}`);
  return p;
};

export const caseStudies: CaseStudy[] = [
  {
    key: 'work-essence',
    slug: 'essence',
    project: byId('essence'),
    type: 'Salon website',
    scope: ['Design', 'Development', 'Booking'],
    year: 2026,
    title: 'Essence Hair: a photo-led salon website.',
    lede: 'A live website for Essence Hair & Academy, a hair studio. Editorial and photo-led, with services set out clearly and booking one tap away on every screen.',
    brief:
      'Turn a basic, functional salon website into one that draws people in and gets them booking.',
    built: [
      'An editorial, photo-led design built around the studio’s own photography of real hair.',
      'Clear service sections: balayage and colour, hair extensions, hair treatments, cut and style.',
      'Top tips, a gallery, FAQs and an academy page.',
      'Booking one tap away on every screen, from the header, the hero and every service.',
      'Links to the studio’s Instagram, TikTok and Facebook.',
    ],
    how: [
      'Built in React as a fast, mobile-first site.',
      'Designed phone first, with “Book a treatment” as the first button on the screen.',
    ],
    shots: [
      {
        src: 'essence-scroll-top',
        alt: 'The Essence Hair home page from the top: hero, studio, services and the booking band',
        kind: 'tall',
      },
      {
        src: 'essence-mobile',
        alt: 'The Essence Hair home page on a phone, with the Book a treatment button',
        kind: 'phone',
      },
      {
        src: 'essence-thumb',
        alt: 'The top of the Essence Hair home page: the headline over the studio’s own hair photography',
        kind: 'wide',
      },
    ],
  },
  {
    key: 'work-calculator',
    slug: 'the-calculator-app',
    project: byId('calculator'),
    type: 'Web app',
    scope: ['UI/UX', 'Development', 'SEO'],
    year: 2026,
    title: 'The Calculator App: a redesign of 130+ free calculators.',
    lede: 'A live web app with more than 130 free UK and US calculators and unit converters, redesigned from a basic, functional site. iOS and Android apps are in development.',
    brief:
      'Take a basic, functional calculator site and turn it into something that catches people and keeps them using it.',
    built: [
      'A bold dark interface with instant search across 130+ UK and US calculators.',
      'Featured tools on the home page: UK salary, compound interest, mortgage payments and retirement.',
      'Category hubs for mortgages, property, finance, everyday sums and unit converters.',
      'Answers to the money questions people search for most, with the numbers worked out.',
      'Separate UK and US versions where the rules differ, such as salary and tax.',
    ],
    how: [
      'Each calculator has its own page, so it can be found directly from search.',
      'Categories link the tools together, so one answer leads to the next.',
    ],
    shots: [
      {
        src: 'calculator-scroll',
        alt: 'The Calculator App home page, top to bottom',
        kind: 'tall',
      },
      {
        src: 'calculator-compound',
        alt: 'A compound interest calculator with a results chart',
        kind: 'wide',
      },
      {
        src: 'calculator-mobile',
        alt: 'The Calculator App home page on a phone',
        kind: 'phone',
      },
    ],
  },
];

export const caseBySlug = (slug: string) => caseStudies.find((c) => c.slug === slug);
export const caseByKey = (key: string) => caseStudies.find((c) => c.key === key);
