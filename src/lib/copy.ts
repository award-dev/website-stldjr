/**
 * Fills page copy from config, so prices and business facts are never typed into the copy itself.
 * Used by site-data/subservices.json, site-data/service-sections.json and the service meta fields. Tokens:
 *   {minimum} {quarter} {half} {threeQuarter} {full} {maxYards} {heavy} {freon} {access} {minimumRule}
 *   {notAccepted} {confirm} {demoLabor} {examplesNote} {insured} {city} {hours} {recycling} {completedJobs}
 *   {foundedYear} {permitCities}
 *   {fit:<load id>:<words>} -> the matching load example from config/pricing.json ("minimum" included), or nothing.
 * Links are written [text](/path/), or [text](https://...) for an official source.
 */
import { loads, minimum, pricing, business, hoursSummary } from './site';
import { demolitionPermitPlaces } from './locations';

/** One block of service copy: a heading, paragraphs, and optional numbered steps after them. */
export interface CopySection { id: string; h2: string; body: string[]; steps?: string[]; table?: CopyTable }

/** A small table after the paragraphs. A row names a town (`slug`, linked to its page) or sets its own `name`. */
export interface CopyTable { caption: string; head: string[]; rows: CopyRow[] }
export interface CopyRow { slug?: string; name?: string; href?: string; cells: string[]; source?: string }

const byId = (id: string) => (id === 'minimum' ? minimum : loads.find((l) => l.id === id));
const cond = (re: RegExp) => pricing.conditions.find((c: string) => re.test(c)) ?? '';
const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const tokens: Record<string, string> = {
  quarter: byId('quarter')?.priceLine.amount ?? '',
  half: byId('half')?.priceLine.amount ?? '',
  threeQuarter: byId('three-quarter')?.priceLine.amount ?? '',
  full: byId('full')?.priceLine.amount ?? '',
  maxYards: String(pricing.maxCubicYards),
  minimum: minimum?.priceLine.amount ?? '',
  heavy: cond(/heavy material/i),
  freon: cond(/freon/i),
  access: cond(/difficult access/i),
  minimumRule: cond(/minimum pickup/i),
  notAccepted: cond(/can't take/i),
  confirm: cond(/confirm the final price/i),
  demoLabor: cond(/demolition labor/i),
  examplesNote: pricing.examplesNote,
  city: business.address.city,
  insured: business.trust.insured ? `licensed and insured${business.trust.insuranceDetails ? ` with a ${business.trust.insuranceDetails}` : ''}` : 'licensed',
  hours: joinAnd(hoursSummary().filter((h) => h.hours !== 'Closed').map((h) => `${h.days} ${h.hours}`)),
  recycling: business.trust.recycling ?? '',
  completedJobs: business.trust.completedJobs ?? '',
  foundedYear: String(business.trust.foundedYear ?? ''),
  permitCities: joinAnd(demolitionPermitPlaces().map((p) => `[${p.name}](${p.href})`)),
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Copy with its tokens filled, as plain text (titles, descriptions). */
export function fillCopy(s: string) {
  const out = s.replace(/\{fit:([a-z-]+):([^}]+)\}/g, (_, id: string, words: string) => {
    const l = byId(id);
    const f = l?.fits.find((x) => new RegExp(words, 'i').test(x));
    if (!f || !l) return '';
    const what = f.replace(/^about /i, '').replace(/^./, (c) => c.toLowerCase());
    return id === 'minimum' ? `Our ${l.priceLine.amount} minimum pickup covers things like ${what}.` : `Our ${l.label.toLowerCase()} (from ${l.priceLine.amount}) fits about ${what}.`;
  });
  return out.replace(/\{(\w+)\}/g, (m, k: string) => (k in tokens ? tokens[k] : m));
}

/** Copy with its tokens filled and [text](/path/) links turned into anchors, as HTML. */
export const copyHtml = (s: string) => esc(fillCopy(s)).replace(/\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g, '<a class="link-u accent" href="$2">$1</a>');
