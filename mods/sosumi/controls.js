// Platinum's controls, to Mac OS 9's pixels: the push button, and the list
// box with its scroll bar. Measured from the Appearance control panel's
// Desktop tab in a Mac OS 9 screenshot (reference/appearance-desktop-2x.png,
// kept with the fonts' sources).

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { rowTall, C, charcoal, geneva, icon, cell, rest, clear, line, textWidth, own, zoom, openMenu, variation, shade, BEHIND, effect, smartScrolling } from "./kit.js";

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

// ---- the push button
//
// 20 px tall, with rounded corners: a black outline whose corner pixels are
// softened, then a bevel two px deep. From the top its rows are the outline,
// a row of mid gray, a row of white, fourteen of face between a white line
// down the left and two of shade down the right, then shade, dark, outline.
// The name is in Charcoal, centred, its line starting two px down.

const SOFT = "#222222"; // the outline where it turns a corner
const DIM = "#888888"; // the outline of a button that cannot be pressed

/**
 * A push button. o: { width (else the name's, plus six px each side),
 * disabled, onClick }. Disabled, it is flat and gray, as Mac OS 9 drew a
 * control that had nothing to do, and takes no press.
 */
export function pushButton(id, label, o = {}) {
  const w = o.width ?? textWidth(label) + 12;
  const name = charcoal(div()).absolute().top(2).left(0).w(w).flex().justify_center().child(label);
  const box = div().relative().flex_none().w(w).h(20);
  if (o.disabled) {
    const flat = v_flex()
      .size_full()
      .child(line(clear(2), rest(DIM), clear(2)))
      .child(line(clear(1), cell(1, DIM), rest(C.g2), cell(1, DIM), clear(1)))
      .child(div().flex().h(16).flex_none().child(cell(1, DIM)).child(rest(C.g2)).child(cell(1, DIM)))
      .child(line(clear(1), cell(1, DIM), rest(C.g2), cell(1, DIM), clear(1)))
      .child(line(clear(2), rest(DIM), clear(2)));
    return box.child(flat).child(name.text_color(C.g7));
  }
  const k = C.black;
  const face = v_flex()
    .size_full()
    .child(line(clear(2), cell(1, SOFT), rest(k), cell(1, SOFT), clear(2)))
    .child(line(clear(1), cell(1, k), cell(1, C.g4), rest(C.g2), cell(1, C.g4), cell(1, k), clear(1)))
    .child(line(cell(1, SOFT), cell(1, C.g4), rest(C.white), cell(1, C.g2), cell(1, C.g4), cell(1, SOFT)))
    .child(line(cell(1, k), cell(1, C.g2), cell(2, C.white), rest(C.g2), cell(1, C.g5), cell(1, C.g7), cell(1, k)))
    .child(div().flex().h(12).flex_none().child(cell(1, k)).child(cell(1, C.g2)).child(cell(1, C.white)).child(rest(C.g2)).child(cell(1, C.g5)).child(cell(1, C.g7)).child(cell(1, k)))
    .child(line(cell(1, k), cell(1, C.g2), cell(1, C.white), rest(C.g2), cell(2, C.g5), cell(1, C.g7), cell(1, k)))
    .child(line(cell(1, SOFT), cell(1, C.g4), cell(1, C.g2), rest(C.g5), cell(2, C.g7), cell(1, SOFT)))
    .child(line(clear(1), cell(1, k), cell(1, C.g4), rest(C.g7), cell(1, k), clear(1)))
    .child(line(clear(2), cell(1, SOFT), rest(k), cell(1, SOFT), clear(2)));
  // It darkens while it is pressed.
  const press = own(
    div()
      .id(id)
      .absolute()
      .top(1)
      .left(1)
      .right(1)
      .bottom(1)
      .active((s) => s.bg("#00000055")),
  )
    .on_mouse_down("left", () => effect("btnp"))
    .on_click((e, cx) => {
      effect("btnr");
      o.onClick?.(e, cx);
    });
  return box.child(face).child(name.text_color(C.black)).child(press);
}

// ---- the pop-up menu button
//
// 20 px tall and rounded as a push button is: what is chosen now, in
// Charcoal, with its swatch before it if it is a colour, and at the right,
// behind a dividing line, a raised part with two arrows. A press brings up
// its menu over it: as wide as the button less that raised part, and placed
// so that the item chosen now lies on the button. Measured from the
// Appearance control panel's Appearance tab (reference/appearance-tab-2x.png,
// appearance-highlight-menu-2x.png). Not drawn: the raised part darkened
// while the menu is up.

const POPUP = { left: 6, right: 26, arrows: 20, row: 16 };

/**
 * A pop-up menu button. o: { width, items: [{ label, swatch, act }], at: the
 * index of the one chosen now, shown: { label, swatch } to say instead,
 * behind: it is in a window that is behind another, where it is flat and
 * gray and takes no press (measured: reference/windows-behind-2x.png) }. Choosing an item does its `act` (kit.js
 * perform); the button shows whatever `at` says the next time it is drawn.
 */
