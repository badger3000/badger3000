/**
 * SEO — the per-page values `<Seo>` (components/Seo.astro) turns into <head>
 * tags. Pages pass `seo` to `Base` (or `Browse`); everything is optional and
 * falls back to the site defaults below.
 *
 * The host comes from `site` in astro.config.mjs (`Astro.site`), never from
 * here, so www-vs-apex is decided in one place.
 */
export interface SeoProps {
  title?: string;
  description?: string;
  /** Absolute URL, or a path under the site. */
  image?: string;
  /** Optional alt text for `og:image:alt`. */
  imageAlt?: string;
  /** Route key for resolving Sanity `settings.pageShareImages` + built-in `/og/<key>.webp` fallback. */
  pageKey?: SharePageKey;
  type?: "website" | "article";
  /** ISO date, articles only. */
  publishedTime?: string;
  noindex?: boolean;
}

export type SharePageKey =
  | "articles"
  | "experiments"
  | "experience"
  | "skills"
  | "testimonials"
  | "bookmarks"
  | "golf"
  | "contact"
  | "links";

export interface ShareImageAsset {
  path: string;
  width: number;
  height: number;
  alt: string;
}

export const SITE_NAME = "Badger3000";
export const AUTHOR = "Kyle Ross";
export const DEFAULT_TITLE = "Badger3000 — Kyle Ross's AI";
export const DEFAULT_DESCRIPTION = "Badger3000 — Kyle Ross's AI. Ask about his projects, writing, and experience.";

/**
 * The default share image: 1200×630 card exported from `design/badger3000v2.pen`
 * (`OG Share Image — Main Site (Split Panel)`).
 */
export const DEFAULT_IMAGE: ShareImageAsset = {
  path: "/og/default.webp",
  width: 1200,
  height: 630,
  alt: "Kyle Ross — Badger3000",
};

/** Built-in 1200×630 share cards per route, overridden by `settings.pageShareImages` in Sanity. */
export const PAGE_SHARE_IMAGES: Record<SharePageKey, ShareImageAsset> = {
  articles: { path: "/og/articles.webp", width: 1200, height: 630, alt: "Articles — Badger3000" },
  experiments: { path: "/og/experiments.webp", width: 1200, height: 630, alt: "Experiments — Badger3000" },
  experience: { path: "/og/experience.webp", width: 1200, height: 630, alt: "Experience — Badger3000" },
  skills: { path: "/og/skills.webp", width: 1200, height: 630, alt: "Skills — Badger3000" },
  testimonials: { path: "/og/testimonials.webp", width: 1200, height: 630, alt: "Testimonials — Badger3000" },
  bookmarks: { path: "/og/bookmarks.webp", width: 1200, height: 630, alt: "Bookmarks — Badger3000" },
  golf: { path: "/og/golf.webp", width: 1200, height: 630, alt: "Golf scores — Badger3000" },
  contact: { path: "/og/contact.webp", width: 1200, height: 630, alt: "Contact — Badger3000" },
  // No card of its own yet: the main one, until the pen has a /links export.
  links: { ...DEFAULT_IMAGE, alt: "Kyle Ross — links" },
};

/** Map a pathname to its `SharePageKey` when a page doesn't pass `seo.pageKey` explicitly. */
export function sharePageKeyForPath(pathname: string): SharePageKey | undefined {
  const clean = pathname.replace(/(\/index)?\.html$/, "").replace(/\/+$/, "");
  switch (clean) {
    case "/articles":
      return "articles";
    case "/codepen":
      return "experiments";
    case "/experience":
      return "experience";
    case "/skills":
      return "skills";
    case "/testimonials":
      return "testimonials";
    case "/bookmarks":
      return "bookmarks";
    case "/golf":
      return "golf";
    case "/contact":
      return "contact";
    case "/links":
      return "links";
    default:
      return undefined;
  }
}

/** Titles get the site name once: "Projects — Badger3000", never twice. */
export function pageTitle(title: string | undefined): string {
  if (!title) return DEFAULT_TITLE;
  return title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
}

/**
 * The canonical form of a path on `site`: no trailing slash (except `/`), no
 * `.html`, no query or hash. Build output is `projects.html`, and `Astro.url`
 * can carry either form depending on dev vs build.
 */
export function canonicalUrl(pathname: string, site: URL): string {
  const path = pathname.replace(/(\/index)?\.html$/, "").replace(/\/+$/, "");
  return new URL(path || "/", site).href;
}

/** An absolute URL for an image given as a path or a full URL. */
export function absoluteUrl(src: string, site: URL): string {
  return new URL(src, site).href;
}
