/**
 * The source on a pen page: a panel that slides over the running pen.
 *
 * The pen always fills the stage and is never resized. In a wide stage the panel
 * comes from the right and rests wherever it is dragged. In a narrow one
 * (`COMPACT`, the same number as the container query in
 * pages/codepen/[slug].astro) it is a sheet from the bottom that rests closed,
 * half open or full. The menu rides the panel's leading edge either way.
 *
 * `--open` is how much of the panel shows and `--size` how big it is laid out,
 * so closing slides it away instead of squashing it.
 *
 * While the pen is in use the menu shrinks to its handle, so it covers as little
 * of the pen as it can. It is clipped, not laid out again: the handle never
 * moves, and what is clipped takes no clicks.
 */
import { island } from "./island.ts";

const COMPACT = 680;
/** Wide: the narrowest useful panel, and the strip of pen a wide one leaves. */
const MIN = 320;
const PEN_LEFT = 120;
const DEFAULT = 0.47;
/** Narrow: the half-way rest, and the strip of pen above a full sheet. */
const HALF = 0.55;
const PEN_ABOVE = 64;
/** Faster than this (px/ms) on release goes on to the next rest that way. */
const FLICK = 0.35;
/** Half the menu's height: the sheet's edge runs through its middle. */
const MENU_HALF = 28;
const KEY = "badger-source";

/** Kept for the session, so a reader paging through source keeps seeing it. */
interface Saved {
  open: boolean;
  /** Share of a wide stage. */
  share: number;
}
const recall = (): Saved => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Saved> | null;
    const share = Number(saved?.share);
    return { open: saved?.open === true, share: share > 0 && share < 1 ? share : DEFAULT };
  } catch {
    return { open: false, share: DEFAULT };
  }
};
const remember = (saved: Saved) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Private mode: the next pen opens with the source closed.
  }
};

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

