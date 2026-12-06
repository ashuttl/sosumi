// The window around the shown space. Herdr draws a pane's frame itself,
// with one even border, so the Platinum frame is built in the layout
// instead: strips of this mod on each side of the space's tab control and
// terminals. props { part }:
//   title   the top 22 px: outline, title bar and its boxes
//   left    the left edge, 6 px
//   right   the right edge and the shadow, 7 px
//   bottom  the bottom edge and the shadow, 7 px
//   rest    nothing: bare desktop (around the window, and under it when
//           it is rolled up)
//
// The window is the space, so the title bar carries the space's name: its
// close box closes the space (Herdr asks first), and its collapse box is a
// working windowshade: it rolls the window up to its title bar and down
// again, by hiding and showing the layout's "win-body" node. Dragging the
// bar, or the frame's narrow edges, moves the window about the screen; only
// the grow box sizes it (drag.js). The zoom box does what
// Mac OS's did: it takes the window to its standard size, filling the screen
// but for the palettes' strip, and a second click takes it back to the size
// and place it had. (Herdr's own window is moved by the menu bar.) When Herdr is not the
// front application the window is drawn as Mac OS drew one behind: gray,
// without stripes or boxes.

import { div } from "gpui-kit";
import { props, spaces, layout, run, window as appWindow } from "herdr";
import { frameTop, frameBottom, leftCells, rightCells, windowColors, popMenu, shared, setShared, split, GROW_BOX, spare, askCloseSpace } from "./kit.js";
import { topWindow, mainGoes } from "./wm.js";
import { handle, noteWidth, noteBody, noteRolledUp, currentPads, setPads, STANDARD } from "./drag.js";

const BODY = "win-body";
const REST = "win-rest";

function find(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return null;
}

// What the last render saw. A key command or a menu choice runs outside a
// render, where layout() can still be the tree from before the last change,
// so the toggle goes by this instead.
let rolledUp = false;

/** Is the window rolled up? The layout is the truth: its body node is hidden. Call from render. */
export function shaded() {
  rolledUp = Boolean(find(layout(), BODY)?.hidden);
  return rolledUp;
}

export function toggleShade() {
  const up = !rolledUp;
  // By way of the window manager, which first cuts the windows behind this one for the size it will be (wm.js).
  mainGoes({ up }, () => {
    run("layout.hide", { id: up ? BODY : REST });
    run("layout.show", { id: up ? REST : BODY });
  });
}

// Zoom: to the standard place and size, or back from it to the one the person had set.
export function toggleZoom() {
  const now = currentPads(); // null if the pointer has not been on the title bar yet
  const standard = now && Object.keys(STANDARD).every((k) => Math.abs(now[k] - STANDARD[k]) < 1);
  if (!standard) {
    if (now) setShared("sosumi.window.user", now);
    setPads(STANDARD);
    return;
  }
  const user = shared("sosumi.window.user");
  if (user) setPads(user);
}

export default class Frame {
  init() {}

  title(active, up) {
    const space = spaces().find((s) => s.active);
    const bar = frameTop({
      id: "win",
      title: !space ? "Herdr" : space.machine ? `${space.name} — ${space.machine}` : space.name,
      active,
      shaded: up,
      inset: split(),
      // Closing a space ends its terminals: it asks first (kit.js).
      onClose: space ? () => askCloseSpace(space.id) : null,
      onZoom: () => toggleZoom(),
      onCollapse: () => toggleShade(),
      // Double-clicking the title bar rolls the window up or down, as Mac OS's "double-click title bar to collapse" did.
      onDouble: () => toggleShade(),
      onRight: space
        ? (e) =>
            popMenu(
              [
                { label: "New Tab", act: { run: ["tab.new", { space: space.id }] }, shortcut: null },
                { sep: true },
                { label: "Rename Space…", act: { rename: ["space", space.id] }, shortcut: null },
                { label: "Close Space…", act: { closeSpace: space.id }, shortcut: null },
              ],
              e,
            )
        : null,
    })
      .size_full()
      .on_size_change((s) => noteWidth(s.width));
    return handle(bar, "move");
  }

  render() {
    const part = props()?.part;
    // In front while Herdr is, and while no other window here is in front of it (wm.js).
    const active = appWindow()?.active !== false && topWindow() === "main";
    const up = shaded();
    noteRolledUp(up);
    const P = windowColors(active);
    if (part === "title") return this.title(active, up);
    // The frame's edges move the window, as a Platinum window's did.
    // The left edge is as tall as the window's body: that is how we know the window's height.
    //
    // While the tab is split an edge leaves its inner line out, all the way down: each pane has a black line
    // of its own, one px further in, and the tab control and the strip under the panes carry it on (kit.js).
    // The right edge's last rows are the grow box's last column (kit.js).
    const inset = split();
    const stretch = (cells, tall) => {
      const el = div().flex().w_full().children(cells);
      return tall ? el.h(tall).flex_none() : el.flex_1().min_h(0);
    };
    if (part === "left")
      return handle(
        div()
          .id("win-left-edge")
          .size_full()
          .flex()
          .flex_col()
          .children([stretch(leftCells(P, inset))])
          .on_size_change((s) => noteBody(s.height)),
        "left",
      );
    if (part === "right") {
      // The grow box starts under the strip's top line; while the tab is split that line is the pane's, a px higher.
      const above = inset ? [stretch(rightCells(P, true))] : [stretch(rightCells(P)), stretch(rightCells(P, false, "top"), 1)];
      return handle(
        div()
          .id("win-right-edge")
          .size_full()
          .flex()
          .flex_col()
          // As tall as the strip's face beside it (status.js) less the box's top row: to the display's pixel (kit.js, "whole pixels").
          .children([...above, stretch(rightCells(P, false, "side"), spare(GROW_BOX, 2))]),
        "right",
      );
    }
    if (part === "bottom" && !up) return handle(frameBottom(P, true, inset).id("win-bottom-edge").size_full(), "bottom");
    return div();
  }
}
