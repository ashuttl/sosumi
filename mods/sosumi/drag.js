// Moving and resizing by hand, the way Mac OS 9 did it: drag the window by
// its title bar, or by the narrow frame down its sides and along its bottom,
// to move it; drag the grow box to size it. That is the only place a
// Platinum window sizes from: its edges and corners do not. An outline
// follows the pointer, and the window itself goes there when you let go.
// The palettes move the same way, by their title bars, and snap: let go near
// the main window, another palette or an edge of the screen, a palette goes
// against it (snap.js has the rule). The outline shows where, as it is dragged.
//
// The outline is Mac OS's: a line of alternating dots. For a move it is the
// window's rectangle. For a resize it also shows, as Mac OS 9's grow outline
// did, the line under the title bar and the grow box's square in the bottom
// right corner (only the square: its sides do not run on along the window).
//
// The window is not a floating thing. It is the part of the layout left
// over between four blocks of bare desktop (desk-left, desk-top, desk-right,
// desk-bottom), so moving it is resizing those four, and sizing it from
// the grow box is resizing the right and bottom ones.
//
// Two things a mod is not told, and how we get them:
//
// - Where the window is. The layout's saved sizes are not what layout()
//   returns after a drag, so we measure instead: the title bar reports its
//   width and the left edge its height (on_size_change), and a press on a
//   handle comes with that handle's place in Herdr's window. From those the
//   four desktop sizes follow.
//   Those measurements, and the pointer's place, come in real pixels, while
//   layout sizes and everything a mod draws are in the units Herdr's zoom
//   multiplies (at zoom 1.3, a layout "px" is 1.3 pixels). Everything here
//   works in layout units: what is measured is divided by the zoom as it
//   comes in.
// - Where the pointer goes during a drag. A mod only hears the pointer while
//   it is over the mod's own elements, and a drag soon leaves the handle. So
//   once a press has moved three px, we open a see-through overlay over the
//   whole of Herdr's window (the "drag" role, below): the pointer is then
//   always over it, and it follows the drag to the release.

import { div } from "gpui-kit";
import { props, run, settings, shared, setShared, openOverlay, closeOverlay } from "herdr";
import { icon, iconAndName, effect } from "./kit.js";
import { snap } from "./snap.js";
import { mainGoes, deskSay } from "./wm.js";

/** The desktop left around the window when it is zoomed to fill the screen: room for the palettes on the right. */
export const STANDARD = { left: 8, top: 8, right: 212, bottom: 30 }; // right: the palettes (PALETTE_WIDTH in palette.js, and 8)

const TOP = 22; // the window's title strip
const EDGE = 7; // its bottom strip, and its right edge: frame and shadow
const GROW = 21; // from the window's outline in to the grow box's far edges: the box lies over the frame's inner line, so the frame's other five px, the box, its dividing line
const MIN_W = 360;
const MIN_H = 220;
const IDS = { left: "desk-left", top: "desk-top", right: "desk-right", bottom: "desk-bottom" };

const zoom = () => Number(settings()?.zoom) || 1;

// Real pixels in, layout units out.
function point(p) {
  const z = zoom();
  return { x: p.x / z, y: p.y / z };
}

function box(b) {
  const z = zoom();
  return b ? { x: b.x / z, y: b.y / z, width: b.width / z, height: b.height / z } : null;
}

function viewport() {
  const v = window.viewport_size();
  const z = zoom();
  return { width: v.width / z, height: v.height / z };
}

// Shared by every copy of the mod. Sizes are kept as measured, in real pixels.
const size = { width: 0, body: 0, bar: 0, up: false }; // the title strip's width; the body's height; the menu bar's height; rolled up?
const floats = {}; // each palette's size, by name
const spots = {}; // each palette's top left as it was last opened, by name
let seen = null; // the four desktop sizes, as last worked out from the title bar
let press = null; // a press on a handle that may become a drag
/**
 * Floating windows that are not followed by an outline but by themselves: by name, what makes the copy of
 * the window to draw under the pointer ((cx) => a thing with render(cx)). Audion's face is one (audion.js).
 * While one is dragged "sosumi.<name>.dragging" is true, and the window itself draws nothing; let go, it is
 * the time of that, for the window to know a copy of itself at the old place from one at the new.
 */
export const liveDrags = {};
const HEIR = "sosumi.drag.heir"; // the name of the last heir of a live drag to have drawn itself (Drag, below)

export function noteWidth(width) {
  size.width = width;
}

/** A palette's size, as its root element reports it. */
export function noteFloat(name, s) {
  floats[name] = s;
}

/** A palette's size as last reported (real pixels: { width, height }), or nothing. */
export const floatSize = (name) => floats[name] ?? null;

/** Where a palette's top left is, in real pixels: said as it is opened (palette.js), since a mod is not told. */
export function noteSpot(name, at) {
  spots[name] = at;
}

/** Where that palette's top left was when it was last opened, or nothing. */
export const spotOf = (name) => spots[name] ?? null;

/** The menu bar's height: the desktop starts under it. */
export function noteBar(height) {
  size.bar = height;
}

export function noteBody(height) {
  size.body = height;
}

export function noteRolledUp(up) {
  size.up = up;
}

