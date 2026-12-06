// Which window is in front of which.
//
// Mac OS 9 kept each program's windows together in a layer: click any window
// of a program and all of that program's windows came in front of every
// other program's. So here (PROGRAM). Herdr's window is the main window (the
// shown space). The Finder's are the folder windows, a disk's window and
// About This Computer, which come forward together, the one pressed in front.
// The Appearance control panel is a program of its own, as it was (its small
// icon and its menus are captured). The Date & Time control panel was one
// too, but goes with the Finder's windows until its small icon is captured. The Calculator and
// SimpleText have a window each. Stickies' windows are its notes, which come
// forward together.
//
// The Finder is always running, and can be the program in front with no
// window of its own in front: after its last window is closed, when it is
// chosen from the application menu, or when the desktop is pressed, which is
// the Finder's. Then no window is the front window ("finder" is said to be),
// as in Mac OS 9: the main window is drawn as one behind, and a press on it
// brings Herdr forward again.
// The palettes (Spaces, Agents) are the main window's. While it is the front
// window they float in front of everything; while any other window is in
// front they are put away, as Mac OS 9 put away the palettes of a program
// that was not in front (palette.js).
//
// Herdr itself gives no such thing. The main window is the layout, and every
// other window here is an overlay, which Herdr always draws above the
// layout. So a window that is behind another is not drawn behind it: it is
// drawn only where nothing in front of it covers it. Its rectangle, less the
// rectangles of everything in front, is cut into pieces, and each piece is
// an overlay of its own showing that part of the window (main.js clips it).
// No two overlays then draw over each other, so it does not matter which of
// them Herdr puts on top, and nothing lies over the main window where the
// main window is in front. (A window with rounded corners covers only its
// own shape, so what is behind shows at its corners: SHAPES; Audion's face says its own.)
//
// Only the front window of all is whole and works. Every other window is
// pieces, and a press on a piece does one thing: it brings that window (for
// a note, Stickies) to the front, as the first click on a window behind did
// in Mac OS 9. A press on the main window is heard by the menu bar, which
// hears every press outside itself.
//
// One copy of the mod runs this: the menu bar's. As it draws, it reads what
// is so (look) and works out what should be showing; a moment later, outside
// the drawing, it opens what is not yet showing (apply). A window's overlays
// are never closed from here by id. Each is given the time it was opened;
// the latest is kept in a shared value, and an overlay that sees another
// time than its own there closes itself (main.js).
//
// What is opened does not show at once. A copy of the mod takes a few frames
// to start (30 to 55 ms, measured), and a window that went blank for that
// long as its pieces were changed was seen to flicker. So the new overlays
// draw themselves unseen, and say when they have (sayReady); what was showing
// goes on showing meanwhile; and when all that one change opened has drawn,
// the whole of it is shown in one frame and what it replaces is gone in the
// same one (flip). `shown` keeps which showing of each window is the one to
// draw. The main window is the layout and cannot wait like that, so a change
// to it is asked for here first (mainGoes): the windows behind it are cut for
// where it will be, and it goes there as they are shown.
//
// What changes the order, and nothing else does:
// - a press on a window that is behind (its sheet, main.js), or on the main
//   window (the menu bar hears it: pressed);
// - opening a window, or choosing a program from a menu;
// - making a note, or closing the front window: the next one behind it is
//   then in front (closing the front note leaves Stickies in front, with its
//   next note).
// The keys going to a note do not (they go back to the front note when a
// menu closes), and a press in a menu, or the one that puts a menu away, is
// not a press on what is under it (menuUp, kit.js).
//
// The order shown is the order kept. Where look finds them apart (a new note
// in front, a note closed, a window added), apply writes down what is shown,
// so that nothing goes back to an older place when another program comes in
// front.
//
// Shared values:
//   sosumi.wm.order         Herdr's windows, front to back ("main" and the folder windows)
//   sosumi.wm.notes         Stickies' notes (ids), front to back
//   sosumi.wm.top           the front window of all, for the others to draw by ("finder": none, the Finder is in front)
//   sosumi.wm.finder        true while the Finder is the program in front
//   sosumi.wm.opened        the time of the last overlays opened here (drag.js opens a dragged face again over them)
//   sosumi.wm.gen.<name>    when the overlays of a window that are to stay were opened
//   sosumi.wm.size.<name>   a folder window's or a palette's size as last measured, in real pixels, and
//                             the zoom it was measured at ({ w, h, z })
//   sosumi.desk.left, .top, .right, .bottom, .bar   the strips of desktop round the main
//                             window and the menu bar's height, as desk.js measures them
//                             (in the units Herdr's zoom multiplies): where the main window is
//   sosumi.finder.windows   the Finder's list windows that are open (finderwin.js)
// Windows are named "main", "control-panels", "appearance", "calculator", "about", "trash", "sticky-<id>", and
// "files-<eight hex digits>" for a disk's or a folder's window, of which there are as many as are open.

