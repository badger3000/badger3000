/**
 * The sidebar nav's active fill (components/Sidebar.astro), a pill behind the
 * current page's item.
 *
 * The router replaces the sidebar on every navigation, so the new pill is put
 * where the old one was and glides from there. Reduced motion is base.css's:
 * every transition is instant.
 */
type Box = { y: number; height: number };

const nav = () => document.querySelector<HTMLElement>("[data-glide]");
const pill = () => nav()?.querySelector<HTMLElement>("[data-glide-pill]");
const current = () => nav()?.querySelector<HTMLElement>('a[aria-current="page"]');
const boxOf = (item: HTMLElement): Box => ({ y: item.offsetTop, height: item.offsetHeight });

const put = (el: HTMLElement, { y, height }: Box, shown = true) => {
  el.style.transform = `translateY(${y}px)`;
  el.style.height = `${height}px`;
  el.style.opacity = shown ? "1" : "0";
};
/** `put` with no travel. */
const jump = (el: HTMLElement, box: Box) => {
  el.style.transition = "none";
  put(el, box);
  void el.offsetHeight;
  el.style.transition = "";
};

/** Where the pill is right now, part way through a glide or not. */
const whereIsPill = (): Box | undefined => {
  const list = nav();
  const el = pill();
  if (!list || el?.style.opacity !== "1") return;
  const box = el.getBoundingClientRect();
  return box.height ? { y: box.top - list.getBoundingClientRect().top, height: box.height } : undefined;
};

/** Put the pill behind the current item, gliding there from `from`. */
const settle = (from?: Box) => {
  const list = nav();
  const el = pill();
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

let left: Box | undefined;
document.addEventListener("astro:before-swap", () => {
  left = whereIsPill();
});
document.addEventListener("astro:after-swap", () => settle(left));

settle();
// A late font can change a row's height.
void document.fonts.ready.then(() => settle(whereIsPill()));
matchMedia("(min-width: 721px)").addEventListener("change", () => settle());