export function popupButton(id, o) {
  const w = o.width;
  // What the button says: the item chosen now, or `shown` when what is chosen is none of the items.
  const now = o.shown ?? o.items[o.at] ?? o.items[0];
  const off = o.behind === true;
  const middle = v_flex()
    .absolute()
    .top(0)
    .left(POPUP.left)
    .w(w - POPUP.left - POPUP.right)
    .h(20)
    .child(div().h(1).flex_none().bg(off ? DIM : C.black))
    .child(div().h(1).flex_none().bg(off ? C.g2 : C.white))
    .child(div().h(16).flex_none().bg(C.g2))
    .child(div().h(1).flex_none().bg(off ? C.g2 : C.g5))
    .child(div().h(1).flex_none().bg(off ? DIM : C.black));
  let box = div()
    .relative()
    .flex_none()
    .w(w)
    .h(20)
    .text_color(off ? BEHIND.text : C.black)
    .child(div().absolute().top(0).left(0).child(icon(off ? "popup-left-off" : "popup-left", POPUP.left, 20)))
    .child(middle)
    .child(div().absolute().top(0).right(0).child(icon(off ? "popup-right-off" : "popup-right", POPUP.right, 20)));
  if (now?.swatch) box = box.child(div().absolute().left(6).top(4).w(21).h(12).border(1).border_color(C.black).bg(now.swatch));
  box = box.child(
    charcoal(div())
      .absolute()
      .left(now?.swatch ? 29 : 6)
      .top(2)
      .w(w - POPUP.right - (now?.swatch ? 31 : 8))
      .truncate()
      .child(now?.label ?? ""),
  );
  const press = div()
    .id(id)
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      effect("popp");
      if (e.bounds) openPopup(o, { x: e.bounds.x, y: e.bounds.y });
    });
  return off ? box : box.child(press);
}

/** Brings up a pop-up menu button's menu. o as popupButton; at: the button's top left, in real pixels. */
export function openPopup(o, at) {
  const items = o.items.map((it, i) => ({ label: it.label, swatch: it.swatch, checked: i === o.at, shortcut: null, act: it.act }));
  // The item chosen now lies on the button: the menu's outline is one px, and so is the button's.
  openMenu(items, { x: at.x, y: at.y - Math.max(0, o.at) * POPUP.row * zoom() }, { width: o.menuWidth ?? o.width - POPUP.arrows }); // menuWidth: for names with a mark before them that the button's room cuts short
}

// ---- the checkbox and the radio button
//
// Each is 12 px, with its name in Charcoal starting five px after it, the name's capitals a px below
// its top. A checked box's mark runs two px past its right side. One that cannot be changed is a flat
// gray box and its name is gray. Measured from the Clock Options box and the Date & Time control panel
// (reference/clock-options-2x.png, date-time-2x.png); a dimmed radio button is not in them, and is the
// plain one at half strength.

function marked(id, art, wide, label, o) {
  // In a window that is behind another it is as it is, only pale, and takes no press (a capture of one
  // behind shows gray outlines and gray names: reference/date-time-formats-2x.png, not a clean one to read).
  const off = o.disabled === true;
  const pale = o.behind === true || (off && art.startsWith("radio"));
  let el = div()
    .id(id)
    .relative()
    .flex_none()
    .h(12)
    .w(17 + textWidth(label))
    .child(icon(art, wide, 12).absolute().left(0).top(0).when(pale, (i) => i.opacity(0.5)))
    .child(charcoal(div()).absolute().left(17).top(-2).whitespace_nowrap().text_color(off || o.behind ? C.g7 : C.black).child(label));
  if (!off && !o.behind)
    el = own(el)
      .on_mouse_down("left", () => effect(art.startsWith("radio") ? "radp" : "chkp"))
      .on_click((e, cx) => {
        effect(art.startsWith("radio") ? "radr" : "chkr");
        o.onClick?.(e, cx);
      });
  return el;
}

/** A checkbox with its name. o: { on, disabled, behind, onClick }. */
export function checkbox(id, label, o = {}) {
  return marked(id, o.disabled ? "checkbox-dim" : o.on ? "checkbox-on" : "checkbox-off", o.on && !o.disabled ? 14 : 12, label, o);
}

/** A radio button with its name. o: { on, disabled, onClick }. */
export function radio(id, label, o = {}) {
  return marked(id, o.on ? "radio-on" : "radio-off", 12, label, o);
}

// ---- the group box
//
// A line etched round a group of controls, its title in Charcoal set into the top line: a gray line
// (#888888) with a white one a px down and right of it. The title starts 13 px in, with four px of the
// face before and after it; its capitals stand on the line. Measured from the Date & Time control panel
// (reference/date-time-2x.png, the box at 27,48).