import { openOverlay, shared, setShared, checking, run } from "herdr";
import { zoom, device, menuUp } from "./kit.js";
import { faceShape } from "./audion.js";
import { isFinderWindow, finderWindows } from "./finderwin.js";
import { isDocWindow, docWindows, docProgram } from "./docwin.js";
import { running, noteIds, front as noteFront, setFront, noteLast, noteOf, spotOf } from "./stickies.js";

/**
 * Herdr's other windows, which start closed: the folder windows, the Calculator (a program of its own with
 * one window: calculator.js), About This Computer (about.js) and SimpleText (a program with one window too:
 * simpletext.js). Each is open while "sosumi.<name>.hidden" is false. The Finder's list windows, of disks
 * and folders, are not among these: there is one for each that is open (finderwin.js).
 */
export const WINDOWS = ["control-panels", "appearance", "calculator", "about", "simpletext", "date-time", "changes", "audion", "audion-prefs", "bbedit", "trash", "puzzle", "audion-guide", "get-info"];
const K = "sosumi.wm";
// Whose window each is; any other window (the main one, and Changes: changes.js) is Herdr's.
const PROGRAM = { "control-panels": "finder", about: "finder", "get-info": "finder", appearance: "appearance", "date-time": "datetime", trash: "finder", calculator: "calculator", puzzle: "puzzle", simpletext: "simpletext", bbedit: "bbedit", audion: "audion", "audion-prefs": "audion", "audion-guide": "audion" };
/** The program a window is of: "herdr", "finder", "appearance", "calculator", "simpletext", "audion" or "stickies". ("finder" is the Finder with no window in front.) */
export const programOf = (name) => (name === "finder" || isFinderWindow(name) ? "finder" : name.startsWith("sticky-") ? "stickies" : (docProgram(name) ?? PROGRAM[name] ?? "herdr"));
const TITLE = 22; // the main window rolled up: its title bar
// Herdr keeps 48 real pixels of every overlay window inside its own window's left edge (measured: one
// narrower than that, put nearer the edge, is moved right until it reaches 48), and it is taken to do the
// same at the right. A piece it would move is not shown at all: moved, it would lie over what covers it.
// It is also how far a window may be dragged off the left of the screen (drag.js, palette.js).
export const KEEP = 48;
const NOTE_BAR = 11; // a note rolled up
const LIMIT = 300; // ms: what was opened is shown after this long, drawn or not
const SETTLE = 20; // ms after the last overlay drew itself unseen: a frame, so that it is on the screen
const SIDES = ["left", "top", "right", "bottom"];
// Herdr puts a layout block's edge on a whole pixel of the display (kit.js: device). Where it is not, the
// main window's place is foretold a fraction out, and the windows behind are cut once more when it has
// been measured.

// Kept by the module, which every copy of the mod shares.
const shown = {}; // which showing of each window is the one to draw: its time, or null for none
const ready = {}; // "<name>:<time>": how many of that showing's overlays have drawn themselves, unseen
let readyAt = 0; // when the last of them did
let batch = null; // what has been opened and is not yet shown: { items: { <name>: { gen, k } }, at, commits }
let pending = null; // where the main window is about to be (mainGoes)
let current = null; // the window manager: the menu bar's
const closed = {}; // when each of WINDOWS was last seen closed

