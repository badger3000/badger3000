/**
 * The search dialog (components/SearchDialog.astro): opening it, painting the
 * results and driving them from the keyboard. Document-level delegates, so they
 * outlive every client-side navigation (see island.ts).
 *
 * The index and MiniSearch are fetched the first time someone reaches for
 * search, not with the page. Results are real links: the router (or, for an
 * external one, the browser) does the navigating.
 */
import { delegate, island } from "../island.ts";
import type { SearchRecord } from "./records.ts";
import type { SearchResults } from "./engine.ts";

type Search = (query: string) => SearchResults;

let loading: Promise<Search> | undefined;
const load = (): Promise<Search> =>
  (loading ??= Promise.all([
    import("./engine.ts"),
    fetch("/search-index.json").then((response) => {
      if (!response.ok) throw new Error(`search index: ${response.status}`);
      return response.json() as Promise<SearchRecord[]>;
    }),
  ])
    .then(([engine, records]) => engine.createSearch(records))
    .catch((error) => {
      loading = undefined; // the next try fetches again
      throw error;
    }));

const dialog = () => document.querySelector<HTMLDialogElement>("[data-search-dialog]");
const part = <T extends HTMLElement = HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-search-dialog] [data-search-${name}]`);
const options = () => Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-search-results] [role="option"]'));
const selected = () => options().find((option) => option.getAttribute("aria-selected") === "true");

const select = (next: HTMLElement | undefined, scroll = false) => {
  for (const option of options()) option.setAttribute("aria-selected", String(option === next));
  const input = part("input");
  if (!next) {
    input?.removeAttribute("aria-activedescendant");
    return;
  }
  input?.setAttribute("aria-activedescendant", next.id);
  if (scroll) next.scrollIntoView({ block: "nearest" });
};

const clone = (template: string): HTMLElement =>
  part<HTMLTemplateElement>(template)!.content.firstElementChild!.cloneNode(true) as HTMLElement;

const paint = (query: string, { groups, shown, total }: SearchResults) => {
  const list = part("results")!;
  let n = 0;
  list.replaceChildren(
    ...groups.map((group) => {
      const section = clone("group");
      const label = section.querySelector<HTMLElement>("[data-search-label]")!;
      label.textContent = group.label;
      label.id = `search-group-${group.type}`;
      section.setAttribute("aria-labelledby", label.id);
      for (const record of group.records) {
        const row = clone("row") as HTMLAnchorElement;
        row.id = `search-option-${n++}`;
        row.href = record.href;
        const glyph = part<HTMLTemplateElement>(`icon="${record.icon ?? group.icon}"`);
        if (glyph) row.querySelector("[data-search-icon-slot]")!.append(glyph.content.cloneNode(true));
        row.querySelector("[data-search-title]")!.textContent = record.title;
        row.querySelector("[data-search-meta]")!.textContent = record.meta;
        if (record.external) {
          row.dataset.external = "";
          row.target = "_blank";
          row.rel = "noopener noreferrer";
          row.querySelector<HTMLElement>("[data-search-newtab]")!.hidden = false;
        }
        section.append(row);
      }
      return section;
    }),
  );

  const none = shown === 0;
  part("empty")!.hidden = !none;
  if (none) part("empty-title")!.textContent = `No results for “${query.trim()}”`;
  const noun = query.trim() ? "result" : "page";
  part("count")!.textContent =
    shown < total ? `${shown} of ${total} ${noun}s` : `${total} ${noun}${total === 1 ? "" : "s"}`;

  select(options()[0]);
  part("results")!.parentElement!.scrollTop = 0;
};

const render = async () => {
  if (!dialog()?.open) return;
  part("error")!.hidden = true;
  if (!part("results")!.childElementCount) part("count")!.textContent = "Loading…";
  let search: Search;
  try {
    search = await load();
  } catch {
    if (!dialog()?.open) return;
    part("results")!.replaceChildren();
    part("empty")!.hidden = true;
    part("error")!.hidden = false;
    part("count")!.textContent = "";
    select(undefined);
    return;
  }
  if (!dialog()?.open) return;
  // Read now, not before the await: the field may have moved on.
  const query = part<HTMLInputElement>("input")!.value;
  paint(query, search(query));
};

const open = () => {
  const el = dialog();
  if (!el || el.open) return;
  el.showModal();
  const input = part<HTMLInputElement>("input")!;
  input.focus();
  input.select();
  void render();
};

// --- Opening and closing ----------------------------------------------------

delegate("click", "[data-search-open]", (button) => {
  // Safari does not focus a clicked button; the dialog returns focus to it.
  button.focus({ preventScroll: true });
  open();
});
// Start the download as the pointer or focus arrives, ahead of the click.
const warm = () => void load().catch(() => {});
delegate("pointerover", "[data-search-open]", warm);
delegate("focusin", "[data-search-open]", warm);

delegate("click", "[data-search-close]", () => dialog()?.close());
delegate("click", "[data-search-retry]", () => {
  part<HTMLInputElement>("input")?.focus();
  void render();
});

// A click on the backdrop lands on the dialog element itself (see drawer.ts).
delegate<MouseEvent>("click", "[data-search-dialog]", (el, event) => {
  if (event.target !== el) return;
  const { left, right, top, bottom } = el.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  if (x < left || x > right || y < top || y > bottom) (el as HTMLDialogElement).close();
});

document.addEventListener("astro:before-swap", () => dialog()?.close());

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
island("[data-search-hint]", (hint) => {
  if (!mac) hint.textContent = "Ctrl K";
});

document.addEventListener("keydown", (event) => {
  const el = dialog();
  if (!el || event.defaultPrevented || event.altKey || event.shiftKey) return;
  // Only the platform's own modifier: Ctrl K in a Mac field deletes to the end.
  if (event.key.toLowerCase() === "k" && (mac ? event.metaKey : event.ctrlKey)) {
    event.preventDefault();
    if (el.open) el.close();
    else open();
    return;
  }
  if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
  const typing = (event.target as Element | null)?.closest("input, textarea, select, [contenteditable]");
  if (typing || document.querySelector("dialog[open]")) return;
  event.preventDefault();
  open();
});

// --- The list ---------------------------------------------------------------

delegate("input", "[data-search-input]", () => void render());

delegate<KeyboardEvent>("keydown", "[data-search-input]", (_input, event) => {
  if (event.isComposing) return;
  const rows = options();
  const current = selected();
  const at = current ? rows.indexOf(current) : -1;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    select(rows[(at + step + rows.length) % rows.length], true);
  } else if (event.key === "Enter" && current) {
    event.preventDefault();
    if (event.metaKey || event.ctrlKey) window.open(current.href, "_blank", "noopener");
    else current.click();
  }
});

delegate("pointermove", '[data-search-results] [role="option"]', (row) => {
  if (row.getAttribute("aria-selected") !== "true") select(row);
});

delegate<MouseEvent>("click", '[data-search-results] [role="option"]', (row, event) => {
  // Opening in another tab leaves the search as it was.
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = row as HTMLAnchorElement;
  // A section on this page may be hidden by the page's own filter: clear it.
  if (link.pathname === location.pathname && link.hash) {
    const filter = document.querySelector<HTMLInputElement>('main input[name="q"]');
    if (filter?.value) {
      filter.value = "";
      filter.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  dialog()?.close();
});