/** A group box `w` by `h` (the gray line's rectangle and the white one's), titled; put controls over it. */
export function groupBox(title, w, h) {
  const G = "#888888";
  const gap = { x: 9, w: textWidth(title) + 8 };
  return div()
    .relative()
    .flex_none()
    .w(w)
    .h(h)
    .child(div().absolute().left(1).top(1).right(0).bottom(0).border(1).border_color(C.white))
    .child(div().absolute().left(0).top(0).right(1).bottom(1).border(1).border_color(G))
    .child(div().absolute().left(gap.x).top(0).w(gap.w).h(2).bg(C.g2))
    .child(charcoal(div()).absolute().left(gap.x + 4).top(-11).whitespace_nowrap().text_color(C.black).child(title));
}

// ---- a field that shows something
//
// A white field in a black line, sunk in the face: a gray line (#888888) over it and down its left, a
// white one under it and down its right. Its words in Charcoal start five px inside the black line.
// Measured from the Date & Time control panel's date (reference/date-time-2x.png, at 50,62: 25 px tall).

/** A sunken field `w` wide showing `content` (an element, or words). */
export function field(w, content) {
  return div()
    .relative()
    .flex_none()
    .w(w)
    .h(25)
    .child(div().absolute().left(0).top(0).right(1).bottom(1).bg("#888888"))
    .child(div().absolute().left(1).top(1).right(0).bottom(0).bg(C.white))
    .child(div().absolute().left(1).top(1).right(1).bottom(1).border(1).border_color(C.black).bg(C.white))
    .child(charcoal(div()).absolute().left(6).top(5).right(4).overflow_hidden().whitespace_nowrap().text_color(C.black).child(content));
}

// ---- the default button
//
// The button Return presses has a ring round it, three px thick and rounded
// as the button is: a black outline, then a bevel that is light gray at the
// top left and dark at the bottom right, mid gray between. The button stands
// in it unchanged. Measured from the OK button of Stickies' Note Info box
// (reference/stickies-note-info-2x.png); the same ring is in its Text Style
// box.

/** How much the ring adds on each side of a button. */
export const RING = 3;

/** A push button with the default ring, 26 px tall and six px wider than the button. o as pushButton; its width, without one, is 58 px, as an OK button's was. */
export function defaultButton(id, label, o = {}) {
  const w = o.width ?? Math.max(58, textWidth(label) + 12);
  const k = C.black;
  const gap = () => div().flex_1().min_w(0); // where the button stands
  const D = "#dddddd";
  const A = "#aaaaaa";
  const ring = v_flex()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .child(line(clear(3), cell(1, SOFT), rest(k), cell(1, SOFT), clear(3)))
    .child(line(clear(2), cell(1, k), rest(D), cell(1, "#cccccc"), cell(1, k), clear(2)))
    .child(line(clear(1), cell(1, k), cell(2, D), rest(A), cell(1, "#bbbbbb"), cell(1, k), clear(1)))
    .child(line(cell(1, SOFT), cell(2, D), cell(1, A), cell(1, C.g7), gap(), cell(1, C.g7), cell(2, A), cell(1, DIM), cell(1, SOFT)))
    .child(line(cell(1, k), cell(1, D), cell(1, A), cell(1, C.g7), gap(), cell(1, C.g7), cell(1, A), cell(1, C.g7), cell(1, k)))
    .child(div().flex().h(16).flex_none().child(cell(1, k)).child(cell(1, D)).child(cell(1, A)).child(gap()).child(cell(1, A)).child(cell(1, C.g7)).child(cell(1, k)))
    .child(line(cell(1, k), cell(1, D), cell(1, A), cell(1, C.g7), gap(), cell(1, C.g7), cell(1, A), cell(1, C.g7), cell(1, k)))
    .child(line(cell(1, SOFT), cell(1, "#cccccc"), cell(2, A), cell(1, C.g7), gap(), cell(1, C.g7), cell(1, A), cell(1, DIM), cell(1, C.g7), cell(1, SOFT)))
    .child(line(clear(1), cell(1, k), cell(1, "#bbbbbb"), rest(A), cell(1, DIM), cell(1, C.g7), cell(1, k), clear(1)))
    .child(line(clear(2), cell(1, k), cell(1, DIM), rest(C.g7), cell(1, k), clear(2)))
    .child(line(clear(3), cell(1, SOFT), rest(k), cell(1, SOFT), clear(3)));
  return div()
    .relative()
    .flex_none()
    .w(w + 2 * RING)
    .h(20 + 2 * RING)
    .child(ring)
    .child(div().absolute().top(RING).left(RING).child(pushButton(id, label, { ...o, width: w })));
}

