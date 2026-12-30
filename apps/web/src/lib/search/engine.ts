/**
 * The search itself: MiniSearch over the records, grouped by type. The dialog
 * imports it on first use, with the index.
 */
import MiniSearch from "minisearch";
import { searchTypes, type SearchRecord, type SearchType } from "./records.ts";

/** The most rows one group shows. */
export const PER_GROUP = 5;

export interface SearchGroup {
  type: SearchType;
  label: string;
  /** The type's row icon. */
  icon: string;
  records: SearchRecord[];
}

export interface SearchResults {
  /** Best match's group first, except bookmarks, which are always last. */
  groups: SearchGroup[];
  shown: number;
  total: number;
}

/** "Résumé" and "resume" are the same word. */
const plain = (term: string) => term.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

export function createSearch(records: SearchRecord[]): (query: string) => SearchResults {
  const index = new MiniSearch<SearchRecord>({
    fields: ["title", "meta", "keywords"],
    processTerm: plain,
    searchOptions: {
      boost: { title: 4, meta: 2 },
      prefix: true,
      // Short words fuzzed by a letter match nearly anything.
      fuzzy: (term) => (term.length > 3 ? 0.2 : false),
      // Every word typed must be found.
      combineWith: "AND",
    },
  });
  index.addAll(records);
  const byId = new Map(records.map((record) => [record.id, record]));
  const group = (type: SearchType, rows: SearchRecord[]): SearchGroup => ({
    type,
    ...searchTypes[type],
    records: rows,
  });

  return (query) => {
    // Nothing typed: the pages, as quick links.
    if (!query.trim()) {
      const pages = records.filter((record) => record.type === "page");
      return { groups: [group("page", pages)], shown: pages.length, total: pages.length };
    }

    const found = index.search(query).map((hit) => byId.get(hit.id)!);
    const groups = new Map<SearchType, SearchGroup>();
    let shown = 0;
    for (const record of found) {
      let into = groups.get(record.type);
      if (!into) groups.set(record.type, (into = group(record.type, [])));
      if (into.records.length === PER_GROUP) continue;
      into.records.push(record);
      shown++;
    }
    // Bookmarks are other people's pages and outnumber everything else put
    // together: by score alone they would lead nearly every search.
    const ordered = [...groups.values()].sort((a, b) => Number(a.type === "bookmark") - Number(b.type === "bookmark"));
    return { groups: ordered, shown, total: found.length };
  };
}
