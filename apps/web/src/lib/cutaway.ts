/**
 * The seam on a pen page: drag it and the running pen gives way to its source.
 *
 * `--seam` on the stage is the pen's width. The pen is laid out at that width,
 * so it responds like a resized window and nothing in it is ever covered. In a
 * narrow stage (`COMPACT`, the same number as the container query in
 * pages/codepen/[slug].astro) there is no room for both, and a button swaps them instead.
 *
 * While the pen is in use the menu shrinks to its handle, so it covers as little
 * of the pen as it can. It is clipped, not laid out again: the handle never
 * moves, and what is clipped takes no clicks.
 */
import { island } from "./island.ts";

const COMPACT = 680;
/** Neither side is useful below this. */
const MIN = 320;
const DEFAULT = 0.53;
const KEY = "badger-seam";

const recall = () => {
  try {
    const saved = Number(sessionStorage.getItem(KEY) ?? DEFAULT);
    return saved > 0 && saved <= 1 ? saved : DEFAULT;
  } catch {
    return DEFAULT;
  }
};
const remember = (seam: number) => {
  try {
    sessionStorage.setItem(KEY, String(seam));
  } catch {
    // Private mode: the next pen opens at the default.
  }
};

island("[data-cutaway]", (stage) => {
  const menu = stage.querySelector<HTMLElement>("[data-cutaway-menu]");
  const body = stage.querySelector<HTMLElement>("[data-cutaway-body]");
  const grip = stage.querySelector<HTMLElement>("[data-cutaway-grip]");
  const edge = stage.querySelector<HTMLElement>("[data-cutaway-edge]");
  const swap = stage.querySelector<HTMLElement>("[data-cutaway-swap]");
  const full = stage.querySelector<HTMLElement>("[data-cutaway-full]");
  if (!menu || !body || !grip || !edge) return;

  const off = new AbortController();
  const on = { signal: off.signal };

  let seam = recall();
  let opened = seam < 1 ? seam : DEFAULT;

  const compact = () => stage.clientWidth <= COMPACT;
  const alone = () => document.fullscreenElement === stage;

  const paint = () => {
    const width = stage.clientWidth;
    const shown = alone() ? 1 : seam;
    const px = shown >= 1 ? width : Math.min(Math.max(shown * width, MIN), width - MIN);
    stage.style.setProperty("--seam", `${px}px`);
    stage.dataset.closed = String(px >= width);
    grip.setAttribute("aria-valuenow", String(Math.round((1 - px / width) * 100)));
    grip.setAttribute("aria-valuetext", px >= width ? "Source hidden" : `Source ${Math.round((1 - px / width) * 100)}% open`);
    // Covered controls must not take focus.
    body.inert = compact() ? stage.dataset.view !== "code" : px >= width;

    menu.style.setProperty("--menu-w", `${menu.offsetWidth}px`);
    menu.style.setProperty("--grip-x", `${grip.offsetLeft + grip.offsetWidth / 2}px`);
    const handle = compact() && swap ? swap : grip;
    menu.style.setProperty("--clip-l", `${handle.offsetLeft - 8}px`);
    menu.style.setProperty("--clip-r", `${menu.offsetWidth - handle.offsetLeft - handle.offsetWidth - 8}px`);
  };
  const set = (next: number) => {
    const width = stage.clientWidth;
    // Closer to the edge than a usable panel: half of that closes it.
    seam = next * width > width - MIN / 2 ? 1 : Math.min(Math.max(next, MIN / width), 1 - MIN / width);
    if (seam < 1) opened = seam;
    paint();
  };
  const toggle = () => {
    set(seam < 1 ? 1 : opened);
    remember(seam);
  };

  // --- shrink while the pen is in use ---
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
      if (!from && !menu.querySelector(":focus-visible")) stage.dataset.busy = "true";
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
  menu.addEventListener("focusin", grow, on);
  addEventListener("blur", () => setTimeout(() => {
    if (pen && document.activeElement === pen) shrink(0);
  }), on);
  addEventListener("focus", grow, on);

  // --- drag ---
  let from: { x: number; seam: number; moved: boolean; shrunk: boolean } | undefined;
  for (const handle of [grip, edge]) {
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      from = { x: event.clientX, seam: seam * stage.clientWidth, moved: false, shrunk: stage.dataset.busy === "true" };
      handle.setPointerCapture(event.pointerId);
      // The iframe would swallow the moves otherwise.
      stage.dataset.dragging = "true";
    }, on);
    handle.addEventListener("pointermove", (event) => {
      if (!from) return;
      const dx = event.clientX - from.x;
      if (Math.abs(dx) > 3) from.moved = true;
      if (from.moved) set((from.seam + dx) / stage.clientWidth);
    }, on);
    const end = (event: PointerEvent) => {
      if (!from) return;
      const { moved, shrunk } = from;
      from = undefined;
      delete stage.dataset.dragging;
      if (moved) remember(seam);
      // A tap on the shrunken menu only brings it back.
      else if (shrunk) grow();
      else if (handle === grip && event.type === "pointerup") toggle();
    };
    handle.addEventListener("pointerup", end, on);
    handle.addEventListener("pointercancel", end, on);
  }

  // --- keyboard ---
  grip.addEventListener("keydown", (event) => {
    const step = 0.04;
    const max = 1 - MIN / stage.clientWidth;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => set(Math.min(seam, max + step) - step),
      ArrowRight: () => set(seam + step),
      Home: () => set(1),
      End: () => set(0),
      Enter: toggle,
      " ": toggle,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
    remember(seam);
  }, on);

  // --- compact: one or the other ---
  swap?.addEventListener("click", () => {
    const code = stage.dataset.view !== "code";
    stage.dataset.view = code ? "code" : "pen";
    swap.setAttribute("aria-pressed", String(code));
    grow();
    paint();
  }, on);

  // --- full screen ---
  if (full && document.fullscreenEnabled) {
    full.hidden = false;
    full.addEventListener("click", () => {
      void (alone() ? document.exitFullscreen() : stage.requestFullscreen()).catch(() => {});
    }, on);
    document.addEventListener("fullscreenchange", () => {
      full.setAttribute("aria-pressed", String(alone()));
      paint();
    }, on);
  }

  // --- tabs ---
  const tabs = [...stage.querySelectorAll<HTMLElement>("[role=tab]")];
  const copy = stage.querySelector<HTMLElement>("[data-cutaway-copy]");
  const panelOf = (tab: HTMLElement) => document.getElementById(tab.getAttribute("aria-controls") ?? "");
  const select = (tab: HTMLElement) => {
    for (const other of tabs) {
      const active = other === tab;
      other.setAttribute("aria-selected", String(active));
      other.tabIndex = active ? 0 : -1;
      const panel = panelOf(other);
      if (panel) panel.hidden = !active;
    }
    if (copy) copy.hidden = !panelOf(tab)?.querySelector("pre");
  };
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
    const code = stage.querySelector("[role=tabpanel]:not([hidden]) pre")?.textContent ?? "";
    const label = copy.querySelector<HTMLElement>("[data-label]");
    const say = (text: string) => {
      if (!label) return;
      label.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => (label.textContent = "Copy"), 1800);
    };
    navigator.clipboard.writeText(code).then(() => say("Copied"), () => say("Copy failed"));
  }, on);

  const observer = new ResizeObserver(paint);
  observer.observe(stage);
  observer.observe(menu);
  paint();

  return () => {
    off.abort();
    observer.disconnect();
    clearTimeout(timer);
    clearTimeout(shrinking);
  };
});
