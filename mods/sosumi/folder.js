// The Control Panels folder, open: a Finder window with what is in it, as
// icons. Click one to select it, double-click to open it. The window moves
// by its title bar (an outline follows, as for the palettes: drag.js), rolls
// up from its collapse box or a double-click on the bar, and closes from its
// close box; left open, it comes back with the layout, as the Finder's
// windows did. It is opened from the Apple menu and from the folder's icon on
// the desktop (desk.js).
//
// Measured from Finder windows in Mac OS 9 screenshots
// (reference/finder-system-folder-2x.png, control-panels-open-2x.png): the
// bar under the title that says how many items there are; the icons' grid,
// 128 px across and 64 down; each name in Geneva 10, centred, its line
// starting right under the 32 px icon; a selected icon, every colour halved,
// its name white on black. The room around the grid is ours: the Finder kept
// each icon where it was put, and had no margin to measure.
//
// It is sized from its grow box, as a Finder window was (drag.js), and has a
// Finder window's two scroll bars: down its right side and along its foot,
// the grow box in the corner between them (measured from the same windows;
// kit.js, controls.js). It opens as big as what it holds, when the bars have
// nothing to do and are drawn plain; made smaller, they scroll what it holds.
// Its size is kept ("sosumi.control-panels.size", with its column and row of
// shadow). Ours: how small it may be made.
//
// An icon can be dragged to another place in the window, as on the desktop
// (drag.js): the icon itself follows, seen through, and stays where it is
// let go ("sosumi.control-panels.at.<name>": its square's place in what the
// window holds). It cannot be taken out of the window: there is nowhere for a
// control panel to go. The Finder's View menu puts them in order again: Clean
// Up stands each moved one on the nearest free place of the grid, and
// Arrange > by Name stands them all in rows by name.
//
// To put a control panel in the folder, add it to CONTROL_PANELS: its name,
// its 32 px icon in icons/ (with a darkened twin, <icon>-on, for when it is
// selected), and what opening it does (as a menu item's act: see perform in
// kit.js). They are shown in this order; the Finder kept them by name.

import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, window as appWindow } from "herdr";
import { h_flex } from "gpui-base";
import { C, geneva, iconAndName, framedGrow, growCorner, windowColors, cell, rest, line, perform, closeOverlay, shared, setShared } from "./kit.js";
import { Palette } from "./palette.js";
import { ScrollBar, SCROLL_BAR, followBars } from "./controls.js";
import { floatHandle, floatGrowHandle, folderIconHandle, noteFloat } from "./drag.js";
import { zoomBack } from "./desk.js";

// Appearance is a control panel of our own, built as Mac OS 9's was
// (appearance.js): it sets the picture on the desktop.
// Herdr's settings are one window in three sections. Two of the sections are
// what Mac OS 9 had a control panel for, and wear its icon: Sound held the
// alert sounds, and Software Update was new in Mac OS 9. Herdr Settings is
// ours, so its icon is drawn for it, on a control panel's frame and slider.
export const CONTROL_PANELS = [
  { name: "Appearance", icon: "cp-appearance", act: { folder: "appearance" } },
  // Date & Time is ours too, after Mac OS 9's (datetime.js): how the menu bar's clock is written.
  { name: "Date & Time", icon: "cp-date-time", act: { folder: "date-time" } },
  { name: "Herdr Settings", icon: "cp-herdr", act: { run: ["app.settings"] } },
  { name: "Software Update", icon: "cp-software-update", act: { run: ["app.settings", { section: "updates" }] } },
  { name: "Sound", icon: "cp-sound", act: { run: ["app.settings", { section: "alerts" }] } },
];

const GRID = { w: 128, h: 64, across: 4, top: 9 }; // top: from a cell's top to its icon (ours)
const FRAME = 13; // the window's left edge, and its right edge with the shadow
// What of the window is not its contents: across, its edges, the line and the scroll bar; down, the title
// bar (22), the bar that counts the items (21), the line and the scroll bar along the foot, the bottom edge (7).
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + 21 + 1 + SCROLL_BAR + 7 };
const LEAST = { w: AROUND.w + GRID.w, h: AROUND.h + GRID.h }; // the smallest it can be made: one icon's room (ours)
const STEP = 16; // px: how far a scroll arrow goes (ours)
// The scroll bars count px. Kept here, not on the window: the window manager opens the window again as a
// new copy whenever it moves or another comes in front (wm.js).
const down = new ScrollBar("cp-down", { proportional: true, step: STEP });
const over = new ScrollBar("cp-over", { across: true, proportional: true, step: STEP });

const key = (name, what) => `sosumi.${name}.${what}`;

// Where an icon's 32 px square is in what the window holds: where it was put, or its place on the grid
// (in the list's order, four across), in the middle of its cell.
const ICON = 32;
const slug = (it) => it.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const at = (it) => `sosumi.control-panels.at.${slug(it)}`;
const gridCell = (c, r) => ({ x: c * GRID.w + (GRID.w - ICON) / 2, y: r * GRID.h + GRID.top });
const placeOf = (it, i) => shared(at(it)) ?? gridCell(i % GRID.across, Math.floor(i / GRID.across));

/** Clean Up, in the Finder's View menu: each icon that has been moved goes to the nearest free place of the grid. */
export function cleanUpPanels() {
  const taken = new Set();
  CONTROL_PANELS.forEach((it, i) => {
    if (!shared(at(it))) taken.add(`${i % GRID.across},${Math.floor(i / GRID.across)}`);
  });
  for (const it of CONTROL_PANELS) {
    const kept = shared(at(it));
    if (!kept) continue;
    let c = Math.max(0, Math.round((kept.x - (GRID.w - ICON) / 2) / GRID.w));
    let r = Math.max(0, Math.round((kept.y - GRID.top) / GRID.h));
    while (taken.has(`${c},${r}`)) {
      c += 1;
      if (c >= GRID.across) {
        c = 0;
        r += 1;
      }
    }
    taken.add(`${c},${r}`);
    setShared(at(it), gridCell(c, r));
  }
}

