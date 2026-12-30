/**
 * What moves between pages, on top of the router's fade (Base.astro has the
 * CSS). Imported by AppShell, so it is there before the first navigation.
 *
 *   card → pen   the card's cover grows into the stage, and back again
 *   pen → pen    slides sideways, the way the pager points
 *
 * A pen's embed takes a moment. Until it has loaded, its cover and title hold
 * the stage (`data-loading` on `.pen`), and then the pen fades in.
 */
import { placeMenu } from "./pen-menu.ts";

/** Names the pair the browser morphs; `.pen` has it in its own CSS. */
const STAGE = "pen-stage";
/** Long enough for a slow embed, short enough to never hide a pen for good. */
const PATIENCE = 6000;

const isPen = (url: URL) => /^\/codepen\/[^/]+\/?$/.test(url.pathname);

/** The cover of the card that links to `url`, if it can be seen. */
const coverFor = (url: URL): HTMLElement | undefined => {
  const path = url.pathname.replace(/\/$/, "");
  const link = document.querySelector(`[data-grid] a[href="${CSS.escape(path)}"]`);
  const cover = link?.closest("article")?.querySelector<HTMLElement>(":scope > .cover");
  const view = document.querySelector(".body")?.getBoundingClientRect();
  if (!cover || !view) return;
  const { top, bottom, height } = cover.getBoundingClientRect();
  return height > 0 && bottom > view.top && top < view.bottom ? cover : undefined;
};

/** Hold the stage until the embed has loaded. */
const hold = () => {
  const pen = document.querySelector<HTMLElement>("[data-pen-page] .pen");
  const frame = pen?.querySelector("iframe");
  if (!pen || !frame) return;
  pen.dataset.loading = "";
  const show = () => delete pen.dataset.loading;
  frame.addEventListener("load", show, { once: true });
  setTimeout(show, PATIENCE);
};

let from: URL | undefined;
let to: URL | undefined;

document.addEventListener("astro:before-preparation", (event) => {
  ({ from, to } = event);
  for (const named of document.querySelectorAll<HTMLElement>("[data-grid] .cover")) named.style.viewTransitionName = "";
  if (isPen(to) && !isPen(from)) {
    const cover = coverFor(to);
    if (cover) cover.style.viewTransitionName = STAGE;
  }
});

document.addEventListener("astro:before-swap", (event) => {
  const root = event.newDocument.documentElement;
  if (!isPen(event.from) || !isPen(event.to)) return;
  const link = event.sourceElement?.closest("a");
  root.dataset.pager = link?.rel === "prev" || (!link && event.direction === "back") ? "previous" : "next";
  event.viewTransition.finished.finally(() => delete document.documentElement.dataset.pager);
});

document.addEventListener("astro:after-swap", () => {
  hold();
  placeMenu();
  if (!from || !to || !isPen(from) || isPen(to)) return;
  const left = from;
  // After AppShell's own listener has put the scroll back, which decides whether
  // the card is in view.
  queueMicrotask(() => {
    const cover = coverFor(left);
    if (cover) cover.style.viewTransitionName = STAGE;
  });
});

// The first page: this runs before it is painted, unless it loaded already.
if (document.readyState !== "complete") hold();
placeMenu();
