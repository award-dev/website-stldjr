/**
 * Local guides (/guides/<slug>/): town-by-town rules and comparisons, each tied to the service it leads to.
 * Copy and tables live in site-data/guides.json; prices are filled in from config (tokens: src/lib/copy.ts).
 */
import raw from '../../site-data/guides.json';
import type { CopySection } from '../lib/copy';

export interface Guide {
  slug: string;
  name: string;
  /** Service page this guide belongs to (path slug). */
  service: string;
  /** One line for lists of guides. */
  short: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  /** Job photo behind the page header (path under src/assets/jobs). */
  background: string;
  sections: CopySection[];
  faqs: { q: string; a: string }[];
  /** Pages to link at the end, as paths. */
  related: string[];
}

export const guides = raw.guides as Guide[];
/** The day the guides' sources were last opened (YYYY-MM-DD). */
export const guidesChecked = raw.checked;
export const guidePath = (g: Pick<Guide, 'slug'>) => `/guides/${g.slug}/`;
