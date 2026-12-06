// The desktop, and the icons that stand on it. Click one to select it,
// double-click to open it, drag it to stand it somewhere else.
//
// Only things that are a folder, a disk or a program in their own right
// belong here, each opening as that thing did: the Control Panels folder
// opens to show what is in it (folder.js); a disk opens to show the files on
// it (files.js). There is a disk for each machine: this computer's hard disk
// (Mac OS 9's icon: reference/icons/), and for each other machine Herdr can
// reach the volume of a file server, as a mounted server stood on the
// desktop (the System file's icon -3972: reference/system-icl8-icons-2x.png).
// A machine that cannot be reached has no disk, as a server not mounted had
// none. Under those stand the folders being worked in: one for the folder each
// tab of each space is in (where its first terminal is now), on whichever
// machine, each once, by name. Such a folder opens in a Finder window of its
// own, and comes and goes as the terminals move about; this computer's home
// folder is left out, being where a terminal merely starts. The folder's icon
// is Mac OS 9's plain one (reference/finder-system-folder-2x.png: Launcher
// Items) on this computer, and on another machine the one with a network
// cable down its side, which Mac OS 9 gave a folder that was shared (the
// System file's icon -3978: reference/system-icl8-icons-2x.png). Add to items() to stand another icon under them.
//
// A double-click opens with Mac OS's zoom rectangles (zoomrects.js): the
// outline grows from the icon to where the window will be, and then the
// window is there. An icon whose window is open already just brings it
// forward, as the Finder did. zoomBack() is the same the other way, for the
// window's close box. Each disk has a window of its own (finderwin.js), so
// two disks opened are two windows.
//
// The desktop is not one thing. It is the bare blocks of the layout around
// the window: props { side } "left", "top", "right" and "bottom", and
// "under", the block that shows below the title bar while the window is
// rolled up. Each is a copy of this role, and each draws every icon, at its
// place on the screen less the block's own, cut off at the block's edges. So
// an icon across two blocks is whole, and one the window is over is behind
// it, as on a real desktop, and comes into view when the window is moved,
// sized or rolled up.
//
// For that, each block has to know where on the screen it is, which a mod
// is not told. Each measures its own size, and says in Herdr's shared values
// what the others need ("sosumi.desk.left": the left block's width, and so
// on; "sosumi.desk.view": the screen), which also redraws them all when
// one changes.
//
// An icon's place is how far its 32 px square is from the right and the
// top of the screen ("sosumi.desk.at.<key>": { r, t }, written by a drag:
// drag.js), so it stays by its corner when Herdr's window changes size. (One
// dragged before the icons started at the top was kept from the bottom,
// { r, b }, and is still read.) Until it is moved it stands where Mac OS 9
// stood its icons (reference/finder-system-folder-2x.png): in a column 32 px
// in from the right, 64 px from one to the next, the first 8 px under the
// menu bar. They fill from the top down, as Mac OS 9's did: the startup disk
// first, then the other disks, then the rest. A name is Geneva 10 on a
// ground of the desktop lightened, 2 px wider than the name each side,
// starting right under the icon.
//
// The desktop is the Finder's: a press on it, or on an icon, brings the Finder
// to the front, as it did (wm.js). A right-click brings up the Finder's
// contextual menu, of which these do something here
// (reference/desktop-context-menu-2x.png, icon-context-menu-get-info-2x.png):
// on the bare desktop Help, Clean Up, Arrange and Change Desktop Background…;
// on an icon, which it selects, Help and Open. Clean Up stands each icon that
// has been moved on the nearest free place of the grid: 64 px down, as
// measured, and 128 across, which is what the Finder's windows of icons
// measure (folder.js) and is taken to be the desktop's too, NOT measured
// there. Arrange stands them all in the first column again from the top: by
// Name, or by Kind (the disks, then the folders: how they start).
//
// A pattern on the desktop is drawn here too (kit.js, TILES): each block
// draws the tiles that fall in it, counted from the screen's top left corner
// as Mac OS 9 counted them, so the pattern runs unbroken from block to block
// and stays where it is when the window is moved.