// The strips of desktop round the main window, the menu bar's height and the screen, as last said
// ("sosumi.desk.left" and so on, in the units Herdr's zoom multiplies). desk.js says them as it measures
// them. What moves the main window says where its strips will be as it moves it (drag.js), so that the
// desktop is drawn for there in the same frame, and not a frame or two later when it has been measured.
// Kept here as well as in the shared values: read back where sizes are reported, those can be old ones.
export const deskSaid = {};
/** Says one of them, if it is not what was last said. */
export function deskSay(what, value) {
  if (typeof deskSaid[what] === "number" && Math.abs(deskSaid[what] - value) < 0.01) return;
  deskSaid[what] = value;
  setShared(`sosumi.desk.${what}`, value);
}

/** Has `name` been closed since `then` (a time)? A window opened afresh starts over; one only opened again as a new copy does not. */
export const closedSince = (name, then) => (closed[name] ?? 0) > then;

/**
 * Is the showing of `name` opened at `gen` the one to draw? `latest`: genOf(name), read in the same
 * render. (With nothing kept, as when the mod has just been put in place, the latest is.)
 */
export const isShown = (name, gen, latest) => gen === (name in shown ? shown[name] : latest);

/** An overlay says that it has drawn itself, unseen until its showing is the one to draw. */
export function sayReady(name, gen) {
  const key = `${name}:${gen}`;
  ready[key] = (ready[key] ?? 0) + 1;
  readyAt = Date.now();
}

// What was opened is shown, and what it replaces goes, in one frame: every copy draws again on the shared value.
function flip() {
  const b = batch;
  batch = null;
  for (const [name, it] of Object.entries(b.items)) shown[name] = it.k < 0 ? null : it.gen;
  for (const key of Object.keys(ready)) delete ready[key];
  for (const commit of b.commits) commit();
  setShared(`${K}.flip`, Date.now());
}

/**
 * The main window is about to change: `change` is { pads: its four strips of desktop, in the units Herdr's
 * zoom multiplies } or { up: rolled up or not }, and `commit` makes the change. With nothing behind the main
 * window it is made at once. Otherwise the windows behind are first cut for where it will be, and it is
 * made in the frame they are shown in: made first, what was showing of them lay over the main window until
 * they had been cut again.
 */
export function mainGoes(change, commit) {
  if (pending && !pending.at2) pending.commit(); // one asked for before this, and not yet made
  if (!current?.behindMain()) {
    pending = null;
    commit();
    return;
  }
  const p = {
    ...change,
    at: Date.now(),
    looked: false, // has look worked out what should show with it?
    held: false, // is it waiting on what was opened?
    at2: 0, // when it was made
    commit: () => {
      if (p.at2) return;
      p.at2 = Date.now();
      commit();
    },
  };
  pending = p;
  setShared(`${K}.ask`, p.at); // the bar is drawn again, and look sees this
  run("sosumi.wm-pump"); // and apply follows it without waiting its turn (menubar.js)
}

// A window that is not a rectangle covers less than its rectangle: what is behind shows at its corners.
// Each is given as rectangles that together are its shape, as [in from each side, in from top and bottom]
// in the units Herdr's zoom multiplies. The Calculator's corners are rounded, by five px in steps.
const SHAPES = {
  calculator: [
    [5, 0],
    [3, 1],
    [2, 2],
    [1, 3],
    [0, 5],
  ],
  // The Puzzle's are the same (reference/puzzle/puzzle-01.png).
  puzzle: [
    [5, 0],
    [3, 1],
    [2, 2],
    [1, 3],
    [0, 5],
  ],
};

// The front window of all: the first in order, unless the Finder is in front and that is not a window of its.
const topOf = (order, front, finder) => (finder && !front && programOf(order[0] ?? "main") !== "finder" ? "finder" : (order[0] ?? "main"));