// ---- the list box
//
// A white list in a black frame, its rows 16 px tall, the names in Geneva 10
// starting four px in; the chosen row is filled with the highlight colour
// from edge to edge. Down its right, past a black line, is the scroll bar,
// 14 px across: the track, then both arrows together at the bottom, each 14
// px with a black line over it. The track is gray with a darker edge along
// its top and left, and that edge starts again under the thumb. The thumb is
// 15 px with a black line above and below; at either end of its run, that
// line lies on the frame's own or on the arrow's.

const ROW = 16;
const BAR = 14;
const THUMB = 15;
const ARROWS = 30; // two arrows, a black line over each
const TRACK = "#777777";
const TRACK_EDGE = "#888888";

/**
 * A window's scroll bar: the same bar as the list box's, on its own, for a window's (the Finder's list,
 * SimpleText). Keep one where it outlives the drawing; tell it what there is with set() each time, and
 * wrap the window's root in follow(), so that a drag of the thumb is heard anywhere in the window. `top`
 * is the first row showing.
 *
 * o: { across, proportional, step }.
 * - across: the bar along a window's foot, which scrolls sideways. It is the bar down the side turned
 *   over its diagonal, px for px: the arrows, the track's shades and the thumb with its ridges all agree
 *   with a Finder window's (reference/finder-list-view-2x.png), both arrows at its right end.
 * - proportional: the thumb is as long as the share of the whole that shows, as a Finder window's was
 *   (measured there: a thumb 381 px long in a track of 517, its eight ridges in its middle), and never
 *   shorter than the plain thumb. It is drawn here in the shades of the Variation, not from a picture.
 * - step: how far an arrow goes (1). What is counted need not be rows: for px, set(count, rows, length)
 *   takes the whole's size and how much of it shows, and step is some px.
 *
 * With nothing to scroll it is drawn as Mac OS 9 drew it then: plain, with flat gray arrows
 * (reference/simpletext-2x.png; along the foot, reference/finder-window-corner-2x.png).
 */
export class ScrollBar {
  constructor(id, o = {}) {
    this.id = id;
    this.across = o.across === true;
    this.proportional = o.proportional === true;
    this.step = o.step ?? 1;
    this.top = 0;
    this.count = 0; // rows in all
    this.rows = 1; // rows showing
    this.length = 60; // the bar's whole length, arrows and all, in px
    this.drag = null; // the thumb, held: { at: the pointer then, pos: the thumb then }
    this.wheel = 0;
    this.onScroll = null; // told when the bar has moved what shows: to draw the window's other copies (wm.js)
  }

  moved(cx) {
    cx.notify();
    this.onScroll?.();
  }

  set(count, rows, length) {
    this.count = count;
    this.rows = Math.max(1, rows);
    this.length = length;
    this.scrollTo(this.top);
  }

  get max() {
    return Math.max(0, this.count - this.rows);
  }

  /** How long the thumb is, in px. */
  get thumb() {
    if (!this.proportional || !this.count || !smartScrolling()) return THUMB;
    const track = this.length - ARROWS;
    return clamp(Math.round((track * this.rows) / this.count), THUMB, Math.max(THUMB, track));
  }

  /** The thumb's run, in px: from the top of the track to where its foot meets the arrows. */
  get run() {
    return Math.max(0, this.length - ARROWS - this.thumb);
  }

  scrollTo(top) {
    this.top = clamp(Math.round(top), 0, this.max);
  }

  /**
   * A wheel or a trackpad over what the bar scrolls. `line`: how many px a line of the wheel is worth;
   * `unit`: how many px one of what the bar counts is (a row's height; 1 where it counts px). True if it moved.
   */
  wheeled(e, line, unit = line) {
    // A wheel reports lines, a trackpad px.
    const lines = e.delta_lines ? (this.across ? e.delta_lines.x : e.delta_lines.y) : null;
    const px = e.delta ? (this.across ? e.delta.x : e.delta.y) : 0;
    this.wheel -= lines !== null ? lines * line : px;
    const by = Math.trunc(this.wheel / unit);
    if (!by) return false;
    this.wheel -= by * unit;
    const was = this.top;
    this.scrollTo(this.top + by);
    if (this.top !== was) this.onScroll?.();
    return this.top !== was;
  }

  // The pointer has moved while the thumb is held: the thumb goes with it.
  dragged(e, cx) {
    if (!this.drag || !this.max || !this.run) return;
    // The pointer is in real pixels; the bar is drawn in the units Herdr's zoom multiplies.
    const now = this.across ? e.position.x : e.position.y;
    const pos = clamp(this.drag.pos + (now - this.drag.at) / zoom(), 0, this.run);
    const top = Math.round((pos / this.run) * this.max);
    if (top === this.top) return;
    this.top = top;
    this.moved(cx);
  }

  /** The thumb follows the pointer anywhere over `el`, once it has been pressed. (For a window with two bars: followBars.) */
  follow(el) {
    return followBars(el, this);
  }