import { div } from "gpui-kit";
import { props, machines, spaces, panes, home, run, layout } from "herdr";
import { C, perform, iconAndName, zoom, shared, setShared, desktopTile, tile, popMenu, geneva10Width, viewsWidth, effect } from "./kit.js";
import { iconHandle, ICON_COLUMN, NAME_GROUND, marquee, marqueeHandle } from "./drag.js";
import { DESK_MASKS } from "./deskmasks.js";
import { WINDOWS, deskSaid, deskSay } from "./wm.js";
import { isFinderWindow, finderName, finderWindow, finderSpot } from "./finderwin.js";
import { zoomRects } from "./zoomrects.js";
import { stripPieces, stripSettles } from "./strip.js";
import { trashed } from "./trash.js";

// What stands on the desktop, from the top down. window: the window it opens (wm.js), and how big that
// is taken to be until it has been measured.
const CONTROL_PANELS = { key: "control-panels", name: "Control Panels", icon: "desk-control-panels", alias: true, act: { folder: "control-panels" }, window: "control-panels", size: { w: 540, h: 128 } };
const FILES = { w: 534, h: 352 }; // as files.js first opens it (FILES_SIZE: not read from there, which reads this file)
const TRASH_SIZE = { w: 604, h: 219 }; // as trashwin.js first opens the Trash's window (the same: it reads this file)
const diskKey = (machine) => `disk-${machine || "here"}`;
const MOST = 12; // folders, at most (ours)

// The folders being worked in, [{ on, path }], as the desktop last drew them: what Herdr says of its spaces
// and terminals is current only in the drawing, and items() is asked for outside it too.
let working = [];
function readWorking() {
  const first = new Map(); // tab -> where its first terminal is
  for (const p of panes()) if (p.cwd && !first.has(p.tab)) first.set(p.tab, p.cwd);
  const mine = (home() ?? "").replace(/\/+$/, "");
  const found = new Map();
  for (const s of spaces()) {
    const on = s.machine ?? "";
    for (const t of s.tabs ?? []) {
      const path = (first.get(t.id) ?? "").replace(/\/+$/, "");
      if (!path || (!on && path === mine)) continue;
      found.set(`${on}\u0000${path}`, { on, path });
    }
  }
  const name = (f) => f.path.split("/").pop();
  working = [...found.values()].sort((a, b) => name(a).localeCompare(name(b), undefined, { sensitivity: "base" }) || a.path.localeCompare(b.path) || a.on.localeCompare(b.on)).slice(0, MOST);
}

// This computer's home folder, as an alias: Macintosh HD shows the disk from the top, and the home folder
// is two folders down it (Users, then its owner), so it stands here as someone would have stood it, by an
// alias, with the arrow on its icon and its name slanted (kit.js: iconAndName). Andrew's idea, 24 Nov.
function homeAlias() {
  const path = (home() ?? "").replace(/\/+$/, "");
  if (!path) return [];
  const name = path.split("/").pop();
  return [{ key: "alias-home", name, icon: "desk-folder", alias: true, act: { finder: { on: "", path, title: name } }, window: finderName("", path), size: FILES }];
}

// The Trash, at the desktop's bottom right, where Mac OS 9 stood it (reference/infinite-mac/menu-file.png: on a
// 640 by 480 screen its square is 32 px in from the right and 36 up from the bottom). It holds the tabs that
// were closed with something running in them (trash.js), bulges while it holds any (the System file's icons
// -3993 and -3984: reference/system-icl8-icons-2x.png), and opens as a window that lists them (trashwin.js).
// home: where it stands until it is moved, which is not in the column (places).
const TRASH_MENU = (full) => [
  { label: "Help", shortcut: null, act: { run: ["app.help"] } },
  { sep: true },
  { label: "Open", shortcut: null, act: { run: ["sosumi.finder-open"] } },
  { label: "Empty Trash\u2026", disabled: !full, shortcut: null, act: { run: ["sosumi.trash-empty"] } },
];
function trashIcon() {
  const full = trashed().length > 0;
  return { key: "trash", name: "Trash", icon: full ? "desk-trash-full" : "desk-trash", act: { folder: "trash" }, window: "trash", size: TRASH_SIZE, home: (view) => ({ r: HOME.r, t: view.h - 36 - ICON }), menu: TRASH_MENU(full) };
}

