// What the palettes (Spaces, Agents) share: each is a utility window that
// floats over the window, laid out as Mac OS's Application Switcher was: a
// column of bevel buttons standing against each other, the chosen button
// pressed in (the buttons are measured from it: bevelButton in kit.js). The
// small headings between groups of buttons are ours: the Switcher had one
// list. A heading has the Finder's disclosure triangle, which folds its
// group away and brings it back (measured: reference/finder-list-view-2x.png). It shows while the main window is the front window, and is put away
// while another window is (wm.js). Drag one by its title bar (an outline follows, and the palette goes
// there on release: see drag.js). Let go near the main window, another palette or the screen's edge, it
// snaps against it (snap.js). Its collapse box rolls it up to the bar,
// its close box puts it away (the Window menu brings it back).
//
// A palette's state is in Herdr's shared values, under its name:
//   sosumi.<name>.open       the overlay id while it is showing
//   sosumi.<name>.hidden     true once the person has put it away
//   sosumi.<name>.collapsed  true while it is rolled up
//   sosumi.<name>.at         where its top left is, in real pixels
//   sosumi.<name>.folded     the groups folded away, by the ids their headings give
//   sosumi.<name>.zoomed     true while it shows icons only
//
// The zoom box, as the Application Switcher's did, goes between two sizes:
// the buttons with their names, and icons only (there with the diamond, which
// the Switcher had no need of). With icons only the title bar has no room for
// a title or a collapse box, and had none in the Switcher either
// (reference/application-switcher-zoomed-2x.png): a double-click on the bar
// still rolls it up. The side of the palette nearer its edge of the screen
// stays where it is.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, openOverlay, settings, run } from "herdr";
import { C, geneva9, icon, windoid, bevelButton, BEVEL_HEIGHT, closeOverlay, shared, setShared } from "./kit.js";
import { floatHandle, noteFloat, noteSpot, spotOf, floatSize } from "./drag.js";
import { noteSize, topWindow, KEEP } from "./wm.js";

const key = (name, what) => `sosumi.${name}.${what}`;

// How wide a palette is, shadow included (its body is 9 px narrower): wide enough for a space's name with
// its branch, and for an agent's with its title, the time and the diamond ("herdr/ricing · weather  2h").
// Not measured from anything: Mac OS 9's palettes were as wide as what they held.
export const PALETTE_WIDTH = 204;
const widened = new Set();

// With icons only: a button is its two lines of bevel each side, the icon 2 px in, the diamond 3 px after
// it and 3 px of room: 35 px, and the palette 9 more.
export const ZOOMED_WIDTH = 44;
const zooms = {}; // kept here as the folds are, and for the same reason
/** Does the palette `name` show icons only? */
export function isZoomed(name) {
  if (!(name in zooms)) zooms[name] = shared(key(name, "zoomed")) === true;
  return zooms[name];
}

/** The zoom box of the palette `name` (also "sosumi.zoom-<name>", for a key): names and all, or icons only. */
export function zoomPalette(name) {
  const now = !isZoomed(name);
  zooms[name] = now;
  setShared(key(name, "zoomed"), now);
  const at = spotOf(name);
  if (at) {
    const z = Number(settings()?.zoom) || 1;
    const was = (now ? PALETTE_WIDTH : ZOOMED_WIDTH) * z;
    const will = (now ? ZOOMED_WIDTH : PALETTE_WIDTH) * z;
    const right = at.x + was / 2 > window.viewport_size().width / 2;
    setShared(key(name, "at"), { x: right ? at.x + was - will : at.x, y: at.y });
  }
  run(`sosumi.move-${name}`);
}

// What is folded away in each palette. Kept here as well as in the shared value, which a press may
// read as it was a moment ago.
const folds = {};
function foldsOf(name) {
  if (!folds[name]) {
    const kept = shared(key(name, "folded"));
    folds[name] = new Set(Array.isArray(kept) ? kept : []);
  }
  return folds[name];
}
/** Is the group `id` of the palette `name` folded away? */
export const isFolded = (name, id) => foldsOf(name).has(id);
/** Folds it away, or brings it back. */
export function toggleFold(name, id) {
  const set = foldsOf(name);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  setShared(key(name, "folded"), [...set]);
}

