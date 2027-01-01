// City / area data for the local-seo pages (site-data/locations.json). Facts there are verified against
// official sources and each carries its source URL; pages render them as-is and never add their own.
import data from '../../site-data/locations.json';

export interface Fact { fact: string; source: string }
export interface Location {
  slug: string;
  name: string;
  region: string;
  county: string;
  kind: 'city' | 'unincorporated' | 'neighborhood';
  /** The citywide entry of a combined page (its facts apply to every section), e.g. the City of St. Louis. */
  citywide?: boolean;
  /** page: its own URL. group: a section of a combined page (see `group`). mention: listed on the hub only. */
  tier: 'page' | 'group' | 'mention';
  group?: string;
  why_a_page: string;
  verified: string;
  official_site?: { label: string; url: string };
  local_facts: { trash: Fact[]; permits: Fact[]; other: Fact[] };
  neighborhoods: string[];
  zips: string[];
  coords?: { lat: number; lng: number };
  /** Jobs the company did here. `date` is YYYY-MM-DD or '' if unknown; `photos` are paths under src/assets/jobs; `pairs` are before/after keys from projects.ts. */
  jobs: { date: string; service: string; summary: string; photos?: string[]; pairs?: string[] }[];
  review_ids: string[];
  unique_faqs: { q: string; a: string }[];
  official_links: { label: string; url: string }[];
  nearby: string[];
}

export const locations = (data as unknown as Location[]);
export const cityPages = locations.filter((l) => l.tier === 'page');
export const bySlug = (slug: string) => locations.find((l) => l.slug === slug);
export const groupMembers = (group: string) => locations.filter((l) => l.tier === 'group' && l.group === group && !l.citywide);
export const groupRoot = (group: string) => locations.find((l) => l.group === group && l.citywide);
export const cityHref = (l: Location) => (l.tier === 'group' && l.group ? `/service-areas/${l.group}/#${l.slug}` : `/service-areas/${l.slug}/`);

/** The page a place is on, including the citywide entry of a combined page (the City of St. Louis). */
export const areaHref = (l: Location) => (l.citywide && l.group ? `/service-areas/${l.group}/` : cityHref(l));

/** The page URL for a place name from config/service-areas.json, if that place has a page. */
export function placeHref(name: string) {
  const l = locations.find((c) => c.tier !== 'mention' && !c.citywide && c.name.toLowerCase() === name.toLowerCase());
  return l ? cityHref(l) : null;
}

/** Nearby cities that have pages, in the order given in the data (nearest first). */
export const nearbyPages = (l: Location) => {
  const seen = new Set<string>();
  return l.nearby.map(bySlug).filter((n): n is Location => {
    if (!n || n.citywide || n.tier === 'mention') return false;
    const href = n.tier === 'group' && n.group ? `/service-areas/${n.group}/` : `/service-areas/${n.slug}/`;
    if (seen.has(href)) return false;
    seen.add(href);
    return true;
  });
};

/** Combined area pages (one per `group`), e.g. unincorporated South County. */
export const groups = [{ slug: 'south-county', name: 'South St. Louis County' }, { slug: 'st-louis-city', name: 'St. Louis City' }].filter((g) => groupMembers(g.slug).length > 0);

/** Places whose permit facts cover demolition permits, linked to that part of their page (name order, the City last). */
export function demolitionPermitPlaces() {
  const covers = /demolition permit|permits? (?:is|are) (?:generally )?required[^.]*demoli|demoli[^.]*permit|permit applications for demoli/i;
  const has = (l: Location) => l.local_facts.permits.some((f) => covers.test(f.fact));
  const cities = cityPages.filter(has).sort((a, b) => a.name.localeCompare(b.name)).map((l) => ({ name: l.name, href: `${cityHref(l)}#permit-h` }));
  const city = groupRoot('st-louis-city');
  return city && has(city) ? [...cities, { name: 'the City of St. Louis', href: '/service-areas/st-louis-city/#permit-h' }] : cities;
}