export function items() {
  const others = machines()
    .filter((m) => m.name && m.layout !== "unavailable")
    .map((m) => m.name)
    .sort();
  return [
    { key: diskKey(""), name: "Macintosh HD", icon: "desk-hd", act: { finder: { on: "", path: null, title: "Macintosh HD" } }, window: finderName(""), size: FILES, disk: "" },
    ...others.map((name) => ({ key: diskKey(name), name, icon: "desk-server", act: { finder: { on: name, path: null, title: name } }, window: finderName(name), size: FILES, disk: name })),
    CONTROL_PANELS,
    ...homeAlias(),
    ...working.map(({ on, path }) => {
      const window = finderName(on, path);
      const name = path.split("/").pop() || "/";
      // A folder on another machine has the cable of a shared folder, to tell it from one on this computer.
      return { key: `folder-${window.slice(6)}`, name, icon: on ? "desk-folder-shared" : "desk-folder", act: { finder: { on, path, title: name } }, window, size: FILES };
    }),
    trashIcon(),
  ];
}

// What each block says of itself, and what moves the main window says for it, is kept by the window
// manager's module (deskSaid, deskSay: wm.js).
const say = deskSay;
const said = deskSaid;

const ICON = 32;
const NAME = 13; // a name's line
const PITCH = 64;
const HOME = { r: 32, under: 8 }; // the first icon's place until it is moved: in from the right, and under the menu bar
const BAR = 24; // the menu bar's height, until it has been measured
const GRID = { w: 128, h: PITCH }; // the places Clean Up stands icons on, counted from the first icon's

const key = (what) => `sosumi.desk.${what}`;
const near = (a, b) => Math.abs(a - b) < 0.01;

/** How far down the screen an icon's square starts: as kept, from the top, or (an older place) from the bottom. */
const topOf = (at, view) => (typeof at.t === "number" ? at.t : view.h - at.b - ICON);

/**
 * Where each icon stands: { key: { r, t } }, its square's distance from the right and the top of the
 * screen. One that has been dragged is where it was put. The others take the places of Mac OS 9's column
 * from the top down, in the list's order, passing over any place an icon already stands at or near.
 */
function places(list, view) {
  const out = {};
  const taken = [];
  for (const it of list) {
    const kept = shared(key(`at.${it.key}`));
    if (!kept && !it.home) continue;
    const at = kept ? { r: kept.r, t: topOf(kept, view) } : it.home(view); // (the Trash starts at its own corner)
    out[it.key] = at;
    taken.push(at);
  }
  const first = (shared(key("bar")) ?? BAR) + HOME.under;
  let slot = 0;
  for (const it of list) {
    if (out[it.key]) continue;
    for (; ; slot++) {
      const at = { r: HOME.r, t: first + slot * PITCH };
      if (taken.some((t) => Math.abs(t.r - at.r) < ICON_COLUMN && Math.abs(t.t - at.t) < PITCH - 8)) continue;
      out[it.key] = at;
      taken.push(at);
      slot++;
      break;
    }
  }
  return out;
}

/** Where an icon's 32 px square is on the screen, in the units Herdr's zoom multiplies; `at`: its place (places). */
function squareOf(at, view) {
  // Kept on the screen, and under the menu bar, if Herdr's window has shrunk.
  return { x: Math.max(0, view.w - at.r - ICON), y: Math.max(shared(key("bar")) ?? BAR, Math.min(at.t, view.h - ICON)), w: ICON, h: ICON };
}

/**
 * The icon at `p` (real pixels) on the desktop, as items() gives it, or nothing: its square, a little room
 * round it, and its name. For a file dragged out of a Finder window (files.js), which can be let go on a
 * disk or a folder that stands here. Whether a window lies over the icon is the caller's to know (wm.js).
 */
export function deskIconAt(p) {
  const view = said.view ?? shared(key("view"));
  if (!view) return null;
  const z = zoom();
  const q = { x: p.x / z, y: p.y / z };
  const list = items();
  const at = places(list, view);
  for (const it of list) {
    const s = squareOf(at[it.key], view);
    if (q.x >= s.x - 8 && q.x < s.x + ICON + 8 && q.y >= s.y - 2 && q.y < s.y + ICON + NAME) return it;
  }
  return null;
}

/** The icon a dragged file is over is drawn as a chosen one is ("sosumi.desk.aimed": its key). */
export const AIMED = "sosumi.desk.aimed";

/** Is the window `name` open? */
const isOpen = (name) => (isFinderWindow(name) ? Boolean(finderWindow(name)) : shared(`sosumi.${name}.hidden`) === false);

