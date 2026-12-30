/**
 * CodePen: the URLs a pen has, and its source files.
 *
 * The source comes from CodePen's API v2 at build time with `CODEPEN_API_KEY`
 * (server-only: a key can also edit and delete pens). The API reads the key
 * owner's pens and nobody else's. A missing key or a failed request costs the
 * page its source tabs, never the build: the pen itself is an embed.
 */
import { CODEPEN_API_KEY } from "astro:env/server";

/** The PRO embed theme with no header, tabs or footer. Not a secret. */
const EMBED_THEME = "58522";

/** Pens made in the CodePen 2.0 editor have a UUID and live under `/editor`. */
const isV2 = (id: string) => /^[\da-f]{8}-[\da-f-]{27}$/i.test(id);

export function penUrls(user: string, id: string) {
  const base = `https://codepen.io${isV2(id) ? "/editor" : ""}/${user}`;
  return {
    view: `${base}/pen/${id}`,
    embed: `${base}/embed/${id}?default-tab=result&theme-id=${EMBED_THEME}`,
    // CodePen has no fork URL: Fork is a button that POSTs. `?template=` opens a new
    // classic pen with this one's code. 2.0 pens have no such link; fork them there.
    fork: isV2(id) ? undefined : `https://codepen.io/pen?template=${id}`,
  };
}

export interface SourceFile {
  /** Tab name: the language, or the file name when it isn't a known one. */
  label: string;
  /** Shiki language. */
  lang: string;
  code: string;
  lines: number;
}

/** Extension → tab name, Shiki language, tab order. */
const TYPES: Record<string, [label: string, lang: string, order: number]> = {
  html: ["HTML", "html", 0],
  pug: ["Pug", "pug", 0],
  haml: ["Haml", "haml", 0],
  md: ["Markdown", "markdown", 0],
  css: ["CSS", "css", 1],
  scss: ["SCSS", "scss", 1],
  sass: ["Sass", "sass", 1],
  less: ["Less", "less", 1],
  styl: ["Stylus", "stylus", 1],
  js: ["JS", "jsx", 2],
  jsx: ["JSX", "jsx", 2],
  babel: ["Babel", "jsx", 2],
  ts: ["TS", "tsx", 2],
  tsx: ["TSX", "tsx", 2],
  coffee: ["CoffeeScript", "coffee", 2],
  vue: ["Vue", "vue", 2],
};
const MARKUP = 0;
/** Bigger than this is generated data, not something to read on a page. */
const MAX_CHARS = 60_000;

interface ApiFile {
  path: string;
  is_binary: boolean;
  content: string | null;
}

async function load(id: string): Promise<SourceFile[]> {
  const response = await fetch(`https://api.codepen.io/v2/pens/${encodeURIComponent(id)}/files`, {
    headers: { Authorization: `Bearer ${CODEPEN_API_KEY}` },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const files = ((await response.json()) as ApiFile[]).flatMap(({ path, is_binary, content }) => {
    // Top level only: a multi-page pen's folders are other versions of it.
    const type = /^\/[^/.][^/]*\.(\w+)$/.exec(path)?.[1]?.toLowerCase() ?? "";
    const known = TYPES[type];
    if (!known || is_binary || !content?.trim() || content.length > MAX_CHARS) return [];
    const [label, lang, order] = known;
    const code = content.replace(/\r\n/g, "\n").replace(/\s+$/, "");
    return [{ path, label, lang, order, code, lines: code.split("\n").length }];
  });

  // With a preprocessor, CodePen adds the page it wraps the markup in as
  // index.html. That is its boilerplate, not the pen.
  const preprocessed = files.some((file) => file.order === MARKUP && file.path !== "/index.html");
  const own = preprocessed ? files.filter((file) => file.path !== "/index.html") : files;

  return own
    .sort((a, b) => a.order - b.order)
    .map(({ path, label, lang, code, lines }) => ({
      label: own.filter((file) => file.label === label).length > 1 ? path.slice(1) : label,
      lang,
      code,
      lines,
    }));
}

const cache = new Map<string, Promise<SourceFile[]>>();
let warned = false;

export function penSource(id: string): Promise<SourceFile[]> {
  if (!CODEPEN_API_KEY) {
    if (!warned) console.warn("codepen: no CODEPEN_API_KEY, so the pen pages have no source tabs.");
    warned = true;
    return Promise.resolve([]);
  }
  let source = cache.get(id);
  if (!source) {
    source = load(id).catch((error: unknown) => {
      cache.delete(id);
      console.warn(`codepen: no source for pen ${id}: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    });
    cache.set(id, source);
  }
  return source;
}
