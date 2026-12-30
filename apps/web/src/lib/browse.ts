/**
 * The topic chips on a browse screen.
 *
 * The site is a static build, so there is no server to ask: each item carries
 * `data-item` and `data-topic`, and this hides the ones outside the pressed
 * chip. The root gets `data-filtered` while a topic is chosen. A root that also has `button[data-view]`s and a `[data-grid]` gets the
 * grid | list toggle (Projects).
 *
 * Mounted through `island()`, so it binds once per `[data-browse]` per page-load.
 */
import { island } from "./island.ts";

island("[data-browse]", (root) => {
  // Items are the root's; the controls can sit anywhere on the page — the
  // FilterBar is a sibling of the root, not inside it.
  const page = root.closest("main") ?? document;
  const items = Array.from(root.querySelectorAll<HTMLElement>("[data-item]"));
  const chips = Array.from(page.querySelectorAll<HTMLButtonElement>("[data-filter-chip]"));

  for (const chip of chips) {
    chip.addEventListener("click", () => {
      const topic = chip.dataset.filterChip ?? "all";
      for (const other of chips) other.setAttribute("aria-pressed", String(other === chip));
      for (const item of items) item.hidden = topic !== "all" && item.dataset.topic !== topic;
      root.toggleAttribute("data-filtered", topic !== "all");
    });
  }

  const grid = root.querySelector<HTMLElement>("[data-grid]");
  const views = Array.from(page.querySelectorAll<HTMLButtonElement>("button[data-view]"));
  for (const button of views) {
    button.addEventListener("click", () => {
      grid?.setAttribute("data-view", button.dataset.view ?? "grid");
      for (const other of views) other.setAttribute("aria-pressed", String(other === button));
    });
  }
});