/** Where a window is, or will open, and how big (`size`: until it has been measured), in the same units. */
export function windowRect(name, size) {
  const z = zoom();
  // (One of the Finder's list windows opens where it was left, or at the next place down from the last.)
  const at = isFinderWindow(name) ? finderSpot(name) : shared(`sosumi.${name}.at`);
  const measured = shared(`sosumi.wm.size.${name}`);
  // Where the menu bar opens a window the first time: near the top left, each a step down and right of the last.
  const step = Math.max(0, WINDOWS.indexOf(name)) * 32;
  return { x: at ? at.x / z : 48 + step, y: at ? at.y / z : 64 + step, w: measured ? measured.w / z : size.w, h: measured ? measured.h / z : size.h };
}

/**
 * The zoom rectangles of a window closing: from where the window `name` was back to the icon it was
 * opened from. Nothing if that icon is not on the desktop; says whether it was.
 */
export function zoomBack(name) {
  const view = shared(key("view"));
  if (!view) return false;
  const list = items();
  const i = list.findIndex((it) => it.window === name);
  if (i < 0) return false;
  zoomRects(windowRect(name, list[i].size), squareOf(places(list, view)[list[i].key], view), null, true);
  return true;
}

/** Opens the icon `k` as a double-click on it does: its window comes forward if it is open, and otherwise opens with the outlines. */
export function openIcon(k) {
  const view = shared(key("view"));
  const list = items();
  const it = list.find((i) => i.key === k);
  if (!it) return;
  if (!view || isOpen(it.window)) return perform(it.act);
  zoomRects(squareOf(places(list, view)[it.key], view), windowRect(it.window, it.size), it.act);
}

// Where the grid's place (column, row) is, as an icon's place is kept: columns count leftward from the first icon's.
const first = () => (shared(key("bar")) ?? BAR) + HOME.under;
const placeAt = (c, r) => ({ r: HOME.r + c * GRID.w, t: first() + r * GRID.h });
// How many rows of the grid fit on the screen.
const rowsOf = (view) => Math.max(1, Math.floor((view.h - first() - ICON - NAME) / GRID.h) + 1);

/** Clean Up: each icon that has been moved goes to the nearest place of the grid, or the next free one after it. */
export function cleanUp() {
  const view = shared(key("view"));
  if (!view) return;
  const rows = rowsOf(view);
  const taken = new Set();
  for (const it of items()) {
    const kept = shared(key(`at.${it.key}`));
    if (!kept) continue;
    let c = Math.max(0, Math.round((kept.r - HOME.r) / GRID.w));
    let r = Math.min(rows - 1, Math.max(0, Math.round((topOf(kept, view) - first()) / GRID.h)));
    while (taken.has(`${c},${r}`)) {
      r += 1;
      if (r >= rows) {
        r = 0;
        c += 1;
      }
    }
    taken.add(`${c},${r}`);
    setShared(key(`at.${it.key}`), placeAt(c, r));
  }
}

/** Arrange: every icon in the first column again, from the top. by: "name", or "kind" (how they start: disks, then folders). */
export function arrange(by) {
  const view = shared(key("view"));
  const list = items();
  if (by !== "name" || !view) {
    for (const it of list) setShared(key(`at.${it.key}`), null);
    return;
  }
  const rows = rowsOf(view);
  for (const it of list) if (it.home) setShared(key(`at.${it.key}`), null); // the Trash goes back to its corner
  [...list].filter((it) => !it.home).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })).forEach((it, i) => setShared(key(`at.${it.key}`), placeAt(Math.floor(i / rows), i % rows)));
}

/** Arrange's orders: of Mac OS 9's six (reference/desktop-context-menu-arrange-2x.png), the two that mean something for what stands here. */
export const ARRANGE = [
  { label: "by Name", shortcut: null, act: { run: ["sosumi.desk-arrange-name"] } },
  { label: "by Kind", shortcut: null, act: { run: ["sosumi.desk-arrange-kind"] } },
];
// The Finder's contextual menus: the desktop's own, and an icon's.
const DESK_MENU = [
  { label: "Help", shortcut: null, act: { run: ["app.help"] } },
  { sep: true },
  { label: "Clean Up", shortcut: null, act: { run: ["sosumi.desk-clean-up"] } },
  { label: "Arrange", sub: ARRANGE },
  { sep: true },
  // The Appearance control panel, at its Desktop tab (appearance.js).
  { label: "Change Desktop Background\u2026", shortcut: null, act: { shared: ["sosumi.appearance.pane", "Desktop"], folder: "appearance" } },
];
const ICON_MENU = [
  { label: "Help", shortcut: null, act: { run: ["app.help"] } },
  { sep: true },
  { label: "Open", shortcut: null, act: { run: ["sosumi.finder-open"] } },
];