/**
 * The Finder's disclosure triangle, shut or open, in a slot `w` px wide and `h` tall with its top `top`
 * px down the slot: the open one at the slot's left, the shut one 4 px in and 3 higher, as they stood
 * to each other in a list. A click on the slot folds the group `id` of the palette `name`.
 */
export function triangle(name, id, w, h, top) {
  const shut = isFolded(name, id);
  const art = shut ? icon("triangle-right", 7, 12).absolute().left(4).top(top - 3) : icon("triangle-down", 12, 7).absolute().left(0).top(top);
  return div()
    .id(`${name}-fold-${id}`)
    .relative()
    .flex_none()
    .w(w)
    .h(h)
    .child(art)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => {
      cx.stop_propagation();
      toggleFold(name, id);
      cx.notify();
    });
}

/**
 * Opens a palette where it was last left, or at `fallback` the first time,
 * pulled back onto the screen if Herdr's window has shrunk since. One
 * showing already is replaced.
 */
export function openPalette(name, fallback) {
  // One showing already is not closed here: the new one closes it as it shows itself (Palette.swap). Closed
  // first, the palette was gone for the few frames a new copy takes to start.
  const showing = shared(key(name, "open"));
  setShared(key(name, "hidden"), false);
  let at = shared(key(name, "at")) ?? fallback ?? { x: 40, y: 40 };
  // A place kept from when palettes were narrower (132 px, before "sosumi.<name>.wide" was kept): the
  // palette's right side stays where it was, since that is the side most are stood against the screen by.
  const was = shared(key(name, "wide")) ?? 132;
  if (was !== PALETTE_WIDTH && !widened.has(name)) {
    widened.add(name); // once: the shared value just set may still read as it was
    if (shared(key(name, "at"))) {
      at = { x: at.x - (PALETTE_WIDTH - was) * (Number(settings()?.zoom) || 1), y: at.y };
      setShared(key(name, "at"), at);
    }
    setShared(key(name, "wide"), PALETTE_WIDTH);
  }
  const view = window.viewport_size();
  // It may hang off the left of the screen, so long as KEEP px of it still show (its width as last measured).
  const wide = shared(`sosumi.wm.size.${name}`)?.w ?? null;
  const spot = { x: Math.min(Math.max(wide === null ? 0 : Math.min(0, KEEP - wide), at.x), Math.max(0, view.width - 60)), y: Math.min(Math.max(0, at.y), Math.max(0, view.height - 40)) };
  noteSpot(name, spot); // where it is, for another palette to snap to (drag.js)
  return openOverlay({ mod: "sosumi", kind: "window", frame: "none", props: { role: name, replaces: showing || null }, at: spot });
}

/** Shows a palette, or puts it away if it is showing. */
export function togglePalette(name, at) {
  const open = shared(key(name, "open"));
  if (open) {
    setShared(key(name, "hidden"), true);
    closeOverlay(open);
    return;
  }
  openPalette(name, at);
}

export const paletteOpen = (name) => Boolean(shared(key(name, "open")));
export const paletteHidden = (name) => shared(key(name, "hidden")) === true;