  // What the bar is drawn with, whichever way it lies. "Along" is the way it scrolls.
  parts() {
    const A = this.across;
    return {
      /** A stack along the bar. */
      stack: () => (A ? h_flex() : v_flex()),
      /** `el`, `n` px long along the bar. */
      long: (el, n) => (A ? el.w(n) : el.h(n)),
      /** `el`, as thick as the bar. */
      thick: (el) => (A ? el.h(BAR) : el.w(BAR)),
      /** `el`, placed `n` px along the bar. */
      at: (el, n) => (A ? el.absolute().top(0).left(n) : el.absolute().left(0).top(n)),
      /** A cell `n` px of the bar's thickness, of one colour. */
      px: (n, color) => (A ? div().h(n) : div().w(n)).flex_none().bg(color),
      /** The cell that takes what thickness is left. */
      fill: (color) => (A ? div().flex_1().min_h(0) : div().flex_1().min_w(0)).bg(color),
      /** One px of the bar's length, made of cells across it. */
      row: (...cells) => (A ? div().flex().flex_col().w(1).h(BAR) : div().flex().w(BAR).h(1)).flex_none().children(cells),
      /** Any length of the bar, made of cells across it. */
      band: (...cells) => (A ? div().flex().flex_col().h(BAR) : div().flex().w(BAR)).children(cells),
    };
  }

  // An arrow, with the black line that parts it from what comes before it along the bar; `first`: it
  // stands at the bar's head (Smart Scrolling off), and the line comes after it.
  arrow(kind, by, first = false) {
    const P = this.parts();
    const press = own(
      div()
        .id(`${this.id}-${kind}`)
        .absolute()
        .top(0)
        .left(0)
        .size_full()
        .active((s) => s.bg("#00000055"))
        .on_mouse_down("left", () => effect("sbap")),
    ).on_click((_e, cx) => {
      this.scrollTo(this.top + by);
      this.moved(cx);
    });
    const rule = P.thick(P.long(div(), 1)).flex_none().bg(C.black);
    const box = div().relative().w(BAR).h(BAR).flex_none().child(icon(`scroll-${kind}`, BAR)).child(press);
    return first ? P.stack().flex_none().child(box).child(rule) : P.stack().flex_none().child(rule).child(box);
  }

  // With nothing to scroll and Smart Scrolling off: a flat gray arrow at each end. They are the two of
  // the picture Smart Scrolling has at its foot (a line and an arrow, twice), each shown through a window.
  idle() {
    const P = this.parts();
    const A = this.across;
    const art = () => (A ? icon("scroll-arrows-off-across", ARROWS, BAR) : icon("scroll-arrows-off", BAR, ARROWS));
    const piece = (from, n) => P.thick(P.long(div().relative().flex_none().overflow_hidden(), n)).child(A ? art().absolute().top(0).left(-from) : art().absolute().left(0).top(-from));
    return P.thick(P.long(P.stack(), this.length))
      .flex_none()
      .child(piece(1, BAR))
      .child(piece(0, 1))
      .child(P.thick(div()).flex_1().bg(C.g1))
      .child(piece(15, 1))
      .child(piece(16, BAR));
  }

  // The two rows a stretch of track starts with: its darker edge.
  edge() {
    const P = this.parts();
    return P.thick(P.stack()).flex_none().child(P.row(P.fill(TRACK), P.px(1, C.g3))).child(P.row(P.px(1, TRACK), P.fill(TRACK_EDGE), P.px(1, C.g4), P.px(1, C.g3)));
  }

  // The thumb, `n` px long, in the shades of the Variation chosen in the Appearance control panel: the
  // plain thumb's picture where it is that one, and otherwise drawn, to the same px (make_assets.py,
  // "scroll-thumb": a light line, the face between a light side and a mid one, a mid line; in its middle
  // eight ridges, light and dark by turns, the light ones a px nearer the start).
  thumbArt(n) {
    const P = this.parts();
    if (!this.across && n === THUMB) return icon(`scroll-thumb-${variation().key}`, BAR, THUMB);
    const mid = variation().color;
    const [a, b, c, d, e] = ["#eeeeee", shade(mid, 0x66), shade(mid, 0x33), mid, shade(mid, -0x33)];
    const from = Math.floor((n - 8) / 2);
    // A ridge is one px of the thumb's length: clear for three px of its thickness (four, for a dark one), then its colour.
    const gap = (k) => (this.across ? div().h(k) : div().w(k)).flex_none();
    const ridges = [];
    for (let i = 0; i < 4; i++) {
      ridges.push(P.at(P.row(gap(3), P.px(1, a), P.px(6, b)), from + 2 * i));
      ridges.push(P.at(P.row(gap(4), P.px(7, e)), from + 2 * i + 1));
    }
    return P.thick(P.long(div().relative().flex_none(), n))
      .child(
        P.thick(P.long(P.stack(), n))
          .child(P.row(P.px(1, a), P.fill(b), P.px(1, c)))
          .child(P.band(P.px(1, b), P.fill(c), P.px(1, d)).flex_1())
          .child(P.row(P.px(1, c), P.fill(d))),
      )
      .children(ridges);
  }