const isNote = (name) => name.startsWith("sticky-");
const noteId = (name) => name.slice(7);
const list = (v) => (Array.isArray(v) ? v : []);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// Every window that is showing, front to back. Stickies' notes are together: all in front of Herdr's windows
// while one of them is the front window (`front`), all behind them otherwise.
function inOrder(herdr, notes, front, open) {
  const names = notes.map((i) => `sticky-${i}`);
  const shown = herdr.filter((n) => open.has(n));
  return front ? [...names, ...shown] : [...shown, ...names];
}

/** The front window of all, as the window manager last made it known. Call from render. */
export const topWindow = () => shared(`${K}.top`) ?? "main";
/** When the overlays of `name` that are to stay were opened. Call from render. */
export const genOf = (name) => Number(shared(`${K}.gen.${name}`) ?? 0);
/**
 * A folder window's size, as its whole showing measures it (real pixels), and the zoom it was measured at
 * (`z`: read in the drawing that was measured). Only the front window is whole and measures itself; a window
 * behind is cut to the size kept here, and what is drawn in it grows and shrinks with Herdr's zoom. So the
 * zoom is kept with the size, and a size from another zoom is brought to this one (sizeAt, in look).
 */
const sizes = {}; // as last said: a shared value read back where sizes are reported can be an old one
export function noteSize(name, s, z = zoom()) {
  const w = Math.round(s.width);
  const h = Math.round(s.height);
  const was = sizes[name];
  if (was && was.w === w && was.h === h && was.z === z && was.fw === s.width && was.fh === s.height) return;
  // (fw, fh: as measured, to the half pixel Herdr gives, which is what is multiplied for another zoom.)
  sizes[name] = { w, h, z, fw: s.width, fh: s.height };
  setShared(`${K}.size.${name}`, sizes[name]);
}
// A size as kept, at the zoom `z`: one measured at another zoom is that many times bigger or smaller now
// (a window's size is its px times the zoom). One kept before the zoom was kept with it is taken to be of
// this zoom, as every size was before, and is marked so.
function sizeAt(size, z) {
  if (!size || typeof size.w !== "number") return null;
  if (size.z === z) return size;
  const from = typeof size.z === "number" && size.z > 0 ? size.z : z;
  const fw = ((size.fw ?? size.w) * z) / from;
  const fh = ((size.fh ?? size.h) * z) / from;
  return { w: Math.round(fw), h: Math.round(fh), z, fw, fh };
}

/** `r` less each of `covers`: the rectangles of `r` that none of them covers. */
export function uncovered(r, covers) {
  let pieces = [r];
  for (const c of covers) {
    const next = [];
    for (const p of pieces) {
      const x0 = Math.max(p.x, c.x);
      const y0 = Math.max(p.y, c.y);
      const x1 = Math.min(p.x + p.w, c.x + c.w);
      const y1 = Math.min(p.y + p.h, c.y + c.h);
      if (x1 <= x0 || y1 <= y0) {
        next.push(p);
        continue;
      }
      // Above and below the cover, right across; then what is left beside it.
      if (y0 > p.y) next.push({ x: p.x, y: p.y, w: p.w, h: y0 - p.y });
      if (y1 < p.y + p.h) next.push({ x: p.x, y: y1, w: p.w, h: p.y + p.h - y1 });
      if (x0 > p.x) next.push({ x: p.x, y: y0, w: x0 - p.x, h: y1 - y0 });
      if (x1 < p.x + p.w) next.push({ x: x1, y: y0, w: p.x + p.w - x1, h: y1 - y0 });
    }
    pieces = next;
  }
  return pieces.filter((p) => p.w >= 1 && p.h >= 1);
}

const inside = (p, r) => r && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

/**
 * The window at `p` (real pixels), the one in front of those that are there: its name ("main" for the main
 * window), or null on the bare desktop. As the window manager last saw things; the palettes are not counted.
 * For a file dragged about the Finder (files.js), which is let go on whatever is under the pointer.
 */
export function windowAt(p) {
  const s = current?.seen;
  if (!s) return null;
  for (const name of s.order) {
    const r = s.rects[name];
    if (r && r.w !== null && inside(p, r)) return name;
  }
  return null;
}

