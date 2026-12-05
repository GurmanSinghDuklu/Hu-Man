/**
 * The schema.org JSON-LD for each page, as one linked @graph. Every page carries the business,
 * the website, the page itself and its breadcrumb, joined by @id, so search engines and AI tools
 * read one consistent entity wherever they land. Pages then add what they are about: the service
 * catalogue, the priced tiers and FAQ, the build method, or the projects.
 *
 * Rule: the schema only states what the visible page states (Google's structured data policy,
 * and the hard rule on proof). No ratings, reviews or awards until real ones exist.
 */
import { site } from '../config/site';
import { pages, type PageKey } from './pages';
import { serviceAreas } from './services';
import { tiers, portfolioTiers, carePlans } from './pricing';
import { faq, agenticFaq, checkFaq, portfolioFaq, brandFaq } from './faq';
import { term, definition } from './agentic';
import { cities, type CityKey } from './cities';
import { guides, guideByKey } from './guides';
import { caseByKey } from './caseStudies';
import { method, methodName } from './process';
import { lastModified, pageFile, firstAdded } from '../lib/lastModified';
import { heroVideos, isoDuration, type HeroVideoKey } from './heroVideos';

type Node = Record<string, unknown>;

/** Absolute URL for a root-relative path, respecting any base path. */
export type AbsUrl = (path: string) => string;

/** "£2,240" -> "2240"; "Bespoke" -> undefined. */
const amount = (price: string): string | undefined => {
  const digits = price.replace(/[^\d.]/g, '');
  return digits ? digits : undefined;
};

/** What the studio knows about, for `knowsAbout` (each is a service on the site). */
const knowsAbout = [
  'Website design',
  'Web development',
  'E-commerce websites',
  'Mobile app development',
  'Custom software development',
  'Branding and graphic design',
  'Search engine optimisation (SEO)',
  'Local SEO',
  'Generative engine optimisation (GEO)',
  'Agentic AI-ready websites',
  'Structured data',
  'Web accessibility',
  'Website security',
  'Web hosting',
];

/** A page's hero video, with its poster's shipped URL (Seo.astro resolves it: getImage is async). */
export interface PageVideo {
  key: HeroVideoKey;
  thumbnailUrl: string;
}