// ---- Selecting. Several icons can be selected: by Shift and a click, or by the selection rectangle, which
// a press on the bare desktop, dragged, pulls out. All of it as Mac OS 9.0's Finder did it, measured in
// Infinite Mac (reference/infinite-mac/marquee-*.png):
// - The rectangle runs from where the button went down to the pointer, and is a line one px thick of which
//   every other px (those whose x and y add up to an odd number, counted on the screen, so the dots stand
//   still as the rectangle grows) is what was under it inverted, and the rest untouched: on the lavender
//   desktop 9999cc, dots of 666633. A mod cannot invert, so the dots are the inverse of the desktop's
//   colour (of a pattern's field; black over a picture). It is behind the windows, being drawn here.
// - An icon is selected as soon as the rectangle touches its picture (not the square the picture is in:
//   deskmasks.js has the pictures) or its name, and let go again as soon as it no longer does.
// - A click on one of several selected icons leaves them all selected.
// From memory, not measured: Shift and a click adds or takes away one; a rectangle begun with Shift down
// turns over what it touches and leaves the rest; a press on an icon not selected selects it alone.
// What is selected is in "sosumi.desk.selected" (the icons' keys) and the first of them in
// "sosumi.desk.chosen", which the Finder's Open reads (menubar.js). `sel` is the same, for what happens
// outside the drawing.
let sel = [];
let before = null; // what was selected when the rectangle was begun with Shift down ([] without)
function select(keys) {
  if (keys.length && keys.join("\n") !== sel.join("\n")) effect("fsel");
  sel = keys;
  setShared(key("selected"), keys);
  setShared(key("chosen"), keys[0] ?? null);
}

/** Does the rectangle `m` touch the icon `it`, whose square is `s`: its picture, row by row, or its name? */
function touches(m, it, s) {
  const w = viewsWidth(it.name) + 4;
  const x = s.x + (ICON - w) / 2;
  if (m.x < x + w && m.x + m.w > x && m.y < s.y + ICON + NAME && m.y + m.h > s.y + ICON) return true;
  const rows = DESK_MASKS[it.icon];
  for (let y = Math.max(0, Math.floor(m.y - s.y)); y < Math.min(ICON, m.y + m.h - s.y); y++) {
    const row = rows ? rows[y] : [0, ICON - 1];
    if (row && s.x + row[0] < m.x + m.w && s.x + row[1] + 1 > m.x) return true;
  }
  return false;
}

// The rectangle as it is dragged (drag.js: the overlay that follows the pointer says where it is).
marquee.goes = (m, shift) => {
  if (!m) {
    before = null;
    return setShared(key("band"), null);
  }
  const view = said.view ?? shared(key("view"));
  if (!view) return;
  before ??= shift ? [...sel] : [];
  const list = items();
  const at = places(list, view);
  const touched = list.filter((it) => touches(m, it, squareOf(at[it.key], view))).map((it) => it.key);
  const next = [...before.filter((k) => !touched.includes(k)), ...touched.filter((k) => !before.includes(k))];
  setShared(key("band"), m);
  if (next.join("\n") !== sel.join("\n")) select(next);
};

/** A press on the icon `it`: one not selected is selected alone. Gives the other selected icons, which a drag takes with it (iconHandle). */
function pressed(it, e) {
  if (!sel.includes(it.key)) {
    if (!e.modifiers?.shift) select([it.key]);
    return [];
  }
  const view = said.view ?? shared(key("view"));
  if (!view) return [];
  const list = items();
  const at = places(list, view);
  const mine = squareOf(at[it.key], view);
  return list
    .filter((o) => o.key !== it.key && sel.includes(o.key))
    .map((o) => {
      const s = squareOf(at[o.key], view);
      return { key: o.key, name: o.name, icon: o.icon, alias: o.alias === true, dx: s.x - mine.x, dy: s.y - mine.y };
    });
}

/** A click on the icon `it`: with Shift it joins or leaves what is selected; otherwise the press has done it all. */
function clicked(it, e) {
  if (e.modifiers?.shift) select(sel.includes(it.key) ? sel.filter((k) => k !== it.key) : [...sel, it.key]);
  else if (!sel.includes(it.key)) select([it.key]);
}