// Palettes make room for each other. When one grows down (a space or an agent more, a group unfolded,
// rolled down again) and would lie over one below it, that one moves down to stand against its foot. And
// one that already stood against its foot, or a little under it, stays as far under it, down and up, so
// that two palettes stacked are stacked still when the upper one has a row more or a row fewer. Ours: Mac OS 9 did nothing of the
// kind itself, and Andrew asked for what a well-made program's palettes would have done (2026-11-22).
// name: the palette that has changed; was, now: its size before and after, shadow and all, in real pixels.
const PALETTE_NAMES = ["spaces", "agents"];
const NEAR = 12; // px: one this near under another's foot is taken to be stacked under it
function makeRoom(name, was, now) {
  const me = spotOf(name);
  if (!me || !was || Math.round(was.height) === Math.round(now.height)) return;
  const z = Number(settings()?.zoom) || 1;
  const view = window.viewport_size();
  for (const other of PALETTE_NAMES) {
    const at = spotOf(other);
    const size = floatSize(other);
    if (other === name || !at || !size || !shared(key(other, "open")) || shared(key(other, "hidden")) === true) continue;
    // Side by side, neither is in the other's way.
    if (at.x >= me.x + now.width || at.x + size.width <= me.x) continue;
    // Stacked under this one, as it was: against its foot, or a little way under it (Arrange Windows and
    // Palettes leaves eight px between them). It keeps that distance.
    const gap = at.y - (me.y + was.height);
    const stood = gap >= -z && gap <= NEAR * z;
    const under = at.y > me.y && at.y < me.y + now.height; // its top is now under this one
    if (!stood && !under) continue;
    // Not off the foot of the screen: what openPalette would allow.
    const y = Math.min(Math.round(me.y + now.height + (stood ? Math.max(0, gap) : 0)), Math.max(0, view.height - 40));
    if (Math.abs(y - at.y) < 1) continue;
    setShared(key(other, "at"), { x: at.x, y });
    run(`sosumi.move-${other}`);
  }
}

const HEADING = 14; // a heading's height: room for the shut triangle, 12 px with its shadow

// A heading among a palette's rows (the rest are buttons): frame() draws the lines round it.
class Heading {
  constructor(el) {
    this.el = el;
  }
}

export class Palette {
  constructor(name, title, width) {
    this.name = name;
    this.title = title;
    this.width = width; // the whole palette, shadow included; its body is 9 px narrower
  }

  init(cx) {
    this.id = props()?.overlay;
    // The showing this one takes the place of (openPalette), if any: until this has drawn itself, unseen,
    // that one stays; then it is closed and this is shown, in one frame (swap).
    this.replaces = props()?.replaces ?? null;
    if (this.id) setShared(key(this.name, "open"), this.id);
    // Should it never come to be drawn (put away while another window is in front): all the same.
    if (this.replaces) cx?.timer.after(300, (cx) => this.swap(cx));
  }

  swap(cx) {
    if (!this.replaces) return;
    closeOverlay(this.replaces);
    this.replaces = null;
    cx.notify();
  }

  close() {
    if (shared(key(this.name, "open")) === this.id) setShared(key(this.name, "open"), null);
  }

  get zoomed() {
    return isZoomed(this.name);
  }

  // The zoom box: names and all, or icons only. The palette is opened again at its new width (the menu
  // bar's copy does it, as after a drag), with the side nearer the screen's edge left where it was.
  zoom() {
    zoomPalette(this.name);
  }

