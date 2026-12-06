// An alert: a question that must be answered before anything else. props
// { message, ok, command, alt, altCommand, altWidth }: ok is the name on the
// button Return presses and command what it runs; alt and altCommand, if
// given, are a third button at the left (as "Don\u2019t Save" is), altWidth
// px wide. Cancel and Esc do
// nothing but put the alert away; Command-D presses the third button.
//
// One that is not Stickies' (props.plain: Herdr asking before a space is
// closed, kit.js) gives `run`, [command, args], in place of `command`. It may
// be something said, not asked: `cancel: false` leaves Cancel out, and
// `copy`, a line of text, puts a Copy button where Cancel would be, which
// copies that line and leaves the alert up. `other` and `otherCommand` put a
// button of that name where Cancel would be, which runs that command (the
// Save box's "Replace existing…?", savebox.js: Replace there, and Cancel the
// button Return presses). `sign` is the sign it wears, in
// the caution sign's place: "stop" for something that has failed, "note" for
// something that is only being told (both measured: reference/alert-stop-2x.png,
// alert-note-2x.png); otherwise the caution sign, for a question about
// something that cannot be undone, or a warning.
//
// Measured from the alert Stickies shows when a note is closed, in a Mac OS 9
// screenshot (reference/stickies-close-alert-2x.png, kept with the fonts'
// sources): the box (kit.js), the caution sign 23 px in and 13 down, the
// words in Charcoal on 16 px lines starting 76 px in with their capitals 16
// px down, and the buttons 13 px from the foot: the one Return presses 13 px
// from the right in its ring, Cancel 13 px left of it, the third 73 px in
// from the left. Cancel and Save are 60 px wide there and Don\u2019t Save 85,
// which no one rule gives: so a button here is 60 px, or its name and 16 if
// that is more, unless it is told its width.
//
// It answers to the program that asked by running a command, so that the
// answer is heard wherever that program listens.

import { div } from "gpui-kit";
import { props, run } from "herdr";
import { charcoal, icon, textWidth, alertBox, ALERT_FRAME, ALERT_INSIDE, closeOverlay, setShared, keyOf } from "./kit.js";
import { pushButton, defaultButton, RING } from "./controls.js";

// What is in the box, in px.
const W = ALERT_INSIDE;
const H = 123; // with three lines of words, as measured; a line more is 16 px more
export const ALERT_WIDTH = W + ALERT_FRAME.w;
const WORDS = { left: 76, top: 13, right: 13, line: 16 };
const EDGE = 13; // from the buttons to the foot and the right side, and between the two at the right
const width = (name, told) => told ?? Math.max(60, textWidth(name) + 16);

/** The words broken into lines no wider than `room` px, between words. */
function lines(text, room) {
  const out = [];
  for (const paragraph of String(text).split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const longer = line ? `${line} ${word}` : word;
      if (line && textWidth(longer) > room) {
        out.push(line);
        line = word;
      } else line = longer;
    }
    out.push(line);
  }
  return out;
}

export default class Alert {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.handle = cx.focus_handle();
    this.handle.focus();
    // The caution sign may not have been shown before: draw again once it is loaded.
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
    cx.timer.every(1000, (cx) => cx.notify());
  }

  // Put away however it is: the program that asked is no longer waiting.
  close() {
    if (!props()?.plain) setShared("sosumi.stickies.asking", null);
  }

  answer(command) {
    const plain = props()?.plain;
    this.close();
    closeOverlay(this.id);
    if (Array.isArray(command)) run(command[0], command[1] ?? {});
    // (Cancel gives the keys back to who asked: a note, or whoever `cancelCommand` names.)
    else if (command || !plain) run(command ?? props()?.cancelCommand ?? "sosumi.sticky-focus");
  }

  render() {
    const p = props() ?? {};
    const ok = p.ok ?? "OK";
    const words = lines(p.message ?? "", W - WORDS.left - WORDS.right);
    const h = H + Math.max(0, words.length - 3) * WORDS.line;
    let body = div()
      .id("alert")
      .relative()
      .w(W)
      .h(h)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "enter") this.answer(p.run ?? p.command);
        else if (e.key === "escape") this.answer();
        else if (keyOf(e) === "cmd-d" && p.alt) this.answer(p.altCommand);
        else return;
        cx.stop_propagation();
      })
      .child(
        div()
          .absolute()
          .left(23)
          .top(13)
          .child(icon(p.sign === "stop" || p.sign === "note" ? p.sign : "caution", 32)),
      );
    words.forEach((line, i) => {
      body = body.child(
        charcoal(div())
          .absolute()
          .left(WORDS.left)
          .top(WORDS.top + i * WORDS.line)
          .whitespace_nowrap()
          .child(line),
      );
    });
    if (p.alt) body = body.child(div().absolute().left(73).bottom(EDGE).child(pushButton("alert-alt", p.alt, { width: width(p.alt, p.altWidth), onClick: () => this.answer(p.altCommand) })));
    const second = p.copy
      ? pushButton("alert-copy", this.copied ? "Copied" : "Copy", {
          width: width("Copied"),
          onClick: (_e, cx) => {
            cx.write_to_clipboard(p.copy);
            this.copied = true;
            cx.notify();
          },
        })
      : p.other
        ? pushButton("alert-other", p.other, { width: width(p.other), onClick: () => this.answer(p.otherCommand) })
        : p.cancel === false
          ? null
          : pushButton("alert-cancel", "Cancel", { width: width("Cancel"), onClick: () => this.answer() });
    if (second)
      body = body.child(
        div()
          .absolute()
          .right(EDGE + width(ok) + EDGE)
          .bottom(EDGE)
          .child(second),
      );
    body = body
      .child(div().absolute().right(EDGE - RING).bottom(EDGE - RING).child(defaultButton("alert-ok", ok, { width: width(ok), onClick: () => this.answer(p.run ?? p.command) })));
    return alertBox(body).on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