  /** The bar, 14 px across and `length` long. */
  render() {
    const P = this.parts();
    const A = this.across;
    const length = this.length - ARROWS;
    const smart = smartScrolling();
    if (!smart && (!this.max || length < THUMB + 2)) return this.idle();
    if (!this.max || length < THUMB + 2)
      return P.thick(P.long(P.stack(), this.length))
        .flex_none()
        .child(P.thick(div()).flex_1().bg(C.g1))
        .child(A ? icon("scroll-arrows-off-across", ARROWS, BAR) : icon("scroll-arrows-off", BAR, ARROWS));
    const thumb = this.thumb;
    const track = P.at(P.thick(P.long(P.stack(), length)), 0)
      .child(this.edge())
      .child(P.band(P.px(1, TRACK), P.px(1, TRACK_EDGE), P.fill(C.g5), P.px(1, C.g4), P.px(1, C.g3)).flex_1());
    const pos = this.run ? Math.round((this.top / this.max) * this.run) : 0;
    const far = Math.max(this.step, this.rows - this.step);
    const page = (id, from, size, by) =>
      own(P.at(P.thick(P.long(div().id(`${this.id}-${id}`), Math.max(0, size))), from)).on_click((_e, cx) => {
        this.scrollTo(this.top + by);
        this.moved(cx);
      });
    let run = P.thick(P.long(div().relative(), length))
      .flex_none()
      .child(track)
      // A click in the track, before or after the thumb, goes a page that way.
      .child(page(A ? "page-left" : "page-up", 0, pos, -far))
      .child(page(A ? "page-right" : "page-down", pos + thumb + 1, length - pos - thumb - 1, far));
    if (pos + thumb + 3 <= length) run = run.child(P.at(this.edge(), pos + thumb + 1));
    run = run.child(
      P.at(P.thick(P.stack().id(`${this.id}-thumb`)), pos - 1)
        .child(P.thick(P.long(div(), 1)).flex_none().bg(C.black))
        .child(this.thumbArt(thumb))
        .child(P.thick(P.long(div(), 1)).flex_none().bg(C.black))
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          this.drag = { at: A ? e.position.x : e.position.y, pos };
        }),
    );
    // Smart Scrolling: both arrows after the track. Without it, one at each end.
    if (!smart)
      return P.thick(P.stack())
        .flex_none()
        .child(this.arrow(A ? "left" : "up", -this.step, true))
        .child(run)
        .child(this.arrow(A ? "right" : "down", this.step));
    return P.thick(P.stack())
      .flex_none()
      .child(run)
      .child(this.arrow(A ? "left" : "up", -this.step))
      .child(this.arrow(A ? "right" : "down", this.step));
  }
}

/** The thumbs of all of `bars` follow the pointer anywhere over `el`, once one has been pressed: for a window with a bar down its side and one along its foot. */
export function followBars(el, ...bars) {
  return el
    .on_mouse_move((e, cx) => {
      for (const bar of bars) bar.dragged(e, cx);
    })
    .on_mouse_up("left", () => {
      for (const bar of bars) bar.drag = null;
    });
}

/** How wide a scroll bar is. */
export const SCROLL_BAR = BAR;

/**
 * A list box: one column of names, one of them chosen, more than fit
 * reached by the scroll bar, the wheel, or the arrows. Keep one on the view
 * (it holds where the list is scrolled to), and wrap the window's root in
 * follow(), so that a drag of the thumb is heard anywhere in the window.
 */
export class ListBox {
  /** rows: how many names show at once. width: of the list itself, without the frame and the scroll bar. */
  constructor(id, rows, width) {
    this.id = id;
    this.rows = rows;
    this.width = width;
    this.top = 0; // the first name showing
    this.count = 0;
    this.drag = null; // the thumb, held: { y: the pointer then, pos: the thumb then }
    this.wheel = 0;
    this.onScroll = null; // told when the list has been scrolled: to draw the window's other copies (wm.js)
  }

  moved(cx) {
    cx.notify();
    this.onScroll?.();
  }

  get max() {
    return Math.max(0, this.count - this.rows);
  }

  /** The thumb's run, in px: from the top of the track to where its foot meets the arrows. */
  get run() {
    return this.rows * ROW - ARROWS - THUMB;
  }

  scrollTo(top) {
    this.top = clamp(Math.round(top), 0, this.max);
  }

  /** Scrolls as little as it takes to show name `i`. */
  reveal(i) {
    if (i < 0) return;
    if (i < this.top) this.scrollTo(i);
    else if (i >= this.top + this.rows) this.scrollTo(i - this.rows + 1);
  }

