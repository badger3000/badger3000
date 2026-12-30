#!/usr/bin/env node
/**
 * Site search, offline: fixtures through `buildRecords` and `createSearch` —
 * where each type links, what is left out, and how results rank and group.
 *
 *   pnpm run search:check
 */
import { roleAnchor, testimonialAnchor } from "../src/lib/search/anchor.ts";
import { PER_GROUP, createSearch } from "../src/lib/search/engine.ts";
import { buildRecords, words, type SearchContent } from "../src/lib/search/records.ts";

// No @types/node in this app (see sanity-check.ts).
const { process } = globalThis as unknown as { process: { exit(code?: number): never } };

let passed = 0;
const failures: string[] = [];
const check = (name: string, actual: unknown, expected: unknown) => {
  const [a, e] = [JSON.stringify(actual), JSON.stringify(expected)];
  if (a === e) passed++;
  else failures.push(`${name}: expected ${e}, got ${a}`);
};

/** Fixtures carry only the fields the records read. */
const content = {
  articles: [
    { id: "a1", title: "Design tokens", slug: "design-tokens", excerpt: "Colour that survives.", topic: "Design" },
    { id: "a2", title: "Shipping slowly", slug: "shipping", excerpt: "On patience.", topic: "Career" },
    { id: "a3", title: "No slug", slug: null, excerpt: "", topic: null },
  ],
  experiments: [{ id: "e1", title: "Risograph cards", slug: "riso", excerpt: "A print effect.", topic: "CSS" }],
  projects: [
    { id: "p1", title: "Trailhead", webUrl: "https://www.trailhead.example/app", topic: null, tech: ["Astro"], excerpt: "" },
    { id: "p2", title: "Unlinked", webUrl: null, topic: null, tech: [], excerpt: "" },
    { id: "p3", title: "Script link", webUrl: "javascript:alert(1)", topic: null, tech: [], excerpt: "" },
  ],
  experience: [
    { title: "Lead Developer", company: "Acme", startDate: "2021-01-01", location: "Remote", description: "Design systems." },
  ],
  education: [{ degree: "BSc", institution: "State", startDate: "2001-09-01", location: null, description: null }],
  skills: [{ name: "Front end", skills: [{ name: "TypeScript" }, { name: "Astro" }] }],
  testimonials: [{ name: "Sam Lee", company: "Acme", role: "PM", content: "Calm under pressure." }],
  bookmarks: [
    ...Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, title: `Pattern library ${i}`, url: `https://p${i}.example`, folder: "Design" })),
    { id: "bad", title: "Bookmarklet", url: "javascript:void(0)", folder: "Tools" },
  ],
  courses: [{ slug: "torrey-pines", name: "Torrey Pines", location: "La Jolla, CA" }],
  text: [{ id: "a2", text: "A long body that mentions kayaking once, then kayaking again." }],
} as unknown as SearchContent;

const records = buildRecords(content);
const search = createSearch(records);
const titles = (query: string) => search(query).groups.flatMap((group) => group.records.map((r) => r.title));
const find = (title: string) => records.find((record) => record.title === title);

console.log("records");
check("ids are unique", new Set(records.map((r) => r.id)).size, records.length);
check("article href", find("Design tokens")?.href, "/articles/design-tokens");
check("an article without a slug is left out", find("No slug"), undefined);
check("experiment href", find("Risograph cards")?.href, "/codepen/riso");
check("project links out", [find("Trailhead")?.external, find("Trailhead")?.meta], [true, "trailhead.example"]);
check("a project without a URL is left out", find("Unlinked"), undefined);
check("a javascript: URL is never linked", [find("Script link"), find("Bookmarklet")], [undefined, undefined]);
check("role href", find("Lead Developer")?.href, `/experience#${roleAnchor(content.experience[0]!)}`);
check("testimonial href", find("Sam Lee")?.href, `/testimonials#${testimonialAnchor(content.testimonials[0]!)}`);
check("skill href", find("TypeScript")?.href, "/skills#skills-front-end");
check("course href", find("Torrey Pines")?.href, "/golf?course=torrey-pines");
check("anchor strips accents and punctuation", roleAnchor({ title: "Résumé, editor!", company: "A&B" }), "role-resume-editor-a-b");
check("words are each kept once", words("Kayak, kayak.", null, "a KAYAK trip"), "kayak trip");

console.log("search");
check("empty query lists the pages", search("  ").groups.map((g) => g.type), ["page"]);
check("home is first", titles("")[0], "Home");
check("a word from the body is found", titles("kayaking"), ["Shipping slowly"]);
check("a prefix matches", titles("risog"), ["Risograph cards"]);
check("one typo is forgiven", titles("trailhaed"), ["Trailhead"]);
check("every word must match", titles("design zebra"), []);
check("a title match outranks a body match", search("design").groups[0]?.records[0]?.title, "Design tokens");
check("accents are ignored", titles("résumé tokens"), titles("resume tokens"));
check("bookmarks come last, however well they match", search("design").groups.at(-1)?.type, "bookmark");
const many = search("pattern library");
check("a group is capped", many.groups[0]?.records.length, PER_GROUP);
check("the total counts what the cap hides", [many.shown, many.total], [PER_GROUP, 8]);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}