export class WindowManager {
  constructor() {
    this.have = {}; // what is showing, by window: a signature of its pieces
    this.want = {}; // what should be: { sig, open: [overlay specs] }
    // What is so, as look last read it and toFront has changed it since: Herdr's windows and the notes,
    // each front to back; the front note; which of Herdr's windows are open; all that show, in order.
    // finder: is the Finder the program in front; top: the front window of all (topOf).
    this.seen = { order: [], herdr: [], notes: [], front: null, open: new Set(["main"]), rects: {}, finder: false, top: "main" };
    this.fix = null; // what look found kept otherwise than it is shown, for apply to write down
    this.rezoomed = null; // sizes look brought to a new zoom, for apply to write down
    this.stamp = 0;
    this.gens = {}; // each window's latest time, as look last read it
    current = this;
  }

  /** Is any window showing behind the main window? */
  behindMain() {
    const { order } = this.seen;
    return order.slice(order.indexOf("main") + 1).some((n) => this.have[n]);
  }

  /**
   * Reads what is so and works out what should be showing. Call from render,
   * where shared values are current. o: { up: is the main window rolled up,
   * spot: (name) => where a folder window opens the first time, palettes:
   * [{ name, at }] the palettes that are showing and where each opens the
   * first time }, places in real pixels.
   */
  look(o) {
    const z = zoom();
    const view = window.viewport_size();
    // Where a window is, kept within reach: it may hang off the left of the screen, as a Mac OS window could,
    // so long as KEEP px of it still show (`w`: its width, if known); at the right and the foot, `keep` shows.
    const clamp = (at, keep, w = null) => ({
      x: Math.min(Math.max(w === null ? 0 : Math.min(0, KEEP - w), at.x), Math.max(0, view.width - keep.x)),
      y: Math.min(Math.max(0, at.y), Math.max(0, view.height - keep.y)),
    });

    const fix = {};
    // Herdr's windows, front to back: as kept, then any not yet in the list, the main window last.
    // (The Finder's list windows that are open are among them: one closed is no longer in the list.)
    // (And the programs' document windows, likewise: docwin.js.)
    const lists = [...finderWindows(), ...docWindows()].map((w) => w.name);
    const all = [...WINDOWS, ...lists, "main"];
    const keptAll = list(shared(`${K}.order`));
    const kept = keptAll.filter((n) => all.includes(n));
    const herdr = [...kept, ...all.filter((n) => !kept.includes(n))];
    if (!same(keptAll, herdr)) fix.order = herdr;
    const open = new Set(all.filter((n) => n === "main" || isFinderWindow(n) || isDocWindow(n) || shared(`sosumi.${n}.hidden`) === false));
    for (const n of WINDOWS) if (!open.has(n)) closed[n] = Date.now();

    // Stickies' notes, front to back: the front note first, then as kept, then any new ones.
    const ids = running() ? noteIds() : [];
    let front = noteFront();
    const keptNotes = list(shared(`${K}.notes`));
    const known = keptNotes.filter((i) => ids.includes(i));
    let notes = [...known, ...ids.filter((i) => !known.includes(i)).reverse()];
    // The front note is no longer a note (it was closed): Stickies is still the program in front, and the
    // note that was next behind it is the front one. With no note left, Herdr's windows are in front.
    if (front && !ids.includes(front)) {
      front = notes[0] ?? null;
      fix.front = front;
    }
    if (front) notes = [front, ...notes.filter((i) => i !== front)];
    // (Not while Stickies is not running: it has no notes to show then, and their order is kept for when it is.)
    if (running() && !same(keptNotes, notes)) fix.notes = notes;

    const order = inOrder(herdr, notes, front, open);
    // The Finder is in front, unless Stickies has come in front since (a note made, or Stickies started).
    let finder = shared(`${K}.finder`) === true;
    if (finder && front) {
      finder = false;
      fix.finder = false;
    }
    // And the Finder is in front whenever one of its windows is the front one, however that came about (a
    // window of another program in front of it closed): it stays in front when that window is closed too.
    if (!finder && !front && programOf(order[0] ?? "main") === "finder") {
      finder = true;
      fix.finder = true;
    }
    const top = topOf(order, front, finder);

    const rects = {};
    // Sizes measured at another zoom than this one, brought to this one: apply writes them down, for all
    // that read them (the zoom rectangles, the menu bar). Herdr's zoom has changed since they were measured.
    const rezoomed = {};
    const d = (side) => (typeof shared(`sosumi.desk.${side}`) === "number" ? shared(`sosumi.desk.${side}`) * z : NaN);
    let [left, right, topPad, bottom, bar] = ["left", "right", "top", "bottom", "bar"].map(d);
    let up = o.up;
    // The main window is about to be somewhere else (mainGoes): that is where it is taken to be, until it
    // has been put there and measured there (or, should that never be seen, for a while after).
    const p = pending;
    if (p) {
      const to = p.pads ? SIDES.map((side) => Math.round(p.pads[side] * z * device()) / device()) : null;
      const there = to ? [left, topPad, right, bottom].every((v, i) => Math.abs(v - to[i]) < 1) : o.up === p.up;
      if (p.at2 && (there || Date.now() - p.at2 > 600)) pending = null;
      else {
        if (to) [left, topPad, right, bottom] = to;
        else up = p.up;
        p.looked = true;
      }
    }
    if ([left, right, topPad, bottom, bar].every((n) => Number.isFinite(n))) {
      const h = up ? TITLE * z : view.height - bar - topPad - bottom;
      rects.main = { x: left, y: bar + topPad, w: view.width - left - right, h };
    }
    for (const n of [...WINDOWS, ...lists]) {
      if (!open.has(n)) continue;
      const kept = shared(`${K}.size.${n}`);
      const size = sizeAt(kept, z);
      if (size && size !== kept) rezoomed[n] = size;
      const at = clamp(shared(`sosumi.${n}.at`) ?? o.spot(n), { x: 60, y: 40 }, size?.w ?? null);
      rects[n] = { x: at.x, y: at.y, w: size?.w ?? null, h: size?.h ?? null };
    }
    for (const id of notes) {
      const note = noteOf(id);
      const at = clamp(spotOf(id), { x: 40, y: 30 }, note.w * z);
      rects[`sticky-${id}`] = { x: at.x, y: at.y, w: note.w * z, h: (note.collapsed ? NOTE_BAR : note.h) * z };
    }

    // While the main window is in front, its palettes float in front of all of these. (Otherwise they are put away.)
    const floating = [];
    for (const p of top === "main" ? (o.palettes ?? []) : []) {
      const size = sizeAt(shared(`${K}.size.${p.name}`), z);
      const at = clamp(shared(`sosumi.${p.name}.at`) ?? p.at, { x: 60, y: 40 }, size?.w ?? null);
      if (size) floating.push({ x: at.x, y: at.y, w: size.w, h: size.h });
    }

    // What should be showing: the front window whole, each other as the pieces of it nothing in front covers.
    const want = {};
    const sized = (r) => r && r.w !== null;
    // What a window covers: its rectangle, or for one with a shape of its own, the rectangles that make it.
    const covered = (name) => {
      const r = rects[name];
      if (!sized(r)) return [];
      // Audion's face is a picture of any shape, and says itself what it covers (audion.js): px from its top left.
      if (name === "audion") {
        // While it is dragged it is under the pointer and not here (drag.js: liveDrags): it covers nothing.
        if (shared("sosumi.audion.dragging") === true) return [];
        const shape = faceShape();
        if (shape) return shape.map(([x, y, w, h]) => ({ x: r.x + x * z, y: r.y + y * z, w: w * z, h: h * z }));
      }
      if (!SHAPES[name]) return [r];
      return SHAPES[name].map(([side, end]) => ({ x: r.x + side * z, y: r.y + end * z, w: r.w - 2 * side * z, h: r.h - 2 * end * z }));
    };
    order.forEach((name, i) => {
      if (name === "main") return;
      const r = rects[name];
      const props = isNote(name) ? { role: "sticky", note: noteId(name) } : isFinderWindow(name) ? { role: "files", win: name } : isDocWindow(name) ? { role: docProgram(name), win: name } : { role: name };
      const whole = (top) => ({ mod: "sosumi", kind: "window", frame: "none", at: { x: r.x, y: r.y }, props: { ...props, wm: { name, top } } });
      // (With the Finder in front and no window of its own, the first window is one behind, as all are.)
      if (i === 0 && top === name) want[name] = { sig: `front@${r.x},${r.y}`, open: [whole(true)] };
      // Not yet measured: whole, but behind (a press brings it forward), until its size is known.
      else if (!sized(r)) want[name] = { sig: `whole@${r.x},${r.y}`, open: [whole(false)] };
      else {
        const covers = [...floating, ...order.slice(0, i).flatMap(covered)];
        const pieces = uncovered(r, covers).filter((p) => p.x + p.w >= KEEP && p.x <= view.width - KEEP);
        want[name] = {
          sig: JSON.stringify([r, pieces]),
          open: pieces.map((p) => ({
            mod: "sosumi",
            kind: "window",
            frame: "none",
            at: { x: p.x, y: p.y },
            props: { ...props, wm: { name, top: false, piece: { dx: (p.x - r.x) / z, dy: (p.y - r.y) / z, w: p.w / z, h: p.h / z, W: r.w / z } } },
          })),
        };
      }
    });
    // Audion's face in front: its soft edge and its shadow lie outside what it is taken to cover, over the
    // windows behind, so its overlay has to be above theirs. Herdr puts the overlay opened last on top
    // (tried), so the face is opened again whenever a window behind it is, and after them (apply).
    if (top === "audion" && want.audion) want.audion.sig += `|${order.filter((n) => n !== "audion" && want[n]).map((n) => want[n].sig).join("|")}`;
    this.want = want;
    for (const name of new Set([...Object.keys(this.have), ...Object.keys(want)])) this.gens[name] = genOf(name);
    this.seen = { order, herdr, notes, front, open, rects, finder, top };
    this.fix = Object.keys(fix).length ? fix : null;
    this.rezoomed = Object.keys(rezoomed).length ? rezoomed : null;
    if (shared(`${K}.top`) !== top) this.top = top;
    else this.top = null;
  }