  /** A bevel button filling the palette's width. onDown: told of a press on it (the start of a drag). */
  button(id, content, on, onClick, onRight, tooltip, onDown) {
    let el = bevelButton(id, content, on)
      .h(BEVEL_HEIGHT)
      .flex_none()
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        onDown?.(e, cx);
      })
      .on_click(() => onClick());
    if (onRight)
      el = el.on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        onRight(e);
      });
    if (tooltip) el = el.tooltip(tooltip);
    return el;
  }

  /**
   * A small heading over a group of buttons. o: { fold: an id, which gives it a disclosure triangle that
   * folds its group; extra: an element for its right end; onRight: what a right-click on it does (a
   * contextual menu); onClick: what a click on its words does; tooltip }. Returns a row for frame().
   */
  heading(text, o = {}) {
    // With icons only there is no room for the words: the triangle, and the words under the pointer.
    if (this.zoomed) {
      let row = h_flex().id(`${this.name}-hz-${o.fold ?? text}`).flex_none().h(HEADING).pl(4).pr(3).gap(3).bg(C.g2).items_center().tooltip(text);
      if (o.fold) row = row.child(triangle(this.name, o.fold, 16, HEADING, 4));
      if (o.extra) row = row.child(o.extra);
      if (o.onRight)
        row = row.on_mouse_down("right", (e, cx) => {
          cx.stop_propagation();
          o.onRight(e);
        });
      return new Heading(row);
    }
    let words = geneva9(div()).flex_1().min_w(0).truncate().child(text);
    if (o.onClick || o.tooltip) words = words.id(`${this.name}-hw-${o.fold ?? text}`);
    if (o.onClick) words = words.on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => o.onClick());
    if (o.tooltip) words = words.tooltip(o.tooltip);
    let row = h_flex().flex_none().h(HEADING).pr(4).bg(C.g2).text_color(C.g8).items_center();
    // The triangle stands 4 px in when open, as in a Finder list, and the words 4 px after it.
    row = o.fold ? row.pl(4).child(triangle(this.name, o.fold, 16, HEADING, 4)) : row.pl(4);
    row = row.child(words);
    if (o.extra) row = row.child(o.extra);
    if (o.onRight)
      row = row.id(`${this.name}-h-${o.fold ?? text}`).on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        o.onRight(e);
      });
    return new Heading(row);
  }

  /**
   * The palette around its rows: buttons, which stand against each other, and headings (from heading()),
   * each with a black line between it and a button above or below.
   */
  frame(rows) {
    // A palette belongs to the main window, and shows only while that is the front window: Mac OS 9 put a
    // program's palettes away when another program's window came in front (here, a note of Stickies', or a
    // folder window). It is not closed, only not drawn, so it is back as it was when the main window is.
    if (topWindow() !== "main") return div();
    const collapsed = shared(key(this.name, "collapsed")) === true;
    return windoid(
      {
        id: this.name,
        title: this.title,
        narrow: this.zoomed,
        onZoom: () => this.zoom(),
        collapsed,
        onClose: () => {
          setShared(key(this.name, "hidden"), true);
          closeOverlay(this.id);
        },
        // With icons only the bar has no collapse box; a double-click on it rolls the palette up all the same.
        onCollapse: this.zoomed ? null : () => setShared(key(this.name, "collapsed"), !collapsed),
        onDouble: () => setShared(key(this.name, "collapsed"), !collapsed),
        grab: (bar) => floatHandle(bar, this.name, 1, 1, true),
      },
      v_flex().bg(C.black).children(this.stack(rows)),
    )
      .w(this.zoomed ? ZOOMED_WIDTH : this.width)
      .when(Boolean(this.replaces), (el) => el.opacity(0))
      // Its size is told to the window manager too, which keeps windows that are behind from showing over it.
      .on_size_change((s, cx) => {
        // Not while this showing is still unseen behind the one it replaces (a palette moved or zoomed).
        if (!this.replaces) makeRoom(this.name, floatSize(this.name), s);
        noteFloat(this.name, s);
        noteSize(this.name, s);
        // Laid out, and so drawn in this frame: in the next, it is shown and the one it replaces is gone.
        if (this.replaces && !this.swapping) {
          this.swapping = true;
          cx.timer.after(20, (cx) => this.swap(cx));
        }
      })
      // Only the title bar moves a palette: a press anywhere else stays here, so Herdr does not drag the window itself.
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      // A press that began on a button and is let go anywhere else in the palette (a drag given up).
      .on_mouse_up("left", (_e, cx) => {
        if (this.release?.()) cx.notify();
      });
  }

  // The rows as elements, with the black lines round the headings.
  stack(rows) {
    const rule = () => div().h(1).flex_none().bg(C.black);
    const out = [];
    rows.forEach((r, i) => {
      if (!(r instanceof Heading)) return out.push(r);
      if (i > 0 && !(rows[i - 1] instanceof Heading)) out.push(rule());
      out.push(r.el);
      if (i < rows.length - 1) out.push(rule());
    });
    return out;
  }
}