/** The dots of the selection rectangle `m` that fall in the block at `r`, each at its place on the screen. */
function band(m, r) {
  const bg = layout()?.background;
  const hex = typeof bg === "string" && /^#[0-9a-f]{6}$/i.test(bg) ? (0xffffff ^ parseInt(bg.slice(1), 16)).toString(16).padStart(6, "0") : "000000";
  const out = [];
  const dot = (x, y) => (x + y) % 2 && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h && out.push(div().absolute().left(x).top(y).w(1).h(1).bg(`#${hex}`));
  for (let x = Math.max(m.x, Math.floor(r.x)); x < Math.min(m.x + m.w, r.x + r.w); x++) [m.y, m.y + m.h - 1].forEach((y, i) => (i === 0 || m.h > 1) && dot(x, y));
  for (let y = Math.max(m.y + 1, Math.floor(r.y)); y < Math.min(m.y + m.h - 1, r.y + r.h); y++) [m.x, m.x + m.w - 1].forEach((x, i) => (i === 0 || m.w > 1) && dot(x, y));
  return out;
}

const TITLE = 22; // the main window rolled up: its title bar

export default class Desk {
  init(_p, cx) {
    this.side = props()?.side ?? "right";
    this.size = null; // this block's own size, in layout units
    this.picked = 0;
    // The Control Strip lies on the desktop (strip.js): a module of it is dark only while its menu is up.
    cx?.timer.every(150, () => stripSettles());
  }

  // What this block's size tells the others. Sizes come in real pixels; everything here is in the units Herdr's zoom multiplies.
  measure(s) {
    const z = zoom();
    this.size = { w: s.width / z, h: s.height / z };
    const v = window.viewport_size();
    const view = { w: v.width / z, h: v.height / z };
    if (!said.view || !near(said.view.w, view.w) || !near(said.view.h, view.h)) {
      said.view = view;
      setShared(key("view"), view);
    }
    if (this.side === "left") say("left", this.size.w);
    if (this.side === "bottom") say("bottom", this.size.h);
    // With the left and the bottom, these two say where the main window is (wm.js).
    if (this.side === "top") say("top", this.size.h);
    if (this.side === "right") say("right", this.size.w);
    // The left and right blocks run from under the menu bar to the bottom of the screen.
    if (this.side === "left" || this.side === "right") say("bar", view.h - this.size.h);
  }

  /**
   * Where this block is on the screen, { x, y, w, h }, or null until enough is known. Not from its own
   * size where that can be helped, which is known a frame after it changes: from the strips of desktop as
   * last said, which what moves the window says as it moves it. Drawn from its own size, the icons stood
   * in the wrong place for a frame each time the window was moved or sized, and were seen to flicker.
   */
  rect(view) {
    const { left: L, right: R, top: T, bottom: B } = said;
    const bar = said.bar ?? BAR;
    const me = this.size;
    const num = (...v) => v.every((n) => typeof n === "number");
    if (this.side === "left") return num(L) ? { x: 0, y: bar, w: L, h: view.h - bar } : null;
    if (this.side === "right") return num(R) ? { x: view.w - R, y: bar, w: R, h: view.h - bar } : null;
    if (!num(L, R)) return null;
    const across = { x: L, w: view.w - L - R };
    if (this.side === "top") return num(T) ? { ...across, y: bar, h: T } : null;
    if (this.side === "bottom") return num(B) ? { ...across, y: view.h - B, h: B } : null;
    // Under the rolled-up window: from its title bar down to the bottom block.
    if (!num(T, B)) return null;
    const y = me ? view.h - B - me.h : bar + T + TITLE;
    return { ...across, y, h: view.h - B - y };
  }

  /**
   * The whole screen, as a sheet this block looks through: everything is put on it at its place on the
   * screen. It is held by the corner of the block whose place on the screen does not depend on the
   * block's own size (a block down the right of the screen by its right edge, the bottom one by its foot).
   */
  sheet(view, r) {
    const bar = said.bar ?? BAR;
    const sheet = div().absolute().w(view.w).h(view.h);
    if (this.side === "left") return sheet.left(0).top(-bar);
    if (this.side === "right") return sheet.right(0).top(-bar);
    if (this.side === "top") return sheet.left(-r.x).top(-bar);
    if (this.side === "bottom") return sheet.left(-r.x).bottom(0);
    return sheet.left(-r.x).bottom(-(said.bottom ?? 0));
  }