// In layout units.
const bar = () => (size.bar ? size.bar / zoom() : 20);
const windowWidth = () => size.width / zoom();
const windowHeight = () => TOP + (size.up ? 0 : size.body / zoom()) + EDGE;

/**
 * The four desktop sizes, worked out from a handle's place (`b`, in Herdr's
 * window) and which part of the window the handle is: each gives two sides
 * directly, and the window's measured size gives the others. All in layout
 * units. Null until the window has been measured.
 *   move    the title strip: its top left is the window's
 *   left    the left edge, which starts under the title strip
 *   right   the right edge (with the shadow), likewise
 *   bottom  the bottom strip: its bottom left is the window's
 *   grow    the grow box, inside the frame at the bottom right
 */
function padsFrom(part, b, view) {
  if (!b || !size.width) return null;
  const w = windowWidth();
  const h = windowHeight();
  const p = {};
  if (part === "move" || part === "left" || part === "bottom") p.left = b.x;
  if (part === "move") p.top = b.y - bar();
  if (part === "left" || part === "right") p.top = b.y - TOP - bar();
  if (part === "right") p.right = view.width - (b.x + b.width);
  if (part === "bottom") p.bottom = view.height - (b.y + b.height);
  // The frame's edge and shadow are beyond the grow box.
  if (part === "grow") {
    p.right = view.width - (b.x + b.width + EDGE);
    p.bottom = view.height - (b.y + b.height + EDGE);
  }
  if (p.left === undefined) p.left = view.width - p.right - w;
  if (p.right === undefined) p.right = view.width - p.left - w;
  if (p.top === undefined) p.top = view.height - bar() - p.bottom - h;
  if (p.bottom === undefined) p.bottom = view.height - bar() - p.top - h;
  return p;
}

/** The window's place as last seen under the pointer on its title bar, or null. */
export function currentPads() {
  return seen;
}

export function setPads(next, was = null) {
  const pads = {};
  for (const side of Object.keys(IDS)) pads[side] = Math.max(0, Math.round(next[side]));
  // By way of the window manager, which first cuts the windows behind this one for where it is going (wm.js).
  mainGoes({ pads }, () => {
    for (const [side, id] of Object.entries(IDS)) if (!was || Math.round(was[side]) !== pads[side]) run("layout.resize", { id, px: pads[side] });
    // The desktop is told where its strips will be, to draw its icons for there at once (desk.js).
    for (const side of Object.keys(IDS)) deskSay(side, pads[side]);
  });
}

// A press on a handle becomes a drag once it has moved three px: then the overlay takes over.
// The handle only hears the pointer while it is over the handle, so those three px have to be
// crossed on it. A title bar is long enough for that. A small mark is not (a note's grow mark
// is eight px, and a drag from it is out of it at once): `atOnce` starts the drag at the press.
// The overlay that follows the drag of `what` from the press at x, y (the Drag role, below).
function start(what, x, y) {
  // A window, a note or a palette taken hold of: the sound track's dragging sound, once (kit.js: effect).
  // Not for a press that may yet be a click (a note's bar), nor for an icon, the strip or the rectangle.
  if (["move", "grow", "float", "float-grow"].includes(what.kind) && !what.quiet) effect("wmov");
  const view = viewport();
  openOverlay({
    mod: "sosumi",
    kind: "window",
    frame: "none",
    width: 1,
    height: 1,
    at: { x: 0, y: 0 },
    props: { role: "drag", ...what, start: { x, y }, view: { w: view.width, h: view.height } },
  });
}

// The pointer has moved, at `e`, with a press waiting: once it is three px from where it went down, the
// drag begins. kind: only a press of that kind, or of any kind if none is given.
function moved(e, kind = null) {
  if (!press || (kind && press.kind !== kind)) return;
  // A press this old was let go somewhere we did not see.
  if (Date.now() - press.at > (press.wait ?? 8000)) {
    press = null;
    return;
  }
  const at = point(e.position);
  const dx = at.x - press.x;
  const dy = at.y - press.y;
  if (dx * dx + dy * dy < 9) return;
  const begun = press;
  press = null;
  start(begun.what, begun.x, begun.y);
}

/**
 * A press on the title bar of a window that is behind (main.js): the press brings the window forward, and
 * the same press, kept down and moved, drags it, as in Mac OS 9, where the first press on a window behind
 * was already a press on its title bar. name: the window's, as floatHandle knows it. e: the press. origin:
 * how far inside the window, in layout units, the pressed element's top left is. shadow: as floatHandle's.
 * Says whether the window's size is known, and so whether the press is now waiting to become a drag.
 *
 * The press is left waiting just as a press on the window's own title bar would have left it. What hears
 * the pointer move after it is whatever is under the pointer then: the piece that was pressed (heardBehind,
 * below), or the window itself once it has been opened in front, whose title bar listens for exactly this
 * kind of press (follow).
 */
export function pressBehind(name, e, origin, shadow) {
  const b = box(e.bounds);
  const f = floats[name];
  if (!b || !f || !e.position) return false;
  const z = zoom();
  const at = point(e.position);
  // (It waits two seconds, not eight: the window is opened again in front under the pointer, and should the
  // button be let go where nothing of ours hears it, a drag must not begin from the pointer's next move.)
  press = { kind: `float:${name}`, x: at.x, y: at.y, at: Date.now(), wait: 2000, what: { kind: "float", name, shadow, snaps: false, rect: { x: b.x - origin.x, y: b.y - origin.y, w: f.width / z, h: f.height / z } } };
  return true;
}

