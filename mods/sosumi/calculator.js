// The Calculator: Mac OS 9's, from the Apple menu. A program of its own with
// one small window, as Stickies is one with many: while it is the front
// window the menu bar is the Calculator's and the application menu says
// Calculator (wm.js keeps which window is in front of which).
//
// Measured: the whole of it is Mac OS 9's own picture, taken pixel for pixel
// from two screenshots (reference/calculator-2x.png and
// calculator-close-pressed-2x.png, kept with the fonts' sources): the black
// title bar and its close box, the patterned face, the display, the keys and
// their names. So is the close box while it is pressed (a burst), the title
// bar while another window is in front (white, without the close box:
// calculator-behind-2x.png), and the figures in the display, which are the
// keys' own, set six px apart from the right. The mod draws that picture and
// lays over it only what changes.
//
// It works as that calculator did: figures and a point go into the display;
// + - * / work on what is there and what comes next, in the order they are
// pressed (2 + 3 * 4 is 20); = gives the answer; C clears. The keyboard
// presses the keys: the figures and . + - * / =, Return or Enter for =, C or
// Clear or Esc for C. Copy and Paste (Edit menu, Command-C and Command-V)
// take the display's number out and put one in. The close box, or
// Command-W, puts it away. (Command-Q is Herdr's: it never reaches here.)
//
// From memory, not measured: how a key looked while pressed (its inside
// turned black for white, here), what its menus were, and what it showed for
// a number too long for the display or for a division by nought.
//
// A key is pressed by a press and a release on it, each heard for itself.
// Herdr's own "click" is not used: a key shows as pressed from the moment of
// the press, which draws the window again, and a click whose press came
// before a redraw was never reported (the keys did nothing).
//
// What it holds is kept in a shared value, "sosumi.calculator.state"
// ({ shown, acc, op, fresh }), so that it is the same calculator when it has
// been behind another window and comes back (a window behind is drawn by
// other copies of this: wm.js).

import { div } from "gpui-kit";
import { props, nextCommand, window as appWindow } from "herdr";
import { C, icon, geneva9, shared, setShared, keyOf } from "./kit.js";
import { floatHandle, noteFloat } from "./drag.js";

const NAME = "calculator";
const W = 106;
const H = 168;
const BAR = 19; // the title bar
const CLOSE = { x: 9, y: 4, size: 11 };
const FIGURES = { right: 89, top: 33, wide: 6, tall: 7, most: 13 }; // the display's figures: from the right, six px each

// The keys, where each is on the face (outline included), and what it does.
// (make_assets.py has the same places, for the art of each key pressed.)
const KEYS = [
  { name: "c", x: 9, y: 51, w: 18, h: 16, does: "C" },
  { name: "eq", x: 31, y: 51, w: 18, h: 16, does: "=" },
  { name: "div", x: 53, y: 51, w: 18, h: 16, does: "/" },
  { name: "mul", x: 75, y: 51, w: 18, h: 16, does: "*" },
  { name: "7", x: 9, y: 73, w: 18, h: 16, does: "7" },
  { name: "8", x: 31, y: 73, w: 18, h: 16, does: "8" },
  { name: "9", x: 53, y: 73, w: 18, h: 16, does: "9" },
  { name: "sub", x: 75, y: 73, w: 18, h: 16, does: "-" },
  { name: "4", x: 9, y: 95, w: 18, h: 16, does: "4" },
  { name: "5", x: 31, y: 95, w: 18, h: 16, does: "5" },
  { name: "6", x: 53, y: 95, w: 18, h: 16, does: "6" },
  { name: "add", x: 75, y: 95, w: 18, h: 16, does: "+" },
  { name: "1", x: 9, y: 117, w: 18, h: 16, does: "1" },
  { name: "2", x: 31, y: 117, w: 18, h: 16, does: "2" },
  { name: "3", x: 53, y: 117, w: 18, h: 16, does: "3" },
  { name: "equals", x: 75, y: 117, w: 18, h: 38, does: "=" },
  { name: "0", x: 9, y: 139, w: 40, h: 16, does: "0" },
  { name: "dot", x: 53, y: 139, w: 18, h: 16, does: "." },
];
// What the keyboard presses: what a key types, or its name.
const TYPED = { enter: "=", return: "=", "=": "=", "+": "+", "-": "-", "*": "*", "/": "/", ".": ".", ",": ".", c: "C", C: "C", clear: "C", escape: "C" };

