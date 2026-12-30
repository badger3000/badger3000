/**
 * Closing a `Drawer.astro`: its close button, a click on the scrim, and leaving
 * the page. Esc is the dialog's own. Each page opens its drawer itself and
 * listens for `close` to tidy up.
 *
 * And resizing one that is `resizable`: drag its left edge, or arrow keys on it.
 * The width is kept per drawer; a double-click goes back to the default.
 */
import { delegate, island } from "./island.ts";

/** A drag that ends over the scrim must not count as a click on it. */
let resizing = false;

delegate("click", "[data-side-drawer-close]", (button) => button.closest("dialog")?.close());

// A click on the backdrop lands on the dialog element itself; one on its own
// padding must not close it (same rule as the mobile drawer in shell.ts).
delegate<MouseEvent>("click", "[data-side-drawer]", (el, event) => {
  if (resizing || event.target !== el) return;
  const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = el;
  const inside = event.clientX >= left && event.clientX <= left + width && event.clientY >= top && event.clientY <= top + height;
  if (!inside) (el as HTMLDialogElement).close();
});

document.addEventListener("astro:before-swap", () => {
  for (const el of document.querySelectorAll<HTMLDialogElement>("[data-side-drawer][open]")) el.close();
});

// --- Resize -----------------------------------------------------------------

const DEFAULT = 480;
const MIN = 380;
/** Leaves some of the page to click, to close it. */
const PAGE = 80;
const most = () => Math.max(MIN, innerWidth - PAGE);

island("[data-side-drawer-resize]", (handle) => {
  const drawer = handle.closest("dialog");
  if (!drawer) return;
  const key = `badger-drawer-${drawer.id}`;
  const off = new AbortController();
  const on = { signal: off.signal };

  /** What the reader chose; the CSS fits it to the window. */
  let width = DEFAULT;
  const set = (next: number) => {
    width = Math.round(Math.min(Math.max(next, MIN), most()));
    drawer.style.setProperty("--drawer-w", `${width}px`);
    handle.setAttribute("aria-valuenow", String(width));
    handle.setAttribute("aria-valuemax", String(most()));
    handle.setAttribute("aria-valuetext", `${width} pixels`);
  };
  const keep = () => {
    try {
      localStorage.setItem(key, String(width));
    } catch {
      // Private mode: it lasts as long as the page.
    }
  };
  let saved = NaN;
  try {
    saved = Number(localStorage.getItem(key) ?? NaN);
  } catch {
    // Storage is off: start at the default.
  }
  // Not clamped to this window: a narrow one must not shrink the saved width.
  if (saved >= MIN) {
    width = saved;
    drawer.style.setProperty("--drawer-w", `${saved}px`);
    handle.setAttribute("aria-valuenow", String(Math.min(saved, most())));
  }
  handle.setAttribute("aria-valuemax", String(most()));

  let from: { x: number; width: number } | undefined;
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    from = { x: event.clientX, width: drawer.offsetWidth };
    handle.setPointerCapture(event.pointerId);
    drawer.dataset.resizing = "";
    resizing = true;
  }, on);
  handle.addEventListener("pointermove", (event) => {
    if (from) set(from.width + from.x - event.clientX);
  }, on);
  const end = () => {
    if (!from) return;
    from = undefined;
    delete drawer.dataset.resizing;
    keep();
    setTimeout(() => (resizing = false));
  };
  handle.addEventListener("pointerup", end, on);
  handle.addEventListener("pointercancel", end, on);
  handle.addEventListener("mousedown", (event) => event.preventDefault(), on);
  handle.addEventListener("dblclick", () => {
    set(DEFAULT);
    keep();
  }, on);
  handle.addEventListener("keydown", (event) => {
    const now = drawer.offsetWidth;
    const to = { ArrowLeft: now + 40, ArrowRight: now - 40, Home: MIN, End: most(), Enter: DEFAULT }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    set(to);
    keep();
  }, on);

  return () => {
    off.abort();
    resizing = false;
  };
});
