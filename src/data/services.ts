import type { Faq } from './site';
import servicesCfg from '../../config/services.json';
import faqsFile from '../../config/faqs.json';
import pricing from '../../config/pricing.json';
import business from '../../config/business.json';
import sectionsFile from '../../site-data/service-sections.json';
import { fillCopy, type CopySection } from '../lib/copy';

/**
 * One entry per service page (/services/<slug>/). Copy, scope and FAQs come from config/services.json and
 * config/faqs.json (owner-approved), longer copy from site-data/service-sections.json; this file adds the page-level SEO fields and photo picks.
 */
export interface Service {
  slug: string;
  /** Photo category in projects.ts that feeds this page's gallery. */
  category: string;
  title: string;
  label: string;
  noun: string;
  h1: string;
  metaTitle: string; // the short brand name is appended
  metaDescription: string;
  short: string;
  intro: string;
  headline: string;
  howPriced: string;
  notes: { title: string; text: string }[];
  scope: { title: string; body: string }[];
  /** Cover photo path relative to src/assets/jobs */
  cover: string;
  pair?: string;
  videos: string[];
  faqs: Faq[];
  /** Longer copy blocks, from site-data/service-sections.json (tokens: src/lib/copy.ts). */
  sections: CopySection[];
  /** List the recorded jobs of this service (site-data/locations.json) on its page. */
  showJobs: boolean;
  bookingService: string;
  suggestedLoad: string;
}

const fill = (s: string) => s.replaceAll('{phone}', business.phoneDisplay).replaceAll('{maxYards}', String(pricing.maxCubicYards));
const faq = (id: string): Faq => {
  const f = faqsFile.items.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown FAQ id ${id}`);
  return { q: f.q, a: fill(f.a) };
};

/** Page fields the config doesn't carry. Keyed by config/services.json group id. */
const extra: Record<string, Pick<Service, 'slug' | 'category' | 'label' | 'noun' | 'h1' | 'metaTitle' | 'short' | 'cover'> & { pair?: string }> = {
  'junk-removal': {
    slug: 'junk-removal', category: 'junk-removal', label: 'Junk removal', noun: 'Junk removal',
    h1: 'Junk removal services in St. Louis, MO', metaTitle: 'Junk Removal Services in St. Louis, MO',
    short: 'Furniture, appliances, hot tubs and household or business junk.', cover: 'junk-removal/couch-carry.webp',
  },
  cleanouts: {
    slug: 'cleanouts', category: 'cleanouts', label: 'Cleanouts', noun: 'Cleanout',
    h1: 'Garage, basement & estate cleanouts in St. Louis', metaTitle: 'Cleanout Services in St. Louis, MO',
    short: 'Garages, basements, estates and move-outs in one appointment.', cover: 'cleanouts/sweep.webp', pair: 'maryland-heights-garage',
  },
  demolition: {
    slug: 'demolition', category: 'demolition', label: 'Demolition', noun: 'Demolition',
    h1: 'Demolition contractor in St. Louis, MO', metaTitle: 'St. Louis Demolition Company & Contractor',
    short: 'Interior guts, kitchens, baths, decks and sheds, torn out and hauled.', cover: 'demolition/kitchen-gut.webp', pair: 'webster-groves-bathroom',
  },
  'construction-debris': {
    slug: 'construction-debris-removal', category: 'construction-debris', label: 'Construction debris', noun: 'Debris removal',
    h1: 'Construction debris removal in St. Louis', metaTitle: 'Construction Debris Removal in St. Louis',
    short: 'Drywall, lumber, flooring and remodel waste, off your site.', cover: 'construction-debris/loaded-bed.webp', pair: 'black-jack-carport',
  },
};

const longCopy = sectionsFile as Record<string, { showJobs?: boolean; sections: CopySection[] }>;

export const services: Service[] = servicesCfg.groups.map((g) => {
  const x = extra[g.id];
  if (!x) throw new Error(`No page fields for service group ${g.id}`);
  return {
    ...x,
    title: g.name,
    metaDescription: fillCopy(g.metaDescription),
    intro: g.intro,
    headline: g.headline,
    howPriced: g.howPriced,
    notes: g.notes,
    scope: g.items.map((i) => ({ title: i.name, body: i.text })),
    videos: [],
    faqs: g.faqIds.map(faq),
    sections: longCopy[x.slug]?.sections ?? [],
    showJobs: longCopy[x.slug]?.showJobs ?? false,
    bookingService: g.bookingService,
    suggestedLoad: g.suggestedLoad,
  };
});