  /**
   * Opens what should be showing and is not, unseen, and shows it once it has all drawn itself. Not from
   * render. Says whether there is more to come soon: something opened and not yet shown, or a change to
   * the main window not yet made.
   */
  apply() {
    if (checking()) return false;
    if (this.top) {
      setShared(`${K}.top`, this.top);
      this.top = null;
    }
    // Sizes brought to a new zoom (look), written down: unless the window has measured itself since.
    if (this.rezoomed) {
      for (const [name, size] of Object.entries(this.rezoomed)) {
        if (sizes[name]?.z === size.z) continue;
        sizes[name] = size;
        setShared(`${K}.size.${name}`, size);
      }
      this.rezoomed = null;
    }
    // The order as it is shown, written down where it was kept otherwise.
    if (this.fix) {
      const fix = this.fix;
      this.fix = null;
      if (fix.order) setShared(`${K}.order`, fix.order);
      if (fix.notes) setShared(`${K}.notes`, fix.notes);
      if ("front" in fix) setFront(fix.front);
      if ("finder" in fix) setShared(`${K}.finder`, fix.finder);
      // Stickies comes back to the note that was in front (launch, stickies.js).
      if (fix.notes?.length && (fix.front ?? this.seen.front)) noteLast(fix.notes[0]);
    }
    // (The front window last: Audion's face has to be opened after what is behind it. See look.)
    const front = this.seen.top;
    let opened = false;
    for (const name of [...new Set([...Object.keys(this.have), ...Object.keys(this.want)])].sort((a, b) => Number(a === front) - Number(b === front))) {
      const want = this.want[name];
      if ((want?.sig ?? null) === (this.have[name] ?? null)) continue;
      // A new time for this window. What is showing of it goes on showing until this is (flip), and then
      // sees that it is neither the latest nor the one to draw, and closes itself.
      this.stamp = Math.max(Date.now(), this.stamp + 1);
      if (!(name in shown)) shown[name] = this.gens[name] ?? null;
      batch ??= { items: {}, at: 0, commits: [] };
      batch.items[name] = { gen: this.stamp, k: want ? want.open.length : -1 };
      batch.at = Date.now();
      setShared(`${K}.gen.${name}`, this.stamp);
      if (want) {
        for (const spec of want.open) openOverlay({ ...spec, props: { ...spec.props, wm: { ...spec.props.wm, gen: this.stamp } } });
        this.have[name] = want.sig;
        opened = true;
      } else delete this.have[name];
    }
    // Said for a window that is following the pointer in an overlay of its own, which has to be opened
    // again to stay on top of these (drag.js: the heir).
    if (opened) setShared(`${K}.opened`, this.stamp);
    // A change to the main window that all this was worked out for: made as it is shown, or now if it opened nothing.
    const p = pending;
    if (p && !p.at2 && !p.held) {
      if (p.looked && batch) {
        batch.commits.push(p.commit);
        p.held = true;
      } else if (p.looked || Date.now() - p.at > LIMIT) p.commit();
    }
    if (batch) {
      const now = Date.now();
      const drawn = Object.entries(batch.items).every(([name, it]) => (ready[`${name}:${it.gen}`] ?? 0) >= it.k);
      if ((drawn && now - readyAt >= SETTLE) || now - batch.at > LIMIT) flip();
    }
    return Boolean(batch) || Boolean(pending && !pending.at2);
  }

