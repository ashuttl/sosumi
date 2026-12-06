// The Puzzle: the fifteen pieces of the Apple logo to be put right, from the
// Apple menu. It was System 7's (Mac OS 9 had the Jigsaw Puzzle in its
// place): here as its owner kept it, in the Apple Menu Items folder. A program
// of its own with one small window, as the Calculator is (wm.js keeps which
// window is in front of which).
//
// Measured, from System 7.1 itself in Infinite Mac (reference/puzzle/, and
// tools/puzzle_art.py, which cuts the art from those captures px for px):
// - The window, 91 by 109, with the Calculator's kind of title bar; the
//   picture, 79 by 79, in sixteen places of 19 px with a black line between.
// - A press on a piece in the empty place's row or column moves it, and every
//   piece between it and the empty place, one place along. It moves at the
//   press, not the release, and at once (no sliding was seen).
// - Put right, the lines go and the whole picture shows, the last piece with
//   it: between 580 and 650 ms after the last press. After that a press does
//   nothing. Closed and opened again, it is scrambled.
// - Edit > Clear turns the pieces over to the numbers 1 to 15, and back,
//   leaving every piece where it is. The numbers put right keep their lines,
//   and an apple fills the last place.
// - Its menus: File (Close, Quit) and Edit (Undo, Cut, Copy, Paste, Clear).
//
// Not captured: its title bar behind another window (made after the
// Calculator's) and its close box pressed (the pointer hid it: the
// Calculator's burst is used, the same kind of window). Left out: Copy, and
// Paste, which made a puzzle of any picture; and the voice that said "ta-da".
//
// What it holds is kept in a shared value, "sosumi.puzzle.state" ({ cells,
// face, done }): cells[place] is the piece there (15: the empty place), face
// "a" for the apple or "n" for the numbers, done when it was put right.

import { div } from "gpui-kit";
import { props, nextCommand, window as appWindow } from "herdr";
import { icon, shared, setShared, keyOf } from "./kit.js";
import { floatHandle, noteFloat } from "./drag.js";

const NAME = "puzzle";
const STATE = "sosumi.puzzle.state";
const W = 91;
const H = 109;
const BAR = 19;
const CLOSE = { x: 9, y: 4, size: 11 };
const PICTURE = { x: 6, y: 24, size: 79 };
const PIECE = 19;
const STEP = 20;
const WHOLE_AFTER = 600; // ms from the last press to the whole picture

const RIGHT = [...Array(16).keys()];
const isRight = (cells) => cells.every((v, i) => v === i);

/** The pieces after a press on `place`: it and those between it and the empty place move one along. Null if it is not in line. */
export function slide(cells, place) {
  const empty = cells.indexOf(15);
  if (place === empty) return null;
  const sameRow = Math.floor(place / 4) === Math.floor(empty / 4);
  const sameCol = place % 4 === empty % 4;
  if (!sameRow && !sameCol) return null;
  const step = (sameRow ? 1 : 4) * (place > empty ? 1 : -1);
  const out = [...cells];
  for (let at = empty; at !== place; at += step) out[at] = out[at + step];
  out[place] = 15;
  return out;
}

/** Scrambled by moves from the picture put right, so that it can always be put right again. */
export function scrambled() {
  let cells = [...RIGHT];
  let last = -1;
  for (let n = 0; n < 300 || isRight(cells); n++) {
    const empty = cells.indexOf(15);
    const near = [empty - 4, empty + 4, empty % 4 ? empty - 1 : -1, empty % 4 < 3 ? empty + 1 : -1].filter((p) => p >= 0 && p < 16 && p !== last);
    const place = near[Math.floor(Math.random() * near.length)];
    cells = slide(cells, place);
    last = empty;
  }
  return cells;
}

const fresh = () => ({ cells: scrambled(), face: "a", done: 0 });
function kept() {
  const s = shared(STATE);
  const ok = s && Array.isArray(s.cells) && s.cells.length === 16 && [...s.cells].sort((a, b) => a - b).every((v, i) => v === i);
  return ok ? { cells: s.cells, face: s.face === "n" ? "n" : "a", done: Number(s.done) || 0 } : null;
}