  /** The tiles of a pattern that fall in this block (and a tile's width round it), each at its place on the screen. */
  tiles(t, r) {
    const out = [];
    for (let y = Math.floor(r.y / t.size) * t.size; y < r.y + r.h; y += t.size) for (let x = Math.floor(r.x / t.size) * t.size; x < r.x + r.w; x += t.size) out.push(tile(t, x, y));
    return out;
  }

  item(it, at, view, r, on) {
    // Its square's top left on the screen.
    const { x, y } = squareOf(at, view);
    // The column it stands in; nothing to draw if that is wholly outside the block.
    const left = x - (ICON_COLUMN - ICON) / 2;
    if (left >= r.x + r.w || left + ICON_COLUMN <= r.x || y >= r.y + r.h || y + ICON + NAME <= r.y) return null;
    const thing = iconHandle(
      // A folder whose window is open is hatched (reference/infinite-mac/open-folders-icons.png). Not a disk,
      // a shared folder or an alias: their hatched pictures are not captured.
      iconAndName(it.icon === "desk-folder" && !it.alias && isFinderWindow(it.window) && finderWindow(it.window) ? { ...it, icon: "desk-folder-open" } : it, on, NAME_GROUND)
        .id(`desk-${this.side}-${it.key}`)
        .on_click((e) => {
          this.picked = Date.now();
          clicked(it, e);
          // Open already: it comes forward (a disk's window shows this disk). Otherwise the outlines first.
          if (e.click_count >= 2) openIcon(it.key);
        })
        // Its contextual menu: the icon is chosen, as the Finder chose it, and Open is for it.
        .on_mouse_down("right", (e, cx) => {
          cx.stop_propagation();
          this.picked = Date.now();
          if (!sel.includes(it.key)) select([it.key]);
          run("sosumi.finder");
          popMenu(it.menu ?? ICON_MENU, e);
        }),
      it,
      (e) => pressed(it, e),
    );
    return div().absolute().left(left).top(y).w(ICON_COLUMN).flex().justify_center().child(thing);
  }

  render() {
    // Read so that every block is drawn again when one of these is said.
    // (And taken as said, where nothing has been said yet since the mod was started: they are kept between runs.)
    for (const what of ["view", "left", "right", "top", "bottom", "bar"]) {
      const kept = shared(key(what));
      if (typeof kept === "number" && typeof said[what] !== "number") said[what] = kept;
    }
    const z = zoom();
    const v = window.viewport_size();
    const view = { w: v.width / z, h: v.height / z };
    const r = this.rect(view);
    const chosen = shared(key("chosen"));
    sel = shared(key("selected")) ?? (chosen ? [chosen] : []); // every icon that is selected
    const m = shared(key("band")); // the selection rectangle, while one is being dragged
    const aimed = shared(AIMED); // the icon a dragged file is over (files.js)
    const pattern = desktopTile();
    const root = marqueeHandle(div().id(`desk-${this.side}`))
      .relative()
      .size_full()
      .overflow_hidden()
      .text_color(C.black)
      .on_size_change((s, cx) => {
        this.measure(s);
        cx.notify();
      })
      // The desktop is the Finder's: a press on it brings the Finder to the front (menubar.js).
      .on_mouse_down("left", () => run("sosumi.finder-desk"))
      .on_mouse_down("right", (e) => {
        run("sosumi.finder");
        popMenu(DESK_MENU, e);
      })
      // A click on the bare desktop lets go of the chosen icon (an icon's own click comes here too: skip that one).
      // (Nor the letting go of a selection rectangle, nor a click with Shift, which adds to what is selected.)
      .on_click((e) => {
        if (Date.now() - this.picked < 100 || Date.now() - marquee.ended < 300 || e.modifiers?.shift) return;
        if (sel.length) select([]);
      });
    if (!r) return root;
    readWorking();
    const list = items();
    const at = places(list, view);
    return root.child(
      this.sheet(view, r).children([...(pattern ? this.tiles(pattern, r) : []), ...list.map((it) => this.item(it, at[it.key], view, r, sel.includes(it.key) || aimed === it.key)).filter(Boolean), ...(m ? band(m, r) : []), ...stripPieces(view, r, this.side)]),
    );
  }
}