const NEW = { shown: "0", acc: null, op: null, fresh: true };

const work = (a, op, b) => (op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b);

// A number as the display shows it: as many of its figures as there is room for.
function show(x) {
  if (!Number.isFinite(x)) return "Error";
  for (let figures = 12; figures >= 1; figures--) {
    const s = String(Number(x.toPrecision(figures)));
    if (s.length <= FIGURES.most && !s.includes("e")) return s;
  }
  return x.toExponential(6);
}

/** What the calculator holds after `key` ("0" to "9", ".", "+", "-", "*", "/", "=", "C"). */
export function press(state, key) {
  const s = { ...state };
  if (key === "C" || s.shown === "Error") {
    if (key === "C" || !/^[0-9.]$/.test(key)) return { ...NEW };
    Object.assign(s, NEW);
  }
  if (/^[0-9]$/.test(key)) {
    if (s.fresh || s.shown === "0") s.shown = key;
    else if (s.shown.replace(/[^0-9]/g, "").length < FIGURES.most - 1) s.shown += key;
    s.fresh = false;
  } else if (key === ".") {
    if (s.fresh) s.shown = "0.";
    else if (!s.shown.includes(".")) s.shown += ".";
    s.fresh = false;
  } else if (key === "=") {
    if (s.op !== null) s.shown = show(work(s.acc, s.op, Number(s.shown)));
    s.acc = null;
    s.op = null;
    s.fresh = true;
  } else {
    // + - * /: what is waiting is worked out first, unless only the sign has been changed.
    const value = Number(s.shown);
    if (s.op !== null && !s.fresh) s.acc = work(s.acc, s.op, value);
    else if (s.op === null || !s.fresh) s.acc = value;
    s.op = key;
    s.shown = show(s.acc);
    s.fresh = true;
  }
  return s;
}

