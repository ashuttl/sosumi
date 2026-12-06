// SimpleText's Find and Replace boxes (Edit > Find…, Replace…), after the real ones in Mac OS 9.0.4
// (reference/sweep/simpletext-find.png, simpletext-replace.png): a dialog box with a bare title bar, 372
// px wide. "Find what?" over a field; in Replace, "Replace with what?" over a second; two check boxes,
// Case Sensitive and Wrap-Around Search; Cancel and Find, or Replace All, Cancel and Replace.
//
// Measured, in px from the box's inside top left: the first label at 15, 18 and its field at 12, 34 (350
// by 21); in Replace the second label at 15, 62 and its field at 12, 78; the check boxes 16 and 200 in, 36
// under the last field's top; the buttons 36 under those, Cancel 201 in (72 wide) and the button Return
// presses 284 in (74), Replace All 16 in (86).
//
// The box only asks: what it is told is kept here (FIND), where SimpleText's window finds it when the box
// sends "sosumi.text-find-go", "text-replace-go" or "text-replace-all" (simpletext.js: edit).

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run, checking } from "herdr";
import { C, charcoal, largeFamily, dialog, closeOverlay } from "./kit.js";
import { pushButton, defaultButton, checkbox, RING } from "./controls.js";

/** What Find was last asked for, and how: kept for Find Again and for the box the next time. */
export const FIND = { what: "", with: "", cs: false, wrap: false };
export const TEXT_FIND = { w: 362, find: 140, replace: 184 };

export default class TextFind {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.replace = p.kind === "replace";
    this.cs = FIND.cs;
    this.wrap = FIND.wrap;
    this.what = FIND.what;
    this.with = FIND.with;
    if (!cx || checking()) return;
    this.a = InputState.new({ value: this.what });
    if (this.what) this.a.set_selected_range({ start: 0, end: this.what.length });
    this.a.on("change", () => {
      this.what = this.a.value();
      cx.notify();
    });
    this.a.on("submit", () => this.go(this.replace ? "replace-go" : "find-go"));
    if (this.replace) {
      this.b = InputState.new({ value: this.with });
      this.b.on("change", () => (this.with = this.b.value()));
      this.b.on("submit", () => this.go("replace-go"));
    }
    const again = () => this.a.focus();
    again();
    cx.timer.after(150, again);
    cx.timer.after(600, again);
  }

  go(c) {
    if (!this.what) return;
    Object.assign(FIND, { what: this.what, with: this.with, cs: this.cs, wrap: this.wrap });
    closeOverlay(this.id);
    run(`sosumi.text-${c}`);
  }

  render() {
    const cancel = () => {
      closeOverlay(this.id);
      run("sosumi.text-focus");
    };
    const field = (state, y) => {
      let el = div().absolute().left(12).top(y).w(350 - 12).h(21).border(1).border_color(C.black).bg(C.white).overflow_hidden();
      if (state) el = el.child(Input.new(state).absolute().left(3).top(1).w(326).h(16).bg("#00000000").font_family(largeFamily()).text_size(12).line_height("16px").text_color(C.black));
      return el;
    };
    const tick = (id, label, x, y, key) =>
      div()
        .absolute()
        .left(x)
        .top(y)
        .child(
          checkbox(id, label, {
            on: this[key],
            onClick: (_e, cx) => {
              this[key] = !this[key];
              cx?.notify();
            },
          }),
        );
    const last = this.replace ? 78 : 34;
    const tall = this.replace ? TEXT_FIND.replace : TEXT_FIND.find;
    let body = div()
      .relative()
      .w(TEXT_FIND.w)
      .h(tall)
      .child(charcoal(div()).absolute().left(15).top(16).whitespace_nowrap().child("Find what?"))
      .child(field(this.a, 34))
      .child(tick("tf-case", "Case Sensitive", 16, last + 36, "cs"))
      .child(tick("tf-wrap", "Wrap-Around Search", 200, last + 36, "wrap"))
      .child(div().absolute().left(201).top(last + 70).child(pushButton("tf-cancel", "Cancel", { width: 72, onClick: cancel })))
      .child(
        div()
          .absolute()
          .left(284 - RING)
          .top(last + 70 - RING)
          .child(defaultButton("tf-go", this.replace ? "Replace" : "Find", { width: 74, onClick: () => this.go(this.replace ? "replace-go" : "find-go") })),
      );
    if (this.replace)
      body = body
        .child(charcoal(div()).absolute().left(15).top(60).whitespace_nowrap().child("Replace with what?"))
        .child(field(this.b, 78))
        .child(div().absolute().left(16).top(last + 70).child(pushButton("tf-all", "Replace All", { width: 86, onClick: () => this.go("replace-all") })));
    return dialog({ id: "tf", title: "" }, body)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (e.key !== "escape") return;
        cancel();
        cx.stop_propagation();
      });
  }
}
