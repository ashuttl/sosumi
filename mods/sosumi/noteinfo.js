// Stickies' Note Info box: when the front note was made, and when what is
// written on it was last changed. props { note: its id }. OK, Return or Esc
// puts it away.
//
// Measured from Note Info in a Mac OS 9 screenshot (reference/
// stickies-note-info-2x.png, kept with the fonts' sources): the box (kit.js),
// Stickies' icon, the two lines in Geneva 10, and the OK button in its ring
// (controls.js), each where the screenshot has it. The dates are written as
// it wrote them: "Sun, Nov 8, 2026, 3:31 PM".
//
// A note made before the day it was first written on was recorded has only
// the day it was made, which is in its name; that is shown for both.

import { div } from "gpui-kit";
import { props, run } from "herdr";
import { geneva, icon, dialog, DIALOG_FRAME, closeOverlay, setShared } from "./kit.js";
import { defaultButton } from "./controls.js";
import { createdOf, modifiedOf } from "./stickies.js";
import { clockPrefs, dateText, timeText } from "./clock.js";

// What is in the box, in px.
const W = 497;
const H = 139;
export const NOTE_INFO_WIDTH = W + DIALOG_FRAME.w;

/**
 * A time as Note Info wrote it: "Sun, Nov 8, 2026, 3:31 PM". The date is always the abbreviated one, as it
 * was there and in the Finder's lists; the time is by the clock the Date & Time control panel has set
 * (12 or 24 hour, with AM/PM or without: clock.js). Call from render.
 */
export function when(ms) {
  if (!ms) return "\u2014";
  const d = new Date(ms);
  const p = clockPrefs();
  return `${dateText(d, p, "abbrev")}, ${timeText(d, p, { seconds: false, weekday: false })}`;
}

export default class NoteInfo {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.note = p.note;
    this.handle = cx.focus_handle();
    this.handle.focus();
    // Stickies' icon may not have been shown before: draw again once it is loaded.
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
    cx.timer.every(1000, (cx) => cx.notify());
  }

  // Put away however it is: Stickies is no longer showing a box.
  close() {
    setShared("sosumi.stickies.asking", null);
  }

  done() {
    this.close();
    closeOverlay(this.id);
    // The keys go back to the note.
    run("sosumi.sticky-focus");
  }

  render() {
    // A line of Geneva 10 whose capitals start `top` px down.
    const text = (left, top, value) => geneva(div()).absolute().left(left).top(top - TEXT_RISE).whitespace_nowrap().child(value);
    const body = div()
      .id("note-info")
      .relative()
      .w(W)
      .h(H)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key !== "enter" && e.key !== "escape") return;
        this.done();
        cx.stop_propagation();
      })
      .child(div().absolute().left(24).top(14).child(icon("stickies-32", 32)))
      .child(text(73, 16, "Created:"))
      .child(text(178, 16, when(createdOf(this.note))))
      .child(text(73, 42, "Last Modified:"))
      .child(text(178, 42, when(modifiedOf(this.note))))
      .child(div().absolute().left(409).top(102).child(defaultButton("note-info-ok", "OK", { onClick: () => this.done() })));
    return dialog({ id: "note-info", title: "Note Info" }, body).on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}

// From the top of a line of Geneva 10 to the top of its capitals.
const TEXT_RISE = 2;
