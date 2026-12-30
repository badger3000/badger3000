/**
 * A pen's page: the floating menu over the running pen, and the drawer with its
 * source. The drawer opens like a course on /golf (Drawer.astro, lib/drawer.ts):
 * `?source=css` in the URL while it is open, and a link with it opens it.
 *
 * While the pen is in use the menu shrinks to its Code button, so it covers as
 * little of the pen as it can. It is clipped, not laid out again: the button
 * never moves, and what is clipped takes no clicks.
 */
import { island } from "./island.ts";
import { menuAt, moveMenu, placeMenu, resetMenu } from "./pen-menu.ts";

const PARAM = "source";
const setParam = (value: string | null) => {
  const url = new URL(location.href);
  if (url.searchParams.get(PARAM) === value) return;
  if (value === null) url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, value);
  history.replaceState(history.state, "", url);
};

island("[data-pen-page]", (stage) => {
  const menu = stage.querySelector<HTMLElement>("[data-pen-menu]");
  const code = stage.querySelector<HTMLElement>("[data-pen-code]");
  const full = stage.querySelector<HTMLElement>("[data-pen-full]");
  const drawer = document.querySelector<HTMLDialogElement>("[data-pen-source]");
  if (!menu || !code || !drawer) return;

  const off = new AbortController();
  const on = { signal: off.signal };

  // --- shrink the menu while the pen is in use ---
  const pen = stage.querySelector<HTMLIFrameElement>("iframe");
  let shrinking: ReturnType<typeof setTimeout> | undefined;
  const grow = () => {
    clearTimeout(shrinking);
    delete stage.dataset.busy;
  };
  const shrink = (wait: number) => {
    clearTimeout(shrinking);
    shrinking = setTimeout(() => {
      // Someone on the keyboard is still in the menu.
      if (!menu.querySelector(":focus-visible")) stage.dataset.busy = "true";
    }, wait);
  };
  // The frame's own events never reach this page, but crossing its edge does,
  // and so does focus moving into it (a tap, or the keyboard).
  const mouse = (fn: () => void) => (event: PointerEvent) => {
    if (event.pointerType !== "touch") fn();
  };
  pen?.addEventListener("pointerenter", mouse(() => shrink(500)), on);
  pen?.addEventListener("pointerleave", mouse(grow), on);
  menu.addEventListener("pointerenter", mouse(grow), on);
  addEventListener("blur", () => setTimeout(() => {
    if (pen && document.activeElement === pen) shrink(0);
  }), on);
  addEventListener("focus", grow, on);

  // --- drag the menu ---
  // From anywhere on it: a press only becomes a drag once it has moved, so the
  // buttons and links still work.
  const move = stage.querySelector<HTMLElement>("[data-pen-move]");
  let drag: { id: number; x: number; y: number; at: { x: number; y: number }; moved: boolean } | undefined;
  menu.addEventListener("pointerdown", (event) => {
    const at = menuAt();
    if (event.button !== 0 || !at) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at, moved: false };
  }, on);
  addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      // Keeps the moves coming when the pointer crosses the pen's frame.
      menu.setPointerCapture(event.pointerId);
      stage.dataset.moving = "";
    }
    moveMenu({ x: drag.at.x + dx, y: drag.at.y + dy });
  }, on);
  const drop = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    // The click that ends a drag comes right after this, and must do nothing.
    setTimeout(() => {
      drag = undefined;
      delete stage.dataset.moving;
    });
  };
  addEventListener("pointerup", drop, on);
  addEventListener("pointercancel", drop, on);
  menu.addEventListener("click", (event) => {
    if (!drag?.moved) return;
    event.preventDefault();
    event.stopPropagation();
  }, { ...on, capture: true });
  // A link would be dragged as a link.
  menu.addEventListener("dragstart", (event) => event.preventDefault(), on);

  move?.addEventListener("dblclick", resetMenu, on);
  move?.addEventListener("keydown", (event) => {
    const by = event.shiftKey ? 96 : 24;
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-by, 0],
      ArrowRight: [by, 0],
      ArrowUp: [0, -by],
      ArrowDown: [0, by],
    };
    const step = steps[event.key];
    const at = menuAt();
    if (event.key !== "Home" && !step) return;
    event.preventDefault();
    if (step && at) moveMenu({ x: at.x + step[0], y: at.y + step[1] });
    else resetMenu();
  }, on);

  /** The press began on the shrunken menu: a tap there only brings it back. */
  let shrunk = false;
  code.addEventListener("pointerdown", () => (shrunk = stage.dataset.busy === "true"), on);
  menu.addEventListener("focusin", grow, on);

  // --- the drawer ---
  const tabs = [...drawer.querySelectorAll<HTMLElement>("[role=tab]")];
  const copy = drawer.querySelector<HTMLElement>("[data-pen-copy]");
  const panelOf = (tab: HTMLElement) => document.getElementById(tab.getAttribute("aria-controls") ?? "");
  const current = () => tabs.find((tab) => tab.getAttribute("aria-selected") === "true");

  const select = (tab: HTMLElement) => {
    for (const other of tabs) {
      const active = other === tab;
      other.setAttribute("aria-selected", String(active));
      other.tabIndex = active ? 0 : -1;
      const panel = panelOf(other);
      if (panel) panel.hidden = !active;
    }
    if (copy) copy.hidden = !panelOf(tab)?.querySelector("pre");
    if (drawer.open) setParam(tab.dataset.tab ?? null);
  };
  const open = () => {
    if (!drawer.open) drawer.showModal();
    setParam(current()?.dataset.tab ?? null);
  };

  code.addEventListener("click", () => {
    if (shrunk) grow();
    else open();
    shrunk = false;
  }, on);
  drawer.addEventListener("close", () => {
    setParam(null);
    code.focus({ preventScroll: true });
  }, on);

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab), on);
    tab.addEventListener("keydown", (event) => {
      const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      if (!next) return;
      select(next);
      next.focus();
    }, on);
  });

  // --- copy ---
  let timer: ReturnType<typeof setTimeout> | undefined;
  copy?.addEventListener("click", () => {
    const text = drawer.querySelector("[role=tabpanel]:not([hidden]) pre")?.textContent ?? "";
    const label = copy.querySelector<HTMLElement>("[data-label]");
    const say = (words: string) => {
      if (!label) return;
      label.textContent = words;
      clearTimeout(timer);
      timer = setTimeout(() => (label.textContent = "Copy"), 1800);
    };
    navigator.clipboard.writeText(text).then(() => say("Copied"), () => say("Copy failed"));
  }, on);

  // --- full screen ---
  if (full && document.fullscreenEnabled) {
    const alone = () => document.fullscreenElement === stage;
    full.hidden = false;
    full.addEventListener("click", () => {
      void (alone() ? document.exitFullscreen() : stage.requestFullscreen()).catch(() => {});
    }, on);
    document.addEventListener("fullscreenchange", () => full.setAttribute("aria-pressed", String(alone())), on);
  }

  // --- how much of the menu is the Code button ---
  const measure = () => {
    menu.style.setProperty("--clip-l", `${code.offsetLeft - 8}px`);
    menu.style.setProperty("--clip-r", `${menu.offsetWidth - code.offsetLeft - code.offsetWidth - 8}px`);
  };
  const observer = new ResizeObserver(() => {
    measure();
    placeMenu();
  });
  observer.observe(menu);
  observer.observe(stage);
  measure();

  // Deep link: /codepen/pixel-forge?source=js opens it on load.
  const wanted = new URL(location.href).searchParams.get(PARAM);
  if (wanted !== null) {
    const tab = tabs.find((candidate) => candidate.dataset.tab === wanted);
    if (tab) select(tab);
    open();
  }

  return () => {
    off.abort();
    observer.disconnect();
    clearTimeout(timer);
    clearTimeout(shrinking);
  };
});