  /** The thumb follows the pointer anywhere over `el`, once it has been pressed. */
  follow(el) {
    return el
      .on_mouse_move((e, cx) => {
        if (!this.drag || !this.max) return;
        // The pointer is in real pixels; the bar is drawn in the units Herdr's zoom multiplies.
        const pos = clamp(this.drag.pos + (e.position.y - this.drag.y) / zoom(), 0, this.run);
        const top = Math.round((pos / this.run) * this.max);
        if (top === this.top) return;
        this.top = top;
        this.moved(cx);
      })
      .on_mouse_up("left", () => {
        this.drag = null;
      });
  }

  arrow(kind, by, first = false) {
    const press = own(
      div()
        .id(`${this.id}-${kind}`)
        .absolute()
        .top(0)
        .left(0)
        .size_full()
        .active((s) => s.bg("#00000055"))
        .on_mouse_down("left", () => effect("sbap")),
    ).on_click((_e, cx) => {
      this.scrollTo(this.top + by);
      this.moved(cx);
    });
    const rule = div().h(1).flex_none().bg(C.black);
    const box = div().relative().w(BAR).h(BAR).flex_none().child(icon(`scroll-${kind}`, BAR)).child(press);
    return first ? v_flex().flex_none().child(box).child(rule) : v_flex().flex_none().child(rule).child(box);
  }

  // The two rows a stretch of track starts with: its darker edge.
  edge() {
    return v_flex().w(BAR).flex_none().child(line(rest(TRACK), cell(1, C.g3))).child(line(cell(1, TRACK), rest(TRACK_EDGE), cell(1, C.g4), cell(1, C.g3)));
  }

  bar() {
    const length = this.rows * ROW - ARROWS;
    const track = v_flex()
      .absolute()
      .top(0)
      .left(0)
      .w(BAR)
      .h(length)
      .child(this.edge())
      .child(div().flex().flex_1().min_h(0).child(cell(1, TRACK)).child(cell(1, TRACK_EDGE)).child(rest(C.g5)).child(cell(1, C.g4)).child(cell(1, C.g3)));
    let run = div().relative().w(BAR).h(length).flex_none().child(track);
    if (this.max) {
      const pos = Math.round((this.top / this.max) * this.run);
      const page = (id, top, height, by) =>
        own(div().id(`${this.id}-${id}`).absolute().left(0).top(top).w(BAR).h(Math.max(0, height))).on_click((_e, cx) => {
          this.scrollTo(this.top + by);
          this.moved(cx);
        });
      // A click in the track, above or below the thumb, goes a page that way.
      run = run.child(page("page-up", 0, pos, 1 - this.rows)).child(page("page-down", pos + THUMB + 1, length - pos - THUMB - 1, this.rows - 1));
      if (pos + THUMB + 3 <= length) run = run.child(this.edge().absolute().left(0).top(pos + THUMB + 1));
      run = run.child(
        v_flex()
          .id(`${this.id}-thumb`)
          .absolute()
          .left(0)
          .top(pos - 1)
          .w(BAR)
          .child(div().h(1).flex_none().bg(C.black))
          // In the shades of the Variation chosen in the Appearance control panel.
          .child(icon(`scroll-thumb-${variation().key}`, BAR, THUMB))
          .child(div().h(1).flex_none().bg(C.black))
          .on_mouse_down("left", (e, cx) => {
            cx.stop_propagation();
            this.drag = { y: e.position.y, pos };
          }),
      );
    }
    // (Smart Scrolling off: an arrow at each end. Appearance > Options.)
    if (!smartScrolling()) return v_flex().w(BAR).flex_none().child(this.arrow("up", -1, true)).child(run).child(this.arrow("down", 1));
    return v_flex().w(BAR).flex_none().child(run).child(this.arrow("up", -1)).child(this.arrow("down", 1));
  }

  /** The list, with `names` in it and name `chosen` (an index, or -1) picked out. onChoose(i, event, cx) hears a click on a name. */
  render(names, chosen, onChoose) {
    this.count = names.length;
    this.scrollTo(this.top);
    const rows = names.slice(this.top, this.top + this.rows).map((name, k) => {
      const i = this.top + k;
      return geneva(div())
        .id(`${this.id}-row-${i}`)
        .h(ROW)
        .w_full()
        .flex_none()
        .pl(4)
        .pt(2)
        .text_color(C.black)
        .when(i === chosen, (el) => el.bg(C.hilite))
        .on_click((e, cx) => {
          onChoose?.(i, e, cx);
          cx.notify();
        })
        .child(div().truncate().child(name));
    });
    const list = v_flex()
      .id(`${this.id}-list`)
      .w(this.width)
      .h(this.rows * ROW)
      .flex_none()
      .overflow_hidden()
      .bg(C.white)
      .on_scroll_wheel((e, cx) => {
        // A wheel reports lines, a trackpad px: a row for each line, or each 16 px.
        this.wheel -= e.delta_lines ? e.delta_lines.y * ROW : e.delta.y;
        const by = Math.trunc(this.wheel / ROW);
        if (!by) return;
        this.wheel -= by * ROW;
        const was = this.top;
        this.scrollTo(this.top + by);
        if (this.top !== was) this.moved(cx);
      })
      .children(rows);
    return own(div().flex().flex_none().border(1).border_color(C.black).child(list).child(div().w(1).flex_none().bg(C.black)).child(this.bar()));
  }
}