export default class Calculator {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.front = p.wm?.top === true;
    this.state = { ...NEW, ...(shared("sosumi.calculator.state") ?? {}) };
    this.lit = null; // the key drawn as pressed
    this.closing = false;
    this.handle = cx.focus_handle();
    if (this.front) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    // Its picture may not have been shown before: draw again once it is loaded.
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
    // A key let go somewhere else is not heard: it does not stay pressed.
    cx.timer.every(400, (cx) => {
      if ((this.lit || this.closing) && Date.now() - this.held > 5000) {
        this.lit = null;
        this.closing = false;
        cx.notify();
      }
    });
    // The menus, and a key that has no pointer, speak to the Calculator that is the front window:
    // "sosumi.calc-copy", "calc-paste", "calc-close", and "calc-key-<name>" for each key.
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!this.front || !c.startsWith("calc-")) continue;
        try {
          if (c === "calc-copy") this.copy(cx);
          else if (c === "calc-paste") this.paste(cx);
          else if (c === "calc-close") this.close_();
          else if (c === "calc-focus") this.handle.focus();
          else if (c.startsWith("calc-key-")) this.key(KEYS.find((k) => k.name === c.slice(9)), cx);
        } catch (e) {
          console.log(`sosumi calculator: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
  }

  put(state) {
    this.state = state;
    setShared("sosumi.calculator.state", state);
  }

  // A key, pressed: it shows as pressed for a moment, and does what it does.
  key(k, cx) {
    if (!k) return;
    this.lit = k.name;
    this.held = Date.now() - 4850; // let go again in a moment
    this.put(press(this.state, k.does));
    cx?.notify();
  }

  copy(cx) {
    cx.write_to_clipboard(this.state.shown);
  }

  // A number on the clipboard goes into the display, as if it had been keyed.
  paste(cx) {
    const text = String(cx.read_from_clipboard() ?? "").trim().replace(/,/g, "");
    const x = Number(text);
    if (!text || !Number.isFinite(x)) return;
    this.put({ ...this.state, shown: show(x), fresh: false });
  }

  // Put away: closed, it is no longer one of the windows (wm.js closes what is showing).
  close_() {
    setShared(`sosumi.${NAME}.hidden`, true);
  }

  // The display's figures, set from the right. Anything that is not a figure, a point or a minus sign
  // ("Error", a number with an exponent) is written in Geneva 9 instead: that much is not Mac OS 9's.
  display(shown) {
    if (!/^[0-9.-]+$/.test(shown)) return [geneva9(div()).absolute().left(10).top(FIGURES.top - 2).w(FIGURES.right - 10).flex().justify_end().text_color(C.black).child(shown)];
    const art = (ch) => (ch === "." ? "calc-fig-dot" : ch === "-" ? "calc-fig-minus" : `calc-fig-${ch}`);
    return [...shown].reverse().map((ch, i) =>
      div()
        .absolute()
        .left(FIGURES.right - FIGURES.wide * (i + 1))
        .top(FIGURES.top)
        .child(icon(art(ch), FIGURES.wide, FIGURES.tall)),
    );
  }

  render() {
    // What is kept, where it is current: a copy that draws the window behind follows the one that works.
    if (!this.front) this.state = { ...NEW, ...(shared("sosumi.calculator.state") ?? {}) };
    // A press: it shows at once, and is remembered until the release.
    const hold = (what) => (_e, cx) => {
      cx.stop_propagation();
      this.lit = null;
      this.closing = false;
      Object.assign(this, what);
      this.held = Date.now();
      this.handle.focus();
      cx.notify();
    };
    // A release anywhere else on the window: nothing is pressed any more, and nothing is done.
    const let_go = (_e, cx) => {
      this.lit = null;
      this.closing = false;
      cx.notify();
    };
    // In front, and drawn so, only while Herdr itself is in front too.
    const front = this.front && appWindow()?.active !== false;
    let el = div()
      .id(NAME)
      .relative()
      .w(W)
      .h(H)
      .track_focus(this.handle)
      .child(icon(NAME, W, H))
      .children(this.display(this.state.shown));
    // Behind another window, its title bar is white and has no close box.
    if (!front) el = el.child(div().absolute().left(0).top(0).child(icon("calc-bar-behind", W, BAR)));
    // The title bar moves it (an outline follows: drag.js).
    el = el.child(floatHandle(div().id("calc-bar").absolute().left(0).top(0).w(W).h(BAR), NAME, 0, 0));
    // The close box: a burst while it is pressed, and let go on the box, it closes.
    if (this.closing) el = el.child(div().absolute().left(CLOSE.x).top(CLOSE.y).child(icon("calc-close-on", CLOSE.size)));
    el = el.child(
      div()
        .id("calc-close")
        .absolute()
        .left(CLOSE.x)
        .top(CLOSE.y)
        .w(CLOSE.size)
        .h(CLOSE.size)
        .on_mouse_down("left", hold({ closing: true }))
        .on_mouse_up("left", (_e, cx) => {
          cx.stop_propagation();
          const closing = this.closing;
          this.closing = false;
          this.lit = null;
          if (closing) this.close_();
          cx.notify();
        }),
    );
    for (const k of KEYS) {
      if (this.lit === k.name) el = el.child(div().absolute().left(k.x + 1).top(k.y + 1).child(icon(`calc-key-${k.name}-on`, k.w - 2, k.h - 2)));
      el = el.child(
        div()
          .id(`calc-key-${k.name}`)
          .absolute()
          .left(k.x)
          .top(k.y)
          .w(k.w)
          .h(k.h)
          .on_mouse_down("left", hold({ lit: k.name }))
          // Let go on the key that was pressed: it does what it does. (Let go anywhere else: nothing.)
          .on_mouse_up("left", (_e, cx) => {
            cx.stop_propagation();
            const pressed = this.lit === k.name;
            this.lit = null;
            this.closing = false;
            if (pressed) this.put(press(this.state, k.does));
            cx.notify();
          }),
      );
    }
    return (
      el
        .on_size_change((s) => noteFloat(NAME, s))
        // A press anywhere else on it stays here (Herdr does not drag the window itself), and gives it the keys.
        .on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          this.handle.focus();
        })
        .on_mouse_up("left", let_go)
        .on_key_down((e, cx) => {
          const stroke = keyOf(e);
          if (stroke === "cmd-c") this.copy(cx);
          else if (stroke === "cmd-v") this.paste(cx);
          else if (stroke === "cmd-w") this.close_();
          else if (stroke.includes("cmd-") || stroke.includes("ctrl-") || stroke.includes("alt-")) return;
          else {
            const typed = e.key_char ?? e.key;
            const does = /^[0-9]$/.test(typed) ? typed : (TYPED[typed] ?? TYPED[e.key]);
            const k = does && KEYS.find((key) => key.does === does && key.name !== "eq");
            if (!k) return;
            this.key(k, cx);
          }
          cx.stop_propagation();
          cx.notify();
        })
    );
  }
}
