// Where a palette being dragged comes to rest when it is let go near
// something: against it, as palettes snapped in the programs that had them
// (Photoshop's, on Mac OS 9, to each other and to the edges of the screen).
//
// A palette snaps to the main window, to the other palettes and to the
// screen. Within SNAP px of meeting, an edge jumps the rest of the way:
//
// - side by side: its left edge to another's right, or its right to
//   another's left, and likewise above and below. Only for one it is level
//   with (no further off the other way than SNAP).
// - lined up: once it is beside another, its top to that one's top or its
//   bottom to that one's bottom; once above or below, its left to left or
//   right to right. So one palette under another stands square with it, and
//   one beside the window starts level with the window's top.
// - the screen: its edges to the screen's, the top one being the menu bar's
//   foot.
//
// It never lines up with the edges of something it is over: a palette
// floating on the window is left where it is put.
//
// Rectangles are whole windows as measured, shadow and all, which is what
// Mac OS called a window's structure: two snapped together touch and neither
// lies over the other's shadow. Across and down are worked out apart, each
// taking the nearest of its choices.
//
// No imports, so that it can be tried without Herdr.

export const SNAP = 8;

/**
 * r: the dragged rectangle { x, y, w, h } where the pointer has it.
 * others: rectangles to snap to. screen: { left, top, right, bottom }, or null.
 * Returns { x, y }: where it goes.
 */
export function snap(r, others, screen = null, by = SNAP) {
  const x0 = r.x;
  const x1 = r.x + r.w;
  const y0 = r.y;
  const y1 = r.y + r.h;
  let dx = null;
  let dy = null;
  const tryX = (d) => {
    if (Math.abs(d) <= by && (dx === null || Math.abs(d) < Math.abs(dx))) dx = d;
  };
  const tryY = (d) => {
    if (Math.abs(d) <= by && (dy === null || Math.abs(d) < Math.abs(dy))) dy = d;
  };
  for (const t of others) {
    const tx0 = t.x;
    const tx1 = t.x + t.w;
    const ty0 = t.y;
    const ty1 = t.y + t.h;
    // How far apart they are each way (nothing, if they overlap or touch), and how much they overlap.
    const gapX = Math.max(tx0 - x1, x0 - tx1, 0);
    const gapY = Math.max(ty0 - y1, y0 - ty1, 0);
    const overX = Math.min(x1, tx1) - Math.max(x0, tx0);
    const overY = Math.min(y1, ty1) - Math.max(y0, ty0);
    // Side by side, and above and below.
    if (gapY <= by) {
      tryX(tx1 - x0);
      tryX(tx0 - x1);
    }
    if (gapX <= by) {
      tryY(ty1 - y0);
      tryY(ty0 - y1);
    }
    // Lined up: only with one it is beside, or above or below, not one it is over.
    if (gapY <= by && overY <= by) {
      tryX(tx0 - x0);
      tryX(tx1 - x1);
    }
    if (gapX <= by && overX <= by) {
      tryY(ty0 - y0);
      tryY(ty1 - y1);
    }
  }
  if (screen) {
    tryX(screen.left - x0);
    tryX(screen.right - x1);
    tryY(screen.top - y0);
    tryY(screen.bottom - y1);
  }
  return { x: r.x + (dx ?? 0), y: r.y + (dy ?? 0) };
}