/** Makes `el` hear the rest of a press that pressBehind left waiting: the pointer moving, and the button let go. */
export function heardBehind(el) {
  return el
    .on_mouse_move((e) => moved(e))
    .on_mouse_up("left", () => {
      press = null;
    });
}

/**
 * Makes `el`, the whole of a floating window, hear the pointer move after a press on its title bar
 * (floatHandle's `name`), as the bar itself does. For a window whose bar is too low to count on: a note's
 * is nine px, and a pointer moved smartly down from it is in the note's paper before the bar has heard it
 * move at all, so that the drag never began.
 */
export function alsoMoves(el, name) {
  return el
    .on_mouse_move((e) => moved(e, `float:${name}`))
    .on_mouse_up("left", () => {
      if (press?.kind === `float:${name}`) press = null;
    });
}

// A drag begun at the press: when the handle heard the button go down, and when it heard it come up. A
// quick click is over before the overlay is there to hear its release; the handle hears that one, and the
// overlay reads it here (as the grip's does, below).
const onceHeard = { down: 0, up: 0 };

function follow(el, kind, begin, also, atOnce = false) {
  return el
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      const what = begin(e);
      const at = point(e.position);
      if (what && atOnce) {
        press = null;
        onceHeard.down = Date.now();
        start(what, at.x, at.y);
        return;
      }
      press = what ? { kind, x: at.x, y: at.y, at: Date.now(), what } : null;
    })
    .on_mouse_up("left", () => {
      press = null;
      if (atOnce) onceHeard.up = Date.now();
    })
    .on_mouse_move((e) => {
      also?.(e);
      moved(e, kind);
    });
}

/**
 * Makes `el` a handle on the window. part: "move" (the title strip), "left",
 * "right" or "bottom" (the frame's edges, which move the window too), or
 * "grow" (the grow box, which sizes it).
 */
export function handle(el, part) {
  return follow(
    el,
    part,
    (e) => {
      const pads = padsFrom(part, box(e.bounds), viewport());
      return pads ? { kind: part === "grow" ? "grow" : "move", pads } : null;
    },
    part === "move"
      ? (e) => {
          seen = padsFrom("move", box(e.bounds), viewport()) ?? seen;
        }
      : null,
  );
}

/**
 * Makes `el`, a floating window's title bar, the handle that window is moved
 * by. Its top left is the window's, less `inset` (a note's bar starts inside
 * its edge). shadow: how much of the window's measured size is shadow, which
 * the outline leaves out: a palette's one px, a note's none. snaps: it goes
 * against the main window, the palettes and the screen's edges when let go
 * near them, as a palette does (a window or a note does not).
 */
export function floatHandle(el, name, shadow = 1, inset = 1, snaps = false, atOnce = false) {
  return follow(
    el,
    `float:${name}`,
    (e) => {
      const b = box(e.bounds);
      const f = floats[name];
      if (!b || !f) return null;
      const z = zoom();
      const edge = shadow ? 0 : inset;
      return { kind: "float", name, shadow, snaps, quiet: atOnce, rect: { x: b.x - edge, y: b.y - edge, w: f.width / z, h: f.height / z } };
    },
    null,
    atOnce,
  );
}

/**
 * What a click does on a bar whose drag begins at the press (floatHandle's `atOnce`: a note's, nine px
 * tall, which the pointer can be flicked off before the bar hears it move): by the window's name. The drag's
 * overlay is there from the press and hears the release, so the bar itself never hears a click; a press
 * let go within three px of where it went down is one, and this is called. No outline shows until then.
 */
export const floatClick = {};

/**
 * Makes `el`, the mark in a floating window's bottom right corner, the handle
 * that window is sized by. The outline's top left stays put; the new size is
 * left in "sosumi.<name>.size" ({ w, h }, never less than `least`) for the
 * window to take up. edge: how far the window goes on beyond the mark, right
 * and down (a note's mark is in its very corner; a window's grow box has the
 * frame's edge and the shadow beyond it: seven px). windowed: it is a window
 * with a title bar and a grow box, and the outline is Mac OS 9's grow
 * outline, as the main window's is: without the shadow, and with the title
 * bar's line and the box's square.
 */
export function floatGrowHandle(el, name, least, edge = 0, windowed = false) {
  return follow(
    el,
    `float-grow:${name}`,
    (e) => {
      const b = box(e.bounds);
      const f = floats[name];
      if (!b || !f) return null;
      const z = zoom();
      const w = f.width / z;
      const h = f.height / z;
      return { kind: "float-grow", name, least, windowed, rect: { x: b.x + b.width + edge - w, y: b.y + b.height + edge - h, w, h } };
    },
    null,
    true, // the mark is too small to cross three px on
  );
}

/**
 * What the Control Strip does when a press on its tab is over (strip.js sets `done`): it is called with
 * { click: true } when the pointer was let go without having moved three px, with { x } (where the tab's
 * left edge was dragged to, in layout units) when it had, and with nothing when the press was given up.
 */
export const stripDrag = { done: null };

