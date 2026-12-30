/**
 * Where a pen's floating menu sits. It starts where the CSS puts it (bottom
 * right, or bottom middle in a narrow stage) and can be dragged anywhere on the
 * stage. The place is kept as a share of the free space, so it survives a resize,
 * and separately for narrow stages, where the menu has another shape.
 */
const KEY = "badger-pen-menu";
const EDGE = 8;
/** The container query in pages/codepen/[slug].astro. */
const COMPACT = 680;

interface Spot {
  x: number;
  y: number;
}
type Shape = "wide" | "narrow";

const read = (): Partial<Record<Shape, Spot>> => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Record<Shape, Spot>> | null) ?? {};
  } catch {
    return {};
  }
};
const write = (spots: Partial<Record<Shape, Spot>>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(spots));
  } catch {
    // Private mode: the next pen has it back in the corner.
  }
};

const share = (value: unknown) => (typeof value === "number" && value >= 0 && value <= 1 ? value : undefined);
const clamp = (value: number, high: number) => Math.min(Math.max(value, 0), Math.max(high, 0));

const parts = () => {
  const stage = document.querySelector<HTMLElement>("[data-pen-page]");
  const menu = stage?.querySelector<HTMLElement>("[data-pen-menu]");
  if (!stage || !menu) return;
  return {
    menu,
    shape: (stage.clientWidth <= COMPACT ? "narrow" : "wide") as Shape,
    free: { x: stage.clientWidth - menu.offsetWidth - EDGE * 2, y: stage.clientHeight - menu.offsetHeight - EDGE * 2 },
  };
};

/** Put the menu where it was left. Called before the page is shown, too. */
export function placeMenu(): void {
  const now = parts();
  if (!now) return;
  const { menu, shape, free } = now;
  const spot = read()[shape];
  const x = share(spot?.x);
  const y = share(spot?.y);
  if (x === undefined || y === undefined) {
    menu.style.removeProperty("transform");
    return;
  }
  // `offset*` is the CSS place, whatever the transform.
  const dx = EDGE + x * Math.max(free.x, 0) - menu.offsetLeft;
  const dy = EDGE + y * Math.max(free.y, 0) - menu.offsetTop;
  menu.style.transform = `translate(${dx}px, ${dy}px)`;
}

/** The menu's corner now, in px from the stage's inner edge. */
export function menuAt(): Spot | undefined {
  const now = parts();
  if (!now) return;
  const moved = new DOMMatrixReadOnly(getComputedStyle(now.menu).transform);
  return { x: now.menu.offsetLeft + moved.m41 - EDGE, y: now.menu.offsetTop + moved.m42 - EDGE };
}

export function moveMenu(to: Spot): void {
  const now = parts();
  if (!now) return;
  const { shape, free } = now;
  write({
    ...read(),
    [shape]: {
      x: free.x > 0 ? clamp(to.x, free.x) / free.x : 0.5,
      y: free.y > 0 ? clamp(to.y, free.y) / free.y : 1,
    },
  });
  placeMenu();
}

export function resetMenu(): void {
  const now = parts();
  if (!now) return;
  const spots = read();
  delete spots[now.shape];
  write(spots);
  placeMenu();
}