export default class Puzzle {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.front = p.wm?.top === true;
    this.state = kept();
    if (!this.state && this.front) this.put(fresh());
    this.closing = false;
    this.handle = cx.focus_handle();
    if (this.front) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
    // The whole picture comes a moment after the last piece; and a close box let go elsewhere is let go.
    // And a picture not shown before (the numbers, the whole apple) is drawn once it is loaded: so it is drawn
    // again for a few seconds after anything changes.
    cx.timer.every(100, (cx) => {
      if (this.closing && Date.now() - this.held > 5000) this.closing = false;
      else if (Date.now() - (this.changed ?? 0) > 4500) return;
      cx.notify();
    });
    // The menus speak to the Puzzle that is the front window: "sosumi.puzzle-clear", "puzzle-close",
    // "puzzle-focus"; and for a key or a test, "puzzle-press-<place>" (0 to 15, from the top left).
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!this.front || !c.startsWith("puzzle-")) continue;
        try {
          if (c === "puzzle-clear") this.put({ ...this.now(), face: this.now().face === "a" ? "n" : "a" });
          else if (c === "puzzle-close") this.close_();
          else if (c === "puzzle-focus") this.handle.focus();
          else if (c.startsWith("puzzle-press-")) this.press(Number(c.slice(13)));
        } catch (e) {
          console.log(`sosumi puzzle: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
  }

  now() {
    return this.state ?? fresh();
  }

  put(state) {
    this.state = state;
    this.changed = Date.now();
    setShared(STATE, state);
  }

  press(place) {
    const s = this.now();
    if (s.done || !(place >= 0 && place < 16)) return;
    const cells = slide(s.cells, place);
    if (!cells) return;
    this.put({ ...s, cells, done: isRight(cells) ? Date.now() : 0 });
  }

  // Put away. It is scrambled for the next time, as the real one was when it was opened.
  close_() {
    this.put({ ...fresh(), face: this.now().face });
    setShared(`sosumi.${NAME}.hidden`, true);
  }

  render() {
    if (!this.front) this.state = kept() ?? this.state;
    const s = this.now();
    const front = this.front && appWindow()?.active !== false;
    const whole = s.done > 0 && Date.now() - s.done >= WHOLE_AFTER;
    let el = div().id(NAME).relative().w(W).h(H).track_focus(this.handle).child(icon(NAME, W, H));
    if (whole && s.face === "a") {
      el = el.child(div().absolute().left(PICTURE.x).top(PICTURE.y).child(icon("puzzle-apple", PICTURE.size)));
    } else {
      s.cells.forEach((piece, place) => {
        // The numbers put right: the apple fills the last place. Until then it is the empty one.
        const art = piece === 15 ? (whole ? "puzzle-n-15" : "puzzle-blank") : `puzzle-${s.face}-${piece}`;
        el = el.child(
          div()
            .id(`puzzle-place-${place}`)
            .absolute()
            .left(PICTURE.x + STEP * (place % 4))
            .top(PICTURE.y + STEP * Math.floor(place / 4))
            .w(PIECE)
            .h(PIECE)
            .child(icon(art, PIECE))
            // It moves at the press.
            .on_mouse_down("left", (_e, cx) => {
              cx.stop_propagation();
              this.handle.focus();
              this.press(place);
              cx.notify();
            }),
        );
      });
    }
    if (!front) el = el.child(div().absolute().left(0).top(0).child(icon("puzzle-bar-behind", W, BAR)));
    el = el.child(floatHandle(div().id("puzzle-bar").absolute().left(0).top(0).w(W).h(BAR), NAME, 0, 0));
    if (this.closing) el = el.child(div().absolute().left(CLOSE.x).top(CLOSE.y).child(icon("calc-close-on", CLOSE.size)));
    el = el.child(
      div()
        .id("puzzle-close")
        .absolute()
        .left(CLOSE.x)
        .top(CLOSE.y)
        .w(CLOSE.size)
        .h(CLOSE.size)
        .on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          this.closing = true;
          this.held = Date.now();
          this.handle.focus();
          cx.notify();
        })
        .on_mouse_up("left", (_e, cx) => {
          cx.stop_propagation();
          const closing = this.closing;
          this.closing = false;
          if (closing) this.close_();
          cx.notify();
        }),
    );
    return el
      .on_size_change((size) => noteFloat(NAME, size))
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.handle.focus();
      })
      .on_mouse_up("left", (_e, cx) => {
        this.closing = false;
        cx.notify();
      })
      .on_key_down((e, cx) => {
        if (keyOf(e) !== "cmd-w") return;
        this.close_();
        cx.stop_propagation();
        cx.notify();
      });
  }
}