/**
 * Makes `el`, the Control Strip's tab, the handle the strip is made shorter or longer by. begin: called at
 * the press, gives { tab, least, most }: where the tab's left edge is, and the least and most it may be
 * dragged to (layout units), or nothing. The outline is there from the press, as Mac OS 9's was, so the
 * overlay is opened at once and hears the release too: a click is a press let go where it went down.
 */
export function stripHandle(el, begin) {
  return follow(
    el,
    "strip",
    (e) => {
      const strip = begin(e);
      return strip ? { kind: "strip", strip } : null;
    },
    null,
    true,
  );
}

/**
 * Makes `el`, a desktop icon with its name under it, something to drag to
 * another place on the desktop. it: { key, name, icon }. The icon's own
 * 32 px square is at the element's top middle.
 */
export function iconHandle(el, it, group = null) {
  return follow(el, `icon:${it.key}`, (e) => {
    run("sosumi.finder-desk"); // a press on an icon is a press on the Finder's desktop (desk.js)
    const b = box(e.bounds);
    if (!b) return null;
    // group: told of the press, it gives the other selected icons that go with this one, each
    // { key, name, icon, alias, dx, dy }: how far its square is from this one's (desk.js).
    const others = group?.(e) ?? [];
    return { kind: "icon", key: it.key, name: it.name, icon: it.icon, alias: it.alias === true, others, rect: { x: b.x + (b.width - ICON) / 2, y: b.y, w: ICON, h: ICON } };
  });
}

/**
 * The selection rectangle of the desktop. goes: what is told where it is as it is dragged ((rect, shift):
 * { x, y, w, h } on the screen in layout units; null when the button comes up), which desk.js sets, and
 * which draws it and selects by it: the rectangle is drawn by the desktop's own blocks, so that it is
 * behind the windows as the Finder's was. ended: when the last one was let go.
 */
export const marquee = { goes: null, ended: 0 };

/** Makes `el`, a block of bare desktop, somewhere a selection rectangle is dragged out from. */
export function marqueeHandle(el) {
  return follow(el, "marquee", (e) => ({ kind: "marquee", shift: e.modifiers?.shift === true }));
}

/**
 * Makes `el`, an icon in a folder's window with its name under it, something to drag to another place in
 * that window, as the Finder let any icon be put where one liked. it: { name, icon }. where: () => { store:
 * the shared value its place is kept in, home: where its 32 px square is now in what the window holds,
 * within: { x0, y0, x1, y1 } the least and most that place may be (the part of it that shows) }. The icon
 * itself follows, seen through, as on the desktop; let go, its place is left in `store` as { x, y }.
 */
export function folderIconHandle(el, it, where) {
  return follow(el, `folder-icon:${it.name}`, (e) => {
    const b = box(e.bounds);
    const w = where();
    if (!b || !w) return null;
    return { kind: "folder-icon", key: w.store, name: it.name, icon: it.icon, rect: { x: b.x + (b.width - ICON) / 2, y: b.y, w: ICON, h: ICON }, home: w.home, within: w.within };
  });
}

/**
 * The grip beside the application menu, while the button is down on it: { d, at }, d how far the grip
 * stands from where it is with the name whole (0) towards where it is with the name shut away (the whole
 * of `travel`), at when that was last said. Nothing otherwise. The menu bar draws the name in what room
 * that leaves (menubar.js); what is said long ago is not gone by, in case a drag ended unseen.
 */
export const GRIP = "sosumi.application.grip";
// Measured, all of it (reference/infinite-mac/appmenu-grip-*.png, NOTES.md "The application menu's grip"):
// the grip stays put until the pointer is over three px from where it went down, and then is as far from
// its place as the pointer is from the press, within its two ends; with the pointer 60 px or more under the
// menu bar it goes back to where it was, and letting go there changes nothing. Letting go anywhere else
// shuts the name away if it was showing and shows it if it was shut, however far the grip had been taken.
const GRIP_SLACK = 3;
const GRIP_BELOW = 60;
// When the grip was last pressed, and when the button was last let go on the grip itself: a quick click is
// over before the overlay is there to hear its release (tried: the grip then stood pressed for four seconds).
const gripHeard = { down: 0, up: 0 };

/**
 * Makes `el`, that grip, something to press and to drag. what: () => { travel: how far it goes between the
 * name whole and the name shut away, shut: whether the name is shut away now }. The see-through overlay is
 * up from the press, since the grip is six px wide: it draws the grip pressed, says in GRIP where the
 * pointer has taken it, and at the release sets "sosumi.application.compact". A release that the grip itself
 * hears, the overlay not being up yet, is passed on to it (gripHeard).
 */
export function gripHandle(el, what) {
  return follow(
    el,
    "grip",
    (e) => {
      const b = box(e.bounds);
      const w = what();
      gripHeard.down = Date.now();
      return b ? { kind: "grip", travel: w.travel, shut: w.shut === true, rect: { x: b.x, y: b.y, w: b.width, h: b.height } } : null;
    },
    null,
    true,
  ).on_mouse_up("left", () => {
    gripHeard.up = Date.now();
  });
}

const ICON = 32;
/** A desktop icon stands in the middle of a column this wide, so its name has room. */
export const ICON_COLUMN = 96;
/** What a name on the desktop is written on: the desktop lightened, white at seven parts in ten. */
export const NAME_GROUND = "#ffffffb3";

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const STRIP_RING = 25; // the Control Strip's outline while its tab is dragged: the strip's 24 px and the row over it