/** Arrange > by Name: all of them on the grid again, in rows, by name. */
export function arrangePanels() {
  [...CONTROL_PANELS].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })).forEach((it, i) => setShared(at(it), gridCell(i % GRID.across, Math.floor(i / GRID.across))));
}

// The icon chosen, kept here for every copy of the window, and for the Finder's File menu (menubar.js).
let chosen = -1;
/** Is a control panel chosen? */
export const hasChosen = () => chosen >= 0;
/** Opens the chosen one, as a double-click on it does. */
export function openChosen() {
  if (CONTROL_PANELS[chosen]) perform(CONTROL_PANELS[chosen].act);
}

export default class Folder extends Palette {
  constructor() {
    super("control-panels", "Control Panels", 0);
    this.items = CONTROL_PANELS;
    this.picked = 0;
  }

  // The bar under the title bar: how many items. 20 px, and a black line under it.
  strip(P) {
    const n = this.items.length;
    return v_flex()
      .flex_none()
      .child(line(rest(C.white), cell(1, C.g2)))
      .child(
        div()
          .flex()
          .h(18)
          .flex_none()
          .child(cell(1, C.white))
          .child(geneva(div()).flex().flex_1().min_w(0).justify_center().pt(3).bg(C.g2).text_color(P.text).child(`${n} item${n === 1 ? "" : "s"}`))
          .child(cell(1, C.g5)),
      )
      .child(line(cell(1, C.g2), rest(C.g5)))
      .child(div().h(1).flex_none().bg(P.line));
  }

  // room: how much of what the window holds shows, for where an icon may be dragged to.
  item(it, i, room) {
    const on = i === chosen;
    const p = placeOf(it, i);
    const thing = iconAndName(it, on)
      .id(`cp-item-${i}`)
      .on_click((e, cx) => {
        chosen = i;
        this.picked = Date.now();
        if (e.click_count >= 2) perform(it.act);
        cx.notify();
      });
    // Dragged, it goes where it is let go, inside the part of the window that shows (drag.js).
    const held = folderIconHandle(thing, it, () => ({
      store: at(it),
      home: p,
      within: { x0: over.top, y0: down.top, x1: Math.max(over.top, over.top + room.w - ICON), y1: Math.max(down.top, down.top + room.h - ICON - 13) },
    }));
    // Its name is centred under it, in a cell's width.
    return div()
      .absolute()
      .left(p.x - (GRID.w - ICON) / 2)
      .top(p.y)
      .w(GRID.w)
      .flex()
      .justify_center()
      .items_start()
      .child(held);
  }

  render() {
    // Drawn in front or behind with the rest of Herdr, as its main window is.
    // In front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const P = windowColors(active);
    const collapsed = shared(key(this.name, "collapsed")) === true;
    const roll = () => setShared(key(this.name, "collapsed"), !collapsed);
    // What it holds, and the room it has for it: as it was last sized, or as big as what it holds.
    // What it holds reaches as far as its icons do, each with its cell's room round it. It opens as big as
    // the grid they start on.
    const grid = { w: Math.max(1, Math.min(GRID.across, this.items.length)) * GRID.w, h: Math.max(1, Math.ceil(this.items.length / GRID.across)) * GRID.h };
    const places = this.items.map((it, i) => placeOf(it, i));
    const holds = {
      w: Math.max(GRID.w, ...places.map((p) => Math.ceil(p.x + ICON + (GRID.w - ICON) / 2))),
      h: Math.max(GRID.h, ...places.map((p) => Math.ceil(p.y - GRID.top + GRID.h))),
    };
    const kept = shared(key(this.name, "size"));
    const whole = { w: Math.max(LEAST.w, Math.round(kept?.w ?? grid.w + AROUND.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? grid.h + AROUND.h)) };
    const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
    down.set(holds.h, Math.min(room.h, holds.h), room.h);
    over.set(holds.w, Math.min(room.w, holds.w), room.w);
    const top = {
      id: "cp",
      title: this.title,
      active,
      shaded: collapsed,
      // Closed, it shrinks back to its icon on the desktop, as it grew from it (zoomrects.js).
      onClose: () => {
        zoomBack(this.name);
        setShared(key(this.name, "hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (bar) => floatHandle(bar, this.name),
    };
    const content = div()
      .id("cp-content")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.white)
      .on_scroll_wheel((e, cx) => {
        const a = down.wheeled(e, STEP, 1);
        const b = over.wheeled(e, STEP, 1);
        if (a || b) cx.notify();
      })
      // A click on the bare window lets go of the chosen icon (an icon's own click comes here too: skip that one).
      .on_click((_e, cx) => {
        if (Date.now() - this.picked < 100) return;
        chosen = -1;
        cx.notify();
      })
      .child(
        div()
          .absolute()
          .left(-over.top)
          .top(-down.top)
          .w(holds.w)
          .h(holds.h)
          .children(this.items.map((it, i) => this.item(it, i, room))),
      );
    // Along the foot: the bar that scrolls sideways, a black line, and the grow box, which sizes the window.
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(over.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("cp-grow"), this.name, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("cp-body")
        .child(this.strip(P))
        .child(h_flex().flex_none().child(content).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(down.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      down,
      over,
    );
    return (
      framedGrow(top, body)
        .id("cp-window")
        .w(whole.w)
        .on_size_change((s) => noteFloat(this.name, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
