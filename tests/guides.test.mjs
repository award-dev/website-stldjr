// Keeps site-data/guides.json in step with the sourced facts in site-data/locations.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const locations = read("site-data/locations.json");
const { guides } = read("site-data/guides.json");
const subs = read("site-data/subservices.json");
const facts = (slug) => {
  const l = locations.find((x) => x.slug === slug);
  assert.ok(l, `no location "${slug}"`);
  return Object.values(l.local_facts).flat();
};
const rows = [...guides, ...subs].flatMap((p) => p.sections.flatMap((s) => (s.table?.rows ?? []).map((r) => ({ where: `${p.slug}#${s.id} ${r.slug ?? r.name}`, head: s.table.head, r }))));
const money = (t) => [...t.matchAll(/\$[\d,]+(?:\.\d+)?/g)].map((m) => m[0]);

test("every town row cites a source on file for that town", () => {
  for (const { where, r } of rows.filter((x) => x.r.slug)) assert.ok(facts(r.slug).some((f) => f.source === r.source), `${where}: ${r.source}`);
});

test("every dollar figure and phone number in a town row is in that town's facts", () => {
  for (const { where, r } of rows.filter((x) => x.r.slug)) {
    const text = facts(r.slug).map((f) => f.fact).join(" ");
    const known = new Set(money(text).map((m) => Number(m.replace(/[$,]/g, ""))));
    for (const c of r.cells) {
      for (const m of money(c)) assert.ok(known.has(Number(m.replace(/[$,]/g, ""))), `${where}: ${m} is not in the facts`);
      for (const p of c.match(/\d{3}-\d{3}-\d{4}/g) ?? []) assert.ok(text.replace(/\D/g, "").includes(p.replace(/-/g, "")), `${where}: ${p}`);
    }
  }
});

test("tables have one cell per column", () => {
  for (const { where, head, r } of rows) assert.equal(r.cells.length, head.length - 1, where);
});

test("the counts in the copy match the tables", () => {
  const table = (g, id) => guides.find((x) => x.slug === g).sections.find((s) => s.id === id).table.rows;
  const bulk = table("bulk-trash-pickup-st-louis", "towns").length;
  const cities = new Set([...table("demolition-permits-st-louis", "fees"), ...table("demolition-permits-st-louis", "required")].filter((r) => !r.name).map((r) => r.slug)).size;
  const text = JSON.stringify([guides, subs]);
  for (const m of text.matchAll(/(\d+) (?:St\. Louis area places|places around St\. Louis)/g)) assert.equal(Number(m[1]), bulk);
  for (const m of text.matchAll(/(\d+) cities and (?:the|St\. Louis) County/g)) assert.equal(Number(m[1]), cities);
});