// One line of an outline, one unit thick: alternating black and white dots,
// so it shows on light and dark alike. (Mac OS inverted what was under the
// line; a mod cannot.) Drawn from 300-unit strips of pixel art laid end to
// end and cut off at the line's length (icons/dots-h.svg, dots-v.svg).
const STRIP = 300;

function dotted(x, y, w, h) {
  const across = h <= 1;
  const length = Math.max(1, across ? w : h);
  const strips = [];
  for (let i = 0; i < Math.ceil(length / STRIP); i++) strips.push(across ? icon("dots-h", STRIP, 1) : icon("dots-v", 1, STRIP));
  let el = div().absolute().left(x).top(y).flex().overflow_hidden();
  el = across ? el.w(length).h(1) : el.flex_col().w(1).h(length);
  return el.children(strips);
}

/** A rectangle's outline, as four dotted lines. */
export function dottedRect(x, y, w, h) {
  return [dotted(x, y, w, 1), dotted(x, y + h - 1, w, 1), dotted(x, y + 1, 1, h - 2), dotted(x + w - 1, y + 1, 1, h - 2)];
}

/**
 * The see-through overlay that follows a drag. props { kind, start, view }
 * and, for the window (kind "move" or "grow"), pads (its four desktop
 * sizes); for a floating window, name and rect (kind "float": moved; kind
 * "float-grow": sized from its bottom right corner); for a desktop icon
 * (kind "icon"), key, name, icon and rect; for an icon in a folder's window
 * (kind "folder-icon"), those and home and within (folderIconHandle); for the
 * Control Strip's tab (kind "strip"), strip (stripHandle); all in layout units.
 *
 * An icon is not followed by an outline: Mac OS 9 dragged the icon itself,
 * seen through, and so do we. Its new place is kept as how far its square
 * is from the right and the top of the screen ("sosumi.desk.at.<key>"),
 * so it stays by its corner when Herdr's window changes size; desk.js draws
 * it there.
 */
