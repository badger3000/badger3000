/**
 * Brand glyph paths for `BrandIcon` — Tabler Icons' outline brand set (MIT,
 * © Paweł Kuna, https://tabler.io/icons). Only the brands the site links to.
 */
export const BRAND_PATHS = {
  github: [
    "M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5",
  ],
  linkedin: [
    "M8 11v5",
    "M8 8v.01",
    "M12 16v-5",
    "M16 16v-3a2 2 0 1 0 -4 0",
    "M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4l0 -10",
  ],
  codepen: [
    "M3 15l9 6l9 -6l-9 -6l-9 6",
    "M3 9l9 6l9 -6l-9 -6l-9 6",
    "M3 9l0 6",
    "M21 9l0 6",
    "M12 3l0 6",
    "M12 15l0 6",
  ],
} as const;

export type Brand = keyof typeof BRAND_PATHS;

/** The brand for a URL's host, e.g. "https://www.linkedin.com/in/x" → "linkedin". */
export function brandFor(url: string): Brand | undefined {
  let host: string;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
  return (Object.keys(BRAND_PATHS) as Brand[]).find((brand) => host === `${brand}.com` || host === `${brand}.io`);
}