island("[data-cutaway]", (stage) => {
  const menu = stage.querySelector<HTMLElement>("[data-cutaway-menu]");
  const body = stage.querySelector<HTMLElement>("[data-cutaway-body]");
  const head = stage.querySelector<HTMLElement>("[data-cutaway-head]");
  const grip = stage.querySelector<HTMLElement>("[data-cutaway-grip]");
  const edge = stage.querySelector<HTMLElement>("[data-cutaway-edge]");
  const full = stage.querySelector<HTMLElement>("[data-cutaway-full]");
  if (!menu || !body || !head || !grip || !edge) return;

  const off = new AbortController();
  const on = { signal: off.signal };

  const saved = recall();
  const compact = () => stage.clientWidth <= COMPACT;
  /** The stage's length along the way the panel moves. */
  const length = () => (compact() ? stage.clientHeight : stage.clientWidth);
  const most = () => length() - (compact() ? PEN_ABOVE : PEN_LEFT);
  /** Where the source rests when it is opened with a tap. */
  const rest = () => (compact() ? length() * HALF : clamp(saved.share * length(), MIN, most()));

  /** How much of the panel shows, in px. */
  let open = saved.open ? rest() : 0;

  /** From the handle's middle to the stage's edge, with the source closed. */
  let reach = 0;

  const paint = () => {
    const small = compact();
    stage.dataset.closed = String(open <= 0);
    stage.style.setProperty("--open", `${open}px`);
    stage.style.setProperty("--size", `${open > 0 ? Math.max(open, small ? length() * HALF : MIN) : rest()}px`);
    // Covered controls must not take focus.
    body.inert = open <= 0;

    const shown = Math.round((open / length()) * 100);
    grip.setAttribute("aria-orientation", small ? "vertical" : "horizontal");
    grip.setAttribute("aria-valuenow", String(shown));
    grip.setAttribute("aria-valuetext", open > 0 ? `Source ${shown}% open` : "Source closed");

    // The menu sits in the bottom corner (narrow: bottom middle) and is moved
    // from there. The handle's label comes and goes above, so measure now.
    const middle = grip.offsetLeft + grip.offsetWidth / 2;
    const bottom = parseFloat(getComputedStyle(menu).bottom) || 0;
    if (small) {
      reach = bottom + MENU_HALF;
      menu.style.setProperty("--menu-x", "0px");
      menu.style.setProperty("--menu-y", `${-Math.max(0, open - reach)}px`);
    } else {
      const right = 16;
      reach = right + menu.offsetWidth - middle;
      const spare = stage.clientWidth - menu.offsetWidth - right * 2;
      menu.style.setProperty("--menu-x", `${-clamp(open - reach, 0, spare)}px`);
      menu.style.setProperty("--menu-y", "0px");
    }
    menu.style.setProperty("--clip-l", `${grip.offsetLeft - 8}px`);
    menu.style.setProperty("--clip-r", `${menu.offsetWidth - grip.offsetLeft - grip.offsetWidth - 8}px`);
  };
  const set = (next: number) => {
    open = clamp(next, 0, most());
    paint();
  };
  const settle = (next: number) => {
    set(next);
    if (!compact() && open > 0) saved.share = open / length();
    saved.open = open > 0;
    remember(saved);
  };
  const toggle = () => settle(open > 0 ? 0 : rest());
  const stops = () => [0, length() * HALF, most()];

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
  let from: { at: number; open: number; moved: boolean; shrunk: boolean } | undefined;
  /** The last two moves, for a flick. */
  let trail: { at: number; time: number }[] = [];
  let easing: ReturnType<typeof setTimeout> | undefined;
  /** Grows as the pointer moves the way the panel opens. */
  const along = (event: PointerEvent) => -(compact() ? event.clientY : event.clientX);

  for (const handle of [grip, edge, head]) {
    handle.addEventListener("pointerdown", (event) => {
      // The heading drags a sheet; beside the pen it is text to select.
      if (event.button !== 0 || (handle === head && !compact())) return;
      from = {
        at: along(event),
        open: open > 0 ? open : reach,
        moved: false,
        shrunk: stage.dataset.busy === "true",
      };
      trail = [];
      handle.setPointerCapture(event.pointerId);
      // The iframe would swallow the moves otherwise.
      stage.dataset.dragging = "true";
      if (open <= 0) {
        // The panel has to catch up with the handle once: ease that, then track.
        stage.dataset.easing = "true";
        easing = setTimeout(() => delete stage.dataset.easing, 250);
      }
    }, on);
    // A mouse press would also start selecting text, and the next drag would
    // then drag that text instead of the panel.
    if (handle !== head) handle.addEventListener("mousedown", (event) => event.preventDefault(), on);
    handle.addEventListener("pointermove", (event) => {
      if (!from) return;
      const moved = along(event) - from.at;
      if (Math.abs(moved) > 4) from.moved = true;
      trail = [...trail.slice(-1), { at: along(event), time: event.timeStamp }];
      if (from.moved) set(from.open + moved);
    }, on);
    const end = (event: PointerEvent) => {
      if (!from) return;
      const { moved, shrunk } = from;
      from = undefined;
      clearTimeout(easing);
      delete stage.dataset.dragging;
      delete stage.dataset.easing;
      if (moved) {
        if (compact()) {
          const [a, b] = trail;
          // A pause before letting go is not a flick.
          const speed = a && b && b.time > a.time && event.timeStamp - b.time < 80 ? (b.at - a.at) / (b.time - a.time) : 0;
          if (Math.abs(speed) > FLICK) step(speed > 0 ? 1 : -1);
          else settle(stops().reduce((best, stop) => (Math.abs(stop - open) < Math.abs(best - open) ? stop : best)));
        } else {
          settle(open < MIN * 0.75 ? 0 : Math.max(open, MIN));
        }
      }
      // A tap on the shrunken menu only brings it back.
      else if (shrunk) grow();
      else if (handle === grip && event.type === "pointerup") toggle();
    };
    handle.addEventListener("pointerup", end, on);
    handle.addEventListener("pointercancel", end, on);
  }

  // --- keyboard ---
  const step = (direction: 1 | -1) => {
    if (compact()) {
      const at = stops();
      settle(direction > 0 ? (at.find((stop) => stop > open + 1) ?? open) : (at.findLast((stop) => stop < open - 1) ?? 0));
    } else {
      const next = open + direction * length() * 0.04;
      settle(next < MIN ? (direction > 0 ? MIN : 0) : next);
    }
  };
  grip.addEventListener("keydown", (event) => {
    const moves: Record<string, () => void> = {
      ArrowLeft: () => step(1),
      ArrowUp: () => step(1),
      ArrowRight: () => step(-1),
      ArrowDown: () => step(-1),
      Home: () => settle(0),
      End: () => settle(most()),
      Enter: toggle,
      " ": toggle,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  }, on);

  // --- full screen ---
  if (full && document.fullscreenEnabled) {
    const alone = () => document.fullscreenElement === stage;
    full.hidden = false;
    full.addEventListener("click", () => {
      void (alone() ? document.exitFullscreen() : stage.requestFullscreen()).catch(() => {});
    }, on);
    document.addEventListener("fullscreenchange", () => {
      full.setAttribute("aria-pressed", String(alone()));
      if (alone()) set(0);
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

  // A new stage size (rotation, window, fonts) keeps the source open or closed,
  // at the rest that fits the new shape.
  let was = { small: compact(), length: length() };
  const observer = new ResizeObserver(() => {
    if (from) return;
    const now = { small: compact(), length: length() };
    if (open > 0 && (now.small !== was.small || now.length !== was.length)) {
      const wasFull = was.small && now.small && open > was.length * HALF + 1;
      open = wasFull ? most() : rest();
    }
    was = now;
    paint();
  });
  observer.observe(stage);
  observer.observe(menu);
  paint();
  // Nothing slides on the first paint.
  const ready = requestAnimationFrame(() => requestAnimationFrame(() => (stage.dataset.ready = "true")));

  return () => {
    off.abort();
    observer.disconnect();
    clearTimeout(timer);
    clearTimeout(shrinking);
    clearTimeout(easing);
    cancelAnimationFrame(ready);
  };
});