export default class Drag {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.kind = p.kind;
    this.start = p.start ?? { x: 0, y: 0 };
    this.from = p.pads ?? { ...STANDARD };
    this.name = p.name ?? null;
    this.shadow = p.shadow ?? 1;
    this.snaps = p.snaps === true;
    this.quiet = p.quiet === true; // begun at the press (floatHandle): nothing shows, and nothing moves, until it has gone three px
    this.windowed = p.windowed === true; // a window sized from its grow box: the outline is the grow outline
    this.near = []; // what a palette snaps to, as render last saw it
    this.least = p.least ?? { w: 40, h: 30 };
    this.key = p.key ?? null;
    this.icon = p.icon ?? null;
    this.alias = p.alias === true;
    this.others = p.others ?? []; // the other selected icons dragged with this one
    this.shift = p.shift === true; // a selection rectangle begun with Shift down
    this.rect = p.rect ?? { x: 0, y: 0, w: 1, h: 1 };
    this.home = p.home ?? { x: 0, y: 0 };
    this.within = p.within ?? { x0: 0, y0: 0, x1: 0, y1: 0 };
    this.view = p.view ?? { w: 800, h: 600 };
    this.pos = p.pos ?? { ...this.start };
    this.heard = Date.now();
    this.done = false;
    this.strip = p.strip ?? { tab: 0, least: 0, most: 0 }; // the Control Strip's tab (stripHandle)
    this.far = 0; // the furthest the pointer has been from where it went down
    this.drew = 0; // when a move last had it drawn again
    this.held = { with: 0, without: 0, doubted: false }; // what the moves have said of the button (letGo)
    // A window that follows the pointer itself, and no outline.
    this.live = null;
    if (this.kind === "float" && liveDrags[this.name]) {
      this.live = liveDrags[this.name](cx);
      // Herdr puts the overlay opened last on top, and the window manager opens overlays while this one is
      // up: as the drag begins, every window the dragged one was covering is cut again without it, and
      // opened again. Those then lay over this overlay, so the face went behind them, and stood still
      // while the pointer was over them, since they heard it and this did not (Andrew, 25 Nov: "it goes
      // behind a Sticky"). So each time the window manager has opened anything ("sosumi.wm.opened"), this
      // overlay opens an heir, the same drag from where the pointer is now, which is then the last opened;
      // and when the heir has drawn itself, this one goes.
      this.asked = p; // what this overlay was opened with, for its heir
      this.heir = p.heir ?? null; // an heir's own name, which it says when it has drawn
      this.flip = undefined; // when the window manager last opened anything, as render saw it
      this.raise = false; // it has opened something since: an heir is wanted
      this.handed = null; // the heir opened, and when
      this.drawn = 0;
      if (!this.heir) setShared(`sosumi.${this.name}.dragging`, true);
      cx.timer.every(40, () => {
        // Let go, it stays a moment more, over the window as it opens at its new place, so that nothing blinks.
        if (this.closeAt && Date.now() >= this.closeAt) return closeOverlay(this.id);
        if (this.closeAt) return;
        // Let go in another overlay of this drag (the one before, or the heir): this one has nothing to do.
        if (shared(`sosumi.${this.name}.dragging`) !== true) return closeOverlay(this.id);
        if (this.heir && this.drawn && Date.now() - this.drawn >= 40) {
          setShared(HEIR, this.heir);
          this.heir = null;
        }
        if (this.handed) {
          if (shared(HEIR) === this.handed.heir || Date.now() - this.handed.at > 500) closeOverlay(this.id);
          return;
        }
        if (this.raise && !this.done) {
          this.raise = false;
          this.handed = { heir: `${this.id}-${Date.now()}`, at: Date.now() };
          const { overlay: _mine, ...asked } = this.asked;
          openOverlay({ mod: "sosumi", kind: "window", frame: "none", width: 1, height: 1, at: { x: 0, y: 0 }, props: { ...asked, pos: this.pos, heir: this.handed.heir } });
        }
      });
    }
    // If the pointer goes quiet, the button was let go where we could not see it: give up, change nothing.
    // (The grip's press is a click unless it is let go far under the bar, so a release not seen counts.)
    cx.timer.every(1000, () => {
      if (Date.now() - this.heard > 4000) this.finish(this.kind === "grip");
    });
    this.travel = p.travel ?? 0;
    this.shut = p.shut === true;
    this.said = null; // what GRIP was last told, and when
    if (this.kind === "grip") {
      cx.timer.every(40, () => {
        if (gripHeard.up >= gripHeard.down) this.finish(true);
      });
    }
    // A note's bar (floatHandle, begun at the press): the bar itself heard the button come up, so it was a click.
    if (this.quiet) {
      cx.timer.every(40, () => {
        if (onceHeard.up >= onceHeard.down) this.finish(true);
      });
    }
  }

  // The application menu's grip: where the pointer has it (d, as GRIP's), and whether the pointer is too
  // far under the menu bar for the press to count.
  gripAt() {
    const base = this.shut ? this.travel : 0;
    const dx = Math.round(this.pos.x - this.start.x);
    const out = this.pos.y >= this.rect.y + this.rect.h + 2 + GRIP_BELOW; // the bar ends two px under the grip: its shade and its black line
    return { d: out || Math.abs(dx) <= GRIP_SLACK ? base : clamp(base + dx, 0, this.travel), base, out };
  }

  // The pointer has moved with the grip held. (A move's pressed_button cannot say whether it still is:
  // tried, about two moves in three of a drag come without one.)
  gripMoved() {
    const { d } = this.gripAt();
    const now = Date.now();
    if (this.said && this.said.d === d && now - this.said.at < 1000) return;
    this.said = { d, at: now };
    setShared(GRIP, this.said);
  }

  // Where the drag would put the window, as the four desktop sizes.
  target() {
    const f = this.from;
    const dx = this.pos.x - this.start.x;
    const dy = this.pos.y - this.start.y;
    if (this.kind === "move") {
      // A move keeps the size, so it stops at the edges of the screen.
      const mx = clamp(dx, -f.left, f.right);
      const my = clamp(dy, -f.top, f.bottom);
      return { left: f.left + mx, right: f.right - mx, top: f.top + my, bottom: f.bottom - my };
    }
    // The grow box moves the right and bottom sides; the window keeps a least size.
    return {
      ...f,
      right: clamp(f.right - dx, 0, this.view.w - f.left - MIN_W),
      bottom: clamp(f.bottom - dy, 0, this.view.h - bar() - f.top - MIN_H),
    };
  }

  // What a palette snaps to: the main window and the other palettes that are showing, each the whole of
  // it as measured, shadow and all. The main window is what lies between the four strips of desktop, which
  // desk.js measures. Read here, in render, where shared values are current; spot() uses what was read.
  neighbours() {
    const z = zoom();
    const out = [];
    const [left, top, right, bottom] = ["left", "top", "right", "bottom"].map((side) => shared(`sosumi.desk.${side}`));
    if ([left, top, right, bottom].every((v) => typeof v === "number")) {
      const y = bar() + top;
      out.push({ x: left, y, w: this.view.w - left - right, h: size.up ? TOP + EDGE : this.view.h - bottom - y });
    }
    for (const [name, at] of Object.entries(spots)) {
      const f = floats[name];
      if (name === this.name || !at || !f || !shared(`sosumi.${name}.open`)) continue;
      out.push({ x: at.x / z, y: at.y / z, w: f.width / z, h: f.height / z });
    }
    return out;
  }

  // Where the drag would put a floating window: its top left, under the menu bar. It may go off the left of
  // the screen, as a Mac OS window could, so long as 48 real px of it still show (which is what Herdr itself
  // keeps of an overlay), and off the right and the foot so long as its corner does. A palette goes against
  // what it is let go near (snap.js).
  spot() {
    const r = this.rect;
    const left = Math.min(0, 48 / zoom() - r.w);
    let at = { x: r.x + this.pos.x - this.start.x, y: r.y + this.pos.y - this.start.y };
    if (this.snaps) at = snap({ ...at, w: r.w, h: r.h }, this.near, { left: 0, top: bar(), right: this.view.w, bottom: this.view.h });
    // On whole Mac OS pixels: the pointer reports fractions, and a window left on one draws its type half a pixel off.
    return {
      x: Math.round(clamp(at.x, left, this.view.w - 24)),
      y: Math.round(clamp(at.y, bar(), this.view.h - 14)),
    };
  }

  // The size the drag would give a floating window, from its corner: whole px, and no less than its least.
  grown() {
    const r = this.rect;
    return {
      w: Math.round(clamp(r.w + this.pos.x - this.start.x, this.least.w, this.view.w - r.x)),
      h: Math.round(clamp(r.h + this.pos.y - this.start.y, this.least.h, this.view.h - r.y)),
    };
  }

  // Where the drag would put an icon's square: anywhere on the desktop, its name still on the screen.
  // (o: one of the other icons dragged with it, which keeps its distance from this one.)
  iconSpot(o = null) {
    const r = this.rect;
    return {
      x: Math.round(clamp(r.x + (o?.dx ?? 0) + this.pos.x - this.start.x, 0, this.view.w - ICON)),
      y: Math.round(clamp(r.y + (o?.dy ?? 0) + this.pos.y - this.start.y, bar(), this.view.h - ICON - 13)),
    };
  }

  // The selection rectangle: from where the button went down to the pointer, kept on the screen and
  // under the menu bar.
  band() {
    const edge = (v, lo, hi) => Math.round(clamp(v, lo, hi));
    const [x0, x1] = [edge(this.start.x, 0, this.view.w), edge(this.pos.x, 0, this.view.w)];
    const [y0, y1] = [edge(this.start.y, bar(), this.view.h), edge(this.pos.y, bar(), this.view.h)];
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
  }

  // Where the drag would put an icon in its folder's window: its square's place in what the window holds,
  // kept in the part of it that shows.
  folderSpot() {
    const w = this.within;
    return {
      x: Math.round(clamp(this.home.x + this.pos.x - this.start.x, w.x0, w.x1)),
      y: Math.round(clamp(this.home.y + this.pos.y - this.start.y, w.y0, w.y1)),
    };
  }

  // Has the button come up where nothing of ours heard it? (Let go outside Herdr's window, or over an
  // overlay opened since: the drag then went on following a pointer with no button down, until a press
  // ended it. Andrew, 25 Nov: "Audion can get stuck in drag state".) A move says which button is down
  // (`pressed_button`): seen in the log, every move of a drag said "left", the ones Herdr sends after each
  // frame too, and the first move after the release said none. It was once seen otherwise (gripMoved,
  // above: two moves in three of a drag without one), so it is believed only while it has held: once
  // three moves have said the button is down and none has said it is not, two moves running without one
  // are the button let go. The window then goes where the pointer last was with the button down.
  letGo(e) {
    const h = this.held;
    if (this.kind === "grip" || this.done) return false;
    if (e?.pressed_button === "left") {
      if (h.without) h.doubted = true; // one without, then one with: it cannot be gone by
      h.without = 0;
      h.with += 1;
      return false;
    }
    if (h.doubted || h.with < 3) {
      h.doubted = true;
      return false;
    }
    h.without += 1;
    return h.without >= 2;
  }

  // The pointer is at `e`'s place.
  at(e) {
    if (!e?.position) return;
    this.pos = point(e.position);
    this.far = Math.max(this.far, Math.hypot(this.pos.x - this.start.x, this.pos.y - this.start.y));
  }

  // Where the drag would put the left edge of the Control Strip's tab: it follows the pointer, no further
  // than the strip shut and the strip at its full length.
  tabSpot() {
    return Math.round(clamp(this.strip.tab + this.pos.x - this.start.x, this.strip.least, this.strip.most));
  }

  finish(apply) {
    if (this.done) return;
    this.done = true;
    if (apply && ["move", "grow", "float", "float-grow"].includes(this.kind) && !(this.quiet && this.far < 3)) effect("wmvr");
    if (this.kind === "strip") {
      stripDrag.done?.(!apply ? null : this.far < 3 ? { click: true } : { x: this.tabSpot() });
      closeOverlay(this.id);
      return;
    }
    if (this.kind === "grip") {
      if (apply && !this.gripAt().out) setShared("sosumi.application.compact", !this.shut);
      setShared(GRIP, null);
      return closeOverlay(this.id);
    }
    if (this.kind === "marquee") {
      marquee.ended = Date.now();
      marquee.goes?.(null);
    } else if (apply && this.kind === "folder-icon") setShared(this.key, this.folderSpot());
    else if (apply && this.kind === "icon") {
      for (const o of [null, ...this.others]) {
        const at = this.iconSpot(o);
        setShared(`sosumi.desk.at.${(o ?? this).key}`, { r: this.view.w - at.x - ICON, t: at.y });
      }
    } else if (apply && this.kind === "float" && this.quiet && this.far < 3) floatClick[this.name]?.();
    else if (apply && this.kind === "float") {
      // Herdr places windows in real pixels. The menu bar's copy of the mod reopens the palette there.
      const z = zoom();
      const at = this.spot();
      setShared(`sosumi.${this.name}.at`, { x: at.x * z, y: at.y * z });
      run(`sosumi.move-${this.name}`);
    } else if (apply && this.kind === "float-grow") {
      setShared(`sosumi.${this.name}.size`, this.grown());
    } else if (apply) setPads(this.target(), this.from);
    if (this.live) {
      setShared(`sosumi.${this.name}.dragging`, Date.now());
      this.closeAt = Date.now() + (apply ? 250 : 0);
      return;
    }
    closeOverlay(this.id);
  }

  render(cx) {
    const root = div()
      .id("drag")
      .relative()
      .w(this.view.w)
      .h(this.view.h)
      .on_mouse_move((e, cx) => {
        if (this.letGo(e)) return this.finish(true);
        if (this.held.without) return; // perhaps let go: it stays where it was until the next move says
        const was = this.pos;
        this.at(e);
        this.heard = Date.now();
        // While a button is down Herdr sends the pointer's place again about sixty times a second, moved or
        // not (seen in the log, 25 Nov): a move that moved nothing does not have the drag drawn again.
        // (Twice a second all the same, so that a drag held still goes on being heard: the timer in init gives
        // up on one that has gone quiet.)
        if (this.pos.x === was.x && this.pos.y === was.y && this.kind !== "grip" && Date.now() - this.drew < 500) return;
        this.drew = Date.now();
        if (this.kind === "grip") this.gripMoved();
        if (this.kind === "marquee" && !this.done) marquee.goes?.(this.band(), this.shift);
        cx.notify();
      })
      // The button comes up where the release says it does, which is not always where the pointer was last
      // heard to move (seen with two things moving the one pointer: bin/pointer, and a hand on the mouse).
      .on_mouse_up("left", (e) => {
        this.at(e);
        this.finish(true);
      })
      // A fresh press means the release was missed: stop, change nothing.
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.finish(false);
      })
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        this.finish(false);
      });
    // The grip, pressed, over the menu bar's own: from the bar's top line (one above the grip) to its shade.
    if (this.kind === "grip") {
      const g = this.gripAt();
      if (g.out) return root; // too far under the bar: it is back where it was, and looks let go (measured)
      return root.child(
        div()
          .absolute()
          .left(this.rect.x + g.d - g.base)
          .top(this.rect.y - 1)
          .child(icon("grip-down", 6, 19)),
      );
    }
    if (this.kind === "marquee") return root; // drawn by the desktop itself (marquee, above)
    if (this.kind === "icon" || this.kind === "folder-icon") {
      const desk = this.kind === "icon";
      const to = desk ? null : this.folderSpot();
      const ghost = (it, at) =>
        div()
          .absolute()
          .left(at.x - (ICON_COLUMN - ICON) / 2)
          .top(at.y)
          .w(ICON_COLUMN)
          .flex()
          .justify_center()
          .opacity(0.5)
          .child(iconAndName({ name: it.name, icon: it.icon, alias: it.alias }, false, desk ? NAME_GROUND : undefined));
      const at = desk ? this.iconSpot() : { x: this.rect.x + to.x - this.home.x, y: this.rect.y + to.y - this.home.y };
      return root.child(ghost(this, at)).children(desk ? this.others.map((o) => ghost(o, this.iconSpot(o))) : []);
    }
    if (this.kind === "strip") {
      // The strip's outline, two px thick, from the screen's left edge to the tab, which is where the pointer
      // has it (reference/infinite-mac/strip-drag.png): the row over the strip and the strip's own top line,
      // its left line, its foot, and the tab's shape (the "strip-tab-ring" art). The two rows at the top are
      // a px out of step, so that their dots lie as a chequer.
      const at = this.tabSpot();
      const top = this.view.h - STRIP_RING;
      return root.children([
        dotted(0, top, at, 1),
        dotted(-1, top + 1, at + 1, 1),
        dotted(0, top + 2, 1, STRIP_RING - 3),
        dotted(-1, top + STRIP_RING - 1, at + 1, 1),
        div().absolute().left(at).top(top).child(icon("strip-tab-ring", 18, STRIP_RING)),
      ]);
    }
    let x, y, w, h;
    if (this.live) {
      const flip = shared("sosumi.wm.opened") ?? 0;
      if (this.flip !== undefined && flip !== this.flip) this.raise = true;
      this.flip = flip;
      this.drawn ||= Date.now();
      const at = this.spot();
      return root.child(div().absolute().left(at.x).top(at.y).child(this.live.render(cx)));
    }
    if (this.kind === "float" && this.quiet && this.far < 3) return root; // a press that may yet be a click
    if (this.kind === "float") {
      if (this.snaps) this.near = this.neighbours();
      ({ x, y } = this.spot());
      w = this.rect.w - this.shadow; // less the shadow column and row
      h = this.rect.h - this.shadow;
    } else if (this.kind === "float-grow") {
      ({ x, y } = this.rect);
      ({ w, h } = this.grown());
      // A window's size is told with its column and row of shadow, which the outline leaves out.
      if (this.windowed) {
        w -= 1;
        h -= 1;
      }
    } else {
      const t = this.target();
      x = t.left;
      y = bar() + t.top;
      w = this.view.w - t.left - t.right - 1;
      h = this.view.h - bar() - t.top - t.bottom - 1;
    }
    return root
      .children(dottedRect(x, y, Math.max(2, w), Math.max(2, h)))
      // A resize also shows the title bar's line and the grow box: a square in the bottom right corner, its two inner sides drawn.
      .when((this.kind === "grow" || this.windowed) && w > GROW + 2 && h > TOP + GROW + 2, (el) =>
        el.children([dotted(x + 1, y + TOP - 1, w - 2, 1), dotted(x + w - GROW, y + h - GROW, 1, GROW - 1), dotted(x + w - GROW + 1, y + h - GROW, GROW - 2, 1)]),
      );
  }
}