  /**
   * Brings a window to the front: a note brings Stickies forward with it; one of Herdr's leaves Stickies
   * behind. What is so (seen) is changed here and now, not left for the next look: two of these one after
   * the other, before the bar is drawn again, each start from what the last left.
   */
  toFront(name) {
    const s = this.seen;
    this.fix = null; // worked out before this, and so older than it
    if (isNote(name)) {
      const id = noteId(name);
      const notes = [id, ...s.notes.filter((i) => i !== id)];
      const order = inOrder(s.herdr, notes, id, s.open);
      this.seen = { ...s, notes, front: id, order, finder: false, top: order[0] };
      setShared(`${K}.notes`, notes);
      setFront(id);
      noteLast(id);
      if (s.finder) setShared(`${K}.finder`, false);
      return;
    }
    // Its program's other windows come forward behind it, in the order they were in: a program's layer.
    const program = programOf(name);
    const herdr = [name, ...s.herdr.filter((n) => n !== name && programOf(n) === program), ...s.herdr.filter((n) => programOf(n) !== program)];
    const open = new Set([...s.open, name]);
    const finder = program === "finder";
    const order = inOrder(herdr, s.notes, null, open);
    this.seen = { ...s, herdr, open, front: null, order, finder, top: topOf(order, null, finder) };
    setShared(`${K}.order`, herdr);
    setFront(null);
    if (s.finder !== finder) setShared(`${K}.finder`, finder);
  }

  /**
   * The Finder comes to the front (chosen from the application menu, or the desktop pressed): its windows
   * with it, the one that was nearest the front in front; with none open, no window is the front window.
   */
  finderToFront() {
    const s = this.seen;
    const name = s.herdr.find((n) => programOf(n) === "finder" && s.open.has(n));
    if (name) return this.toFront(name);
    this.fix = null;
    const order = inOrder(s.herdr, s.notes, null, s.open);
    this.seen = { ...s, front: null, order, finder: true, top: topOf(order, null, true) };
    setFront(null);
    if (!s.finder) setShared(`${K}.finder`, true);
  }

  /**
   * A press at `p` (real pixels), somewhere outside the menu bar: if it is on the main window and the main
   * window is not in front, it comes to the front. Not while a menu is down, nor on the press that puts one
   * away: that is a press in the menu, or beside it, and not on what is under it.
   */
  pressed(p) {
    if (menuUp()) return;
    const { order, rects, top } = this.seen;
    if (top === "main" || !inside(p, rects.main)) return;
    // On a window that is in front of the main window: that window's own business.
    for (const name of order) {
      if (name === "main") break;
      if (rects[name]?.w !== null && inside(p, rects[name])) return;
    }
    this.toFront("main");
  }
}
