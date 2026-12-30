/**
 * Closing a `Drawer.astro`: its close button, a click on the scrim, and leaving
 * the page. Esc is the dialog's own. Each page opens its drawer itself and
 * listens for `close` to tidy up.
 */
import { delegate } from "./island.ts";

delegate("click", "[data-side-drawer-close]", (button) => button.closest("dialog")?.close());

// A click on the backdrop lands on the dialog element itself; one on its own
// padding must not close it (same rule as the mobile drawer in shell.ts).
delegate<MouseEvent>("click", "[data-side-drawer]", (el, event) => {
  if (event.target !== el) return;
  const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = el;
  const inside = event.clientX >= left && event.clientX <= left + width && event.clientY >= top && event.clientY <= top + height;
  if (!inside) (el as HTMLDialogElement).close();
});

document.addEventListener("astro:before-swap", () => {
  for (const el of document.querySelectorAll<HTMLDialogElement>("[data-side-drawer][open]")) el.close();
});
