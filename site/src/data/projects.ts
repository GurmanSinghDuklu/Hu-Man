/**
 * The projects on the site (home cards, /work/), with the facts the schema and llms-full.txt state
 * about them. Keep every line provable. No results or numbers.
 */
export interface Project {
  id: 'essence' | 'calculator';
  name: string;
  /** The sentence under the name on the home cards (Gurman's wording, 2026-10-28). */
  blurb: string;
  /** When set, the home card ends with a link to `url` with this text. */
  linkText?: string;
  live: boolean;
  /** The live site, when there is one. */
  url?: string;
  /** One plain sentence for the schema and llms-full.txt. */
  summary: string;
  /** What the work covered, as short tags (the About page's wording). */
  tags: string[];
}

/** The order here is the order everywhere (home cards, /work/, schema, llms): Essence Hair, The Calculator App. */
export const projects: Project[] = [
  {
    id: 'essence',
    name: 'Essence Hair',
    blurb: 'Bedfordshire’s premium hair salon. Specialists in Balayage and Keratin treatment.',
    linkText: 'Live site',
    live: true,
    url: 'https://essencehairtreatment.com',
    summary:
      'A live website for Essence Hair & Academy, a hair studio: design, services and booking links.',
    tags: ['Salon', 'Design', 'Booking'],
  },
  {
    id: 'calculator',
    name: 'The Calculator App',
    blurb:
      '100+ financial tools, calculators and guides. Web-powered app. iOS and Android app custom build in development.',
    live: true,
    url: 'https://thecalculatorapp.org',
    summary:
      'A live web app with more than 130 free UK and US calculators and unit converters, redesigned from a basic, functional site.',
    tags: ['Web app', 'UI/UX', 'SEO'],
  },
];