// ---- the memory bar
//
// What About This Computer drew beside each program: a bar as long as the program's share of memory,
// its filled part what was in use. Measured from a Mac OS 9 capture of that window
// (reference/about-this-computer-2x.png): 14 px tall, a black outline with gray above and to the left
// and white below and to the right, round ten rows. The filled part is a rounded bar in six shades of the
// Appearance variation, brightest along its fifth row; a black line ends it, and what is left is a gray
// trough.
//
// Measured: every pixel, in Lavender, for filled parts 14, 27 and 180 px wide and troughs 7, 9 and 16 px
// wide; and a filled part 3 px wide, which is flat, in the dark shade. NOT measured: the other variations
// (their shades are worked out from the swatch as Lavender's are from its own, which agrees with what
// was measured for Lavender in all but the darkest); filled parts of 1, 2 and 4 to 13 px (taken to be
// flat under 4 and the measured drawing from 4 on); a trough under 7 px; a bar with nothing filled (drawn
// here as a trough alone).

const TROUGH = ["#555555", "#888888", "#bbbbbb", "#dddddd"];
const SHINE = "#eeeeee";

/** The filled part's shades in the variation chosen now: its swatch, darker, darkest, lighter, lightest. */
function barShades() {
  const v = variation();
  return { a: v.color, d: shade(v.color, -0x33), k: v.key === "lavender" ? "#000055" : shade(v.color, -0x66), l1: shade(v.color, 0x33), l2: shade(v.color, 0x66) };
}

/** The ten rows of a filled part n px wide, each a list of [width, colour]; width null takes what is left. */
function fillRows(n, s) {
  if (n < 4) return Array.from({ length: 10 }, () => [[null, s.d]]);
  const mid = [
    [[1, s.a], [1, s.l1], [null, s.a], [1, s.d], [1, s.k]],
    [[1, s.a], [1, s.l2], [null, s.l1], [1, s.d], [1, s.k]],
    [[1, s.a], [1, SHINE], [null, s.l2], [1, s.d], [1, s.k]],
  ];
  return [
    [[2, s.a], [null, s.d]],
    [[1, s.a], [1, s.l1], [null, s.a], [1, s.k]],
    mid[1],
    mid[2],
    [[1, s.a], [null, SHINE], [1, s.l2], [1, s.d], [1, s.k]],
    mid[2],
    mid[1],
    mid[0],
    [[2, s.a], [null, s.d], [1, s.k]],
    [[1, s.a], [1, s.d], [null, s.k]],
  ];
}

/** The ten rows of a trough m px wide. */
function troughRows(m) {
  const [g1, g2, g3, g4] = TROUGH;
  if (m < 3) return Array.from({ length: 10 }, () => (m < 2 ? [[null, g1]] : [[1, g1], [null, g2]]));
  const row = [[1, g1], [1, g2], [null, g3], [1, g4]];
  return [[[1, g1], [null, g2], [1, g3]], row, row, row, row, row, row, row, row, [[1, g1], [1, g2], [null, g4]]];
}

const barPart = (w, rows) =>
  v_flex()
    .w(w)
    .flex_none()
    .children(rows.map((r, i) => line(...r.map(([cw, color]) => (cw === null ? rest(color) : cell(cw, color)))).h(rowTall(i))));

/**
 * A memory bar: `length` px between its outlines, of which `filled` are the filled part (the black line
 * that ends it is one of the rest, as measured: a bar that is all filled still has it). It is length + 4
 * px wide and 14 tall.
 */
export function memoryBar(length, filled) {
  const n = Math.round(clamp(filled, 0, length - 1));
  const m = length - n - (n > 0 ? 1 : 0);
  // Not h_flex(), which centres what it holds: the black line has no height of its own.
  const inside = div().flex().flex_none();
  if (n > 0) inside.child(barPart(n, fillRows(n, barShades()))).child(div().w(1).flex_none().bg(C.black));
  if (m > 0) inside.child(barPart(m, troughRows(m)));
  return div()
    .flex()
    .flex_none()
    .border_r(1)
    .border_b(1)
    .border_color(C.white)
    .child(div().flex().border_t(1).border_l(1).border_color("#aaaaaa").child(div().flex().border(1).border_color(C.black).child(inside)));
}