export function buildSchema(key: PageKey, abs: AbsUrl, videos: PageVideo[] = []): Node {
  const page = pages[key];
  const url = abs(page.path);
  const ids = {
    org: abs('/#organization'),
    website: abs('/#website'),
    logo: abs('/#logo'),
    page: `${url}#webpage`,
    breadcrumb: `${url}#breadcrumb`,
    services: abs('/services/#services'),
    tiers: abs('/pricing/#tiers'),
  };
  const image = abs(`/og/${page.noindex ? 'index' : key}.png`);

  const organization: Node = {
    '@type': 'ProfessionalService',
    '@id': ids.org,
    name: site.fullName,
    alternateName: site.alternateNames,
    url: abs('/'),
    logo: {
      '@type': 'ImageObject',
      '@id': ids.logo,
      url: abs('/logo.png'),
      contentUrl: abs('/logo.png'),
      width: 512,
      height: 512,
      caption: site.fullName,
    },
    image: abs('/og/index.png'),
    description:
      'A software studio in Leeds, West Yorkshire, building websites, e-commerce stores, mobile apps and custom software for individuals and small businesses. Every site is fast, secure and agentic AI-ready, and a real person supports it after launch.',
    slogan: site.tagline,
    foundingDate: site.founded,
    email: site.contact.email,
    telephone: `+${site.contact.phoneIntl}`,
    // A service-area business: town and region only, never a street address.
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.location.town,
      addressRegion: site.location.region,
      addressCountry: site.location.country,
    },
    areaServed: [
      ...site.areasServed.map((name) => ({ '@type': 'City', name })),
      { '@type': 'AdministrativeArea', name: 'West Yorkshire' },
      { '@type': 'Country', name: 'United Kingdom' },
    ],
    priceRange: `${tiers[0].price}–${tiers.filter((t) => amount(t.price)).at(-1)!.price}`,
    currenciesAccepted: 'GBP',
    knowsAbout,
    knowsLanguage: 'en-GB',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: site.contact.email,
      telephone: `+${site.contact.phoneIntl}`,
      areaServed: 'GB',
      availableLanguage: 'English',
    },
    sameAs: [site.contact.instagram],
    hasOfferCatalog: { '@id': ids.services },
    // The enquiry form's endpoint, described so an AI agent can send an enquiry for someone.
    potentialAction: {
      '@type': 'CommunicateAction',
      name: 'Send an enquiry',
      description:
        'POST name, email and message (and optionally topic, website, phone, tier, concept, service) as JSON or form data. GET the same URL for the field list.',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: abs('/api/enquiry'),
        httpMethod: 'POST',
        contentType: ['application/json', 'application/x-www-form-urlencoded'],
      },
      recipient: { '@id': ids.org },
    },
  };

  const website: Node = {
    '@type': 'WebSite',
    '@id': ids.website,
    url: abs('/'),
    name: site.fullName,
    alternateName: site.alternateNames,
    description: pages.index.description,
    inLanguage: 'en-GB',
    publisher: { '@id': ids.org },
  };

  const dateModified = lastModified(pageFile(key));
  const webPage: Node = {
    '@type': page.schemaType,
    '@id': ids.page,
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'en-GB',
    isPartOf: { '@id': ids.website },
    about: { '@id': ids.org },
    publisher: { '@id': ids.org },
    primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 },
    ...(dateModified && { dateModified }),
    ...(key !== 'index' && { breadcrumb: { '@id': ids.breadcrumb } }),
  };

  const graph: Node[] = [organization, website, webPage];

  // The page's videos: the hero's first (Home, About, Portfolio, Pricing), then any in its sections
  // (Portfolio's request form). Google needs an upload date, so with no git history (a bare export)
  // a video is left out rather than given an invented date.
  const videoIds: { '@id': string }[] = [];
  videos.forEach((video, i) => {
    const uploadDate = firstAdded(`public${heroVideos[video.key].src}`);
    if (!uploadDate) return;
    const v = heroVideos[video.key];
    const id = `${url}#video${i ? `-${i + 1}` : ''}`;
    videoIds.push({ '@id': id });
    graph.push({
      '@type': 'VideoObject',
      '@id': id,
      name: v.label,
      description: v.description,
      thumbnailUrl: video.thumbnailUrl,
      uploadDate,
      duration: isoDuration(v.seconds),
      contentUrl: abs(v.src),
      width: v.w,
      height: v.h,
      inLanguage: 'en-GB',
      publisher: { '@id': ids.org },
    });
  });
  if (videoIds.length) webPage.video = videoIds.length === 1 ? videoIds[0] : videoIds;

  if (key !== 'index') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': ids.breadcrumb,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: pages.index.label, item: abs('/') },
        ...(page.parent
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: page.parent.label,
                item: abs(page.parent.path),
              },
            ]
          : []),
        { '@type': 'ListItem', position: page.parent ? 3 : 2, name: page.label, item: url },
      ],
    });
  }

  // The service catalogue: on the home page (it lists the six areas) and the services page.
  if (key === 'index' || key === 'services') {
    graph.push({
      '@type': 'OfferCatalog',
      '@id': ids.services,
      name: 'Services',
      url: abs('/services/'),
      itemListElement: serviceAreas.map((area) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: area.title.replace(/\s\+\s/g, ' and '),
          description: `${area.short} ${area.items.map((item) => item.text).join('; ')}.`,
          serviceType: area.title.replace(/\s\+\s/g, ' and '),
          provider: { '@id': ids.org },
          areaServed: { '@type': 'Country', name: 'United Kingdom' },
        },
      })),
    });
  }

  if (key === 'pricing') {
    graph.push({
      '@type': 'OfferCatalog',
      '@id': ids.tiers,
      name: 'Website tiers',
      url,
      itemListElement: tiers.map((tier) => {
        const price = amount(tier.price);
        return {
          '@type': 'Offer',
          name: tier.name,
          description: `${tier.what}. ${tier.includes.join('; ')}`,
          url: `${url}#tiers-title`,
          seller: { '@id': ids.org },
          ...(price
            ? { price, priceCurrency: 'GBP' }
            : {
                priceSpecification: {
                  '@type': 'PriceSpecification',
                  description: 'Price on application',
                },
              }),
          itemOffered: {
            '@type': 'Service',
            name: `${tier.name}: ${tier.what}`,
            provider: { '@id': ids.org },
          },
        };
      }),
    });
    // Care plans: monthly prices shown on the page, as their own catalogue.
    graph.push({
      '@type': 'OfferCatalog',
      '@id': `${url}#care-plans`,
      name: 'Care plans',
      url: `${url}#care-title`,
      itemListElement: carePlans.map((plan) => ({
        '@type': 'Offer',
        name: `${plan.name} care plan`,
        description: `${plan.includes.join('; ')}. For: ${plan.forWho.toLowerCase()}.`,
        url: `${url}#care-title`,
        seller: { '@id': ids.org },
        priceCurrency: 'GBP',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: amount(plan.price),
          priceCurrency: 'GBP',
          billingDuration: 1,
          billingIncrement: 1,
          unitCode: 'MON',
        },
        itemOffered: {
          '@type': 'Service',
          name: `${plan.name} care plan`,
          provider: { '@id': ids.org },
        },
      })),
    });
  }

  if (key === 'portfolio') {
    graph.push({
      '@type': 'OfferCatalog',
      '@id': `${url}#tiers`,
      name: 'Portfolio and CV websites',
      url,
      itemListElement: portfolioTiers.map((tier) => ({
        '@type': 'Offer',
        name: tier.name,
        description: tier.includes.join('; '),
        url: `${url}#tiers-title`,
        seller: { '@id': ids.org },
        price: amount(tier.price),
        priceCurrency: 'GBP',
        itemOffered: {
          '@type': 'Service',
          name: `${tier.name}: portfolio website, ${tier.timeline}`,
          provider: { '@id': ids.org },
        },
      })),
    });
  }

  if (key === 'how-we-build') {
    webPage.mainEntity = {
      '@type': 'ItemList',
      name: methodName,
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: method.map((step, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: step.title,
        description: `${step.when}. ${step.text}`,
      })),
    };
  }

  if (key === 'contact') {
    webPage.mainEntity = { '@id': ids.org };
  }

  const questions = (list: typeof faq) =>
    list.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    }));

  // About holds the FAQ (moved from /pricing, 2026-11-14): the page is both an AboutPage and a FAQPage.
  if (key === 'about') {
    webPage['@type'] = ['AboutPage', 'FAQPage'];
    webPage.mainEntity = questions(faq);
  }

  // The CV concepts FAQ on /portfolio/ (2026-11-18): the page is also a FAQPage.
  if (key === 'portfolio') {
    webPage['@type'] = ['WebPage', 'FAQPage'];
    webPage.mainEntity = questions(portfolioFaq);
  }

  // The brand identity FAQ on /brand/ (2026-11-24): the page is also a FAQPage.
  if (key === 'brand') {
    webPage['@type'] = ['WebPage', 'FAQPage'];
    webPage.mainEntity = questions(brandFaq);
  }

  if (key === 'agentic-ai-ready') {
    graph.push({
      '@type': 'DefinedTerm',
      '@id': `${url}#term`,
      name: term,
      alternateName: ['Agentic AI-ready', 'AI-ready website'],
      description: definition,
      url,
      inDefinedTermSet: { '@type': 'DefinedTermSet', name: `${site.fullName} glossary`, url },
    });
    webPage.about = [{ '@id': `${url}#term` }, { '@id': ids.org }];
    webPage.mainEntity = questions(agenticFaq);
  }

  if (key === 'free-ai-check') {
    graph.push({
      '@type': 'Service',
      '@id': `${url}#service`,
      name: 'Free AI check',
      serviceType: 'AI visibility audit',
      description:
        'A free check, done by a person, of whether ChatGPT, Perplexity, Gemini, Claude, Copilot and Google’s AI Overviews recommend a business, with a list of what to fix. Reply within 48 hours.',
      provider: { '@id': ids.org },
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'GBP',
        description: 'Free, no obligation.',
        url,
      },
    });
    webPage.mainEntity = questions(checkFaq);
  }

  // The city pages (2026-11-21): a web design service in that area, and the page's own FAQ.
  if (key === 'web-design-leeds' || key === 'web-design-manchester') {
    const city = cities[key as CityKey];
    const priced = tiers.map((t) => amount(t.price)).filter((v): v is string => Boolean(v));
    graph.push({
      '@type': 'Service',
      '@id': `${url}#service`,
      name: `Web design in ${city.name}`,
      serviceType: 'Website design and build',
      description: city.lede,
      provider: { '@id': ids.org },
      areaServed: city.areas.map((name) => ({ '@type': 'City', name })),
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'GBP',
        lowPrice: priced[0],
        highPrice: priced[priced.length - 1],
        offerCount: String(priced.length),
        url: abs(pages.pricing.path),
      },
    });
    webPage['@type'] = ['WebPage', 'FAQPage'];
    webPage.about = [{ '@id': `${url}#service` }, { '@id': ids.org }];
    webPage.mainEntity = questions(city.faq);
  }

  // The guides index: a list of every guide (2026-12-03).
  if (key === 'guides') {
    webPage.mainEntity = {
      '@type': 'ItemList',
      itemListElement: guides.map((g, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: abs(pages[g.key].path),
        name: g.title,
      })),
    };
  }

  // Each guide: an Article by the studio, and its own FAQ (2026-12-03).
  const guide = guideByKey(key);
  if (guide) {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: guide.title,
      description: page.description,
      datePublished: guide.published,
      dateModified: guide.updated,
      inLanguage: 'en-GB',
      author: { '@id': ids.org },
      publisher: { '@id': ids.org },
      mainEntityOfPage: { '@id': ids.page },
      image,
      ...(guide.sources && { citation: guide.sources.map((src) => src.url) }),
    });
    webPage['@type'] = ['WebPage', 'FAQPage'];
    webPage.about = [{ '@id': `${url}#article` }, { '@id': ids.org }];
    webPage.mainEntity = questions(guide.faq);
  }

  // Each case study: the live site we made, as a creative work by the studio (2026-12-03).
  const study = caseByKey(key);
  if (study) {
    graph.push({
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: study.project.name,
      description: study.project.summary,
      genre: study.type,
      keywords: study.scope.join(', '),
      dateCreated: String(study.year),
      creator: { '@id': ids.org },
      ...(study.project.url && { url: study.project.url, sameAs: study.project.url }),
    });
    webPage.about = [{ '@id': `${url}#work` }, { '@id': ids.org }];
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
