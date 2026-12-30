/**
 * The sidebar nav's two pills (components/Sidebar.astro). The active one sits
 * behind the current page's item. The hover one leaves it to follow the pointer
 * or keyboard focus, and goes back.
 *
 * The router replaces the sidebar on every navigation, so the new active pill
 * is put where the old one was and glides from there. Reduced motion is
 * base.css's: every transition is instant.
 */
import { delegate } from "./island.ts";

type Box = { y: number; height: number };

const nav = () => document.querySelector<HTMLElement>("[data-glide]");
const pill = (name: "active" | "hover") => nav()?.querySelector<HTMLElement>(`[data-glide-${name}]`);
const current = () => nav()?.querySelector<HTMLElement>('a[aria-current="page"]');
const boxOf = (item: HTMLElement): Box => ({ y: item.offsetTop, height: item.offsetHeight });

const put = (el: HTMLElement, { y, height }: Box, shown = true) => {
  el.style.transform = `translateY(${y}px)`;
  el.style.height = `${height}px`;
  el.style.opacity = shown ? "1" : "0";
};
/** `put` with no travel. */
const jump = (el: HTMLElement, box: Box, shown = true) => {
  el.style.transition = "none";
  put(el, box, shown);
  void el.offsetHeight;
  el.style.transition = "";
};

/** Where the active pill is right now, part way through a glide or not. */
const whereIsActive = (): Box | undefined => {
  const list = nav();
  const el = pill("active");
  if (!list || el?.style.opacity !== "1") return;
  const box = el.getBoundingClientRect();
  return box.height ? { y: box.top - list.getBoundingClientRect().top, height: box.height } : undefined;
};

/** Put the active pill behind the current item, gliding there from `from`. */
const settle = (from?: Box) => {
  const list = nav();
  const el = pill("active");
  if (!list || !el) return;
  // Before anything reads layout, so the item's own fill never fades out.
  list.dataset.glide = "on";
  const item = current();
  // Hidden on phones: nothing to measure.
  if (!list.offsetHeight) return;
  if (from) jump(el, from);
  if (!item) {
    // No page of the nav's (home, contact): fade out where it was.
    if (from) requestAnimationFrame(() => put(el, from, false));
    else el.style.opacity = "0";
    return;
  }
  if (from) requestAnimationFrame(() => put(el, boxOf(item)));
  else jump(el, boxOf(item));
};

const hover = (item: HTMLElement) => {
  const el = pill("hover");
  if (!el) return;
  // Coming out of hiding, it starts from the active item.
  if (el.style.opacity !== "1") jump(el, boxOf(current() ?? item), false);
  put(el, boxOf(item));
};
const rest = () => {
  const el = pill("hover");
  if (!el) return;
  const item = current();
  if (item) put(el, boxOf(item), false);
  else el.style.opacity = "0";
};

/** The href under the pointer, to carry the hover pill across a navigation. */
let pointed: string | null = null;

delegate<PointerEvent>("pointerover", "[data-glide] a", (item, event) => {
  if (event.pointerType === "touch") return;
  pointed = item.getAttribute("href");
  hover(item);
});
delegate<PointerEvent>("pointerout", "[data-glide]", (list, event) => {
  if (list.contains(event.relatedTarget as Node | null)) return;
  pointed = null;
  rest();
});
delegate("focusin", "[data-glide] a", (item) => {
  if (item.matches(":focus-visible")) hover(item);
});
delegate<FocusEvent>("focusout", "[data-glide]", (list, event) => {
  if (!list.contains(event.relatedTarget as Node | null)) rest();
});

let left: Box | undefined;
document.addEventListener("astro:before-swap", () => {
  left = whereIsActive();
});
document.addEventListener("astro:after-swap", () => {
  settle(left);
  const item = pointed && nav()?.querySelector<HTMLElement>(`a[href="${CSS.escape(pointed)}"]`);
  const el = pill("hover");
  if (item && el) jump(el, boxOf(item));
});

settle();
// A late font can change a row's height.
void document.fonts.ready.then(() => settle(whereIsActive()));
matchMedia("(min-width: 721px)").addEventListener("change", () => settle());
