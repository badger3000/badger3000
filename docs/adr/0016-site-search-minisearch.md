---
slug: adr/badger3000-site-search-minisearch
title: badger3000 — site search with MiniSearch over a build-time index
status: accepted
date: 2026-12-30
---

# Site search with MiniSearch over a build-time index

## Context

Visitors could only filter the list on the page they were on. The owner wanted one search over all content, in place of the TopBar's Résumé button, built on an open-source package. Constraints: every page is static, the Sanity dataset is private (the browser cannot query it), `public/_headers` sets a strict CSP, and `apps/web` has no React. Much of the content has no page of its own (bookmarks, roles, skills, testimonials, golf courses, projects).

## Decision

[MiniSearch](https://github.com/lucaong/minisearch) (MIT, no dependencies) over an index written at build time.

- `pages/search-index.json.ts` is prerendered: one record per item, built by `lib/search/records.ts`. Body text (`searchTextQuery`) is reduced to its unique words to keep the file small.
- `components/SearchDialog.astro` (pen `SearchDialog`) is a native `<dialog>` rendered by `AppShell`; `lib/search/dialog.ts` drives it. MiniSearch and the index are fetched on first use.
- A result opens its page, a section anchor (`lib/search/anchor.ts`, used by the index and the pages alike), `/golf?course=…`, or, for bookmarks and projects, the external URL.
- Groups are ordered by their best match, except bookmarks, which are last: they outnumber everything else together.

## Options rejected

- **Pagefind:** indexes the built HTML, so results are mostly per page (every bookmark on `/bookmarks` is one result), it needs `'wasm-unsafe-eval'` in the CSP, and it only works after a build.
- **Fuse.js:** the same index approach, with looser fuzzy matching and slower, noisier ranking over about a thousand records.
- **A Worker endpoint querying Sanity:** costs an invocation per keystroke against a site that is otherwise static (ADR 0009).

## Consequences

Search works in `astro dev`, needs no CSP change and costs no Worker invocations. The index is public and is only as fresh as the last build; it must hold nothing the pages don't already show. At writing it was about 1,000 records, 64 KB gzipped, mostly fixed by bookmarks and article bodies. A new content type needs a record in `records.ts` and, if it has no page, an anchor. `pnpm --filter @badger3000/web run search:check` covers the links and ranking.

## Links

affects:: [[repo/badger3000]] [[adr/badger3000-static-first-cloudflare-worker]]
uses:: [[tech/minisearch]] [[tech/astro]]
