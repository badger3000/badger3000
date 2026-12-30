import { defineQuery } from "groq";

/**
 * Site search — the body text the browse projections leave out, so a word from
 * the middle of an article finds it. Joined to the browse rows by `id` when the
 * index is built (apps/web/src/pages/search-index.json.ts). Each type keeps its
 * portable text under its own field name.
 */
export const searchTextQuery = defineQuery(`*[_type in ["articles", "codepen", "projects"] && defined(slug.current)] {
  "id": _id,
  "text": pt::text(select(
    _type == "articles" => content,
    _type == "codepen" => description,
    project_description
  ))
}`);
