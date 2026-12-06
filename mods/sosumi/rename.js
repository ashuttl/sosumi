// The box that asks for a tab's or a space's name: props { what: "tab" |
// "space", id, value }. Return, or the Rename button, gives it that name;
// Cancel and Esc put the box away. A name left empty gives the tab its
// number back, or the space the name of where it is, as Herdr has it.
//
// Measured from the box a Mac OS 9 Save dialog brings up for New Folder
// (reference/new-folder-dialog-2x.png: "Name of new folder:", a field,
// Cancel and Create), which is the same question. It is one of the old white
// dialog boxes, not a gray Platinum one:
// - 216 x 102 in a black line, with a shadow one px wide down its right and
//   along its foot, starting two px in. Inside the line: #bbbbbb along the
//   top and down the left; #999999 then #555555 down the right and along the
//   foot.
// - The words in Charcoal, 18 px in, their capitals 17 px down.
// - The field 15 px in and 36 down, 183 x 22 in a black line, white inside;
//   its text starts 5 px in, on a 16 px line 3 px down.
// - Cancel 16 px in and 67 down, 60 wide; the button Return presses 135 px
//   in at the same height, 60 wide, in its ring, whose right side is in line
//   with the field's.
//
// Not measured: the field's own selection colour and caret are Herdr's.

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run } from "herdr";
import { C, largeFamily, charcoal, RENAME_BOX, closeOverlay } from "./kit.js";
import { pushButton, defaultButton, RING } from "./controls.js";

const { w: W, h: H } = RENAME_BOX;
const LINES = { light: "#bbbbbb", mid: "#999999", dark: "#555555" };
const FIELD = { x: 15, y: 36, w: 183, h: 22 };

export default class Rename {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.text = p.value ?? "";
    this.input = InputState.new({ value: this.text });
    // The name there now is selected, as "untitled folder" was: typing replaces it.
    if (this.text) this.input.set_selected_range({ start: 0, end: this.text.length });
    this.input.on("change", () => {
      this.text = this.input.value();
    });
    this.input.on("submit", () => this.rename());
    this.input.focus();
    // The field may not be there to take the keys yet: again a moment later, with the name selected
    // again if nothing has been typed.
    const again = () => {
      this.input.focus();
      if (this.text && this.input.value() === (p.value ?? "")) this.input.set_selected_range({ start: 0, end: this.text.length });
    };
    cx.timer.after(150, again);
    cx.timer.after(600, again);
    this.handle = cx.focus_handle();
  }

  rename() {
    const p = props() ?? {};
    closeOverlay(this.id);
    run(p.what === "space" ? "space.rename" : "tab.rename", { id: p.id, name: this.text.trim() });
  }

  render() {
    const p = props() ?? {};
    // Inside the black line: 214 x 100.
    const inside = div()
      .absolute()
      .left(1)
      .top(1)
      .w(W - 2)
      .h(H - 2)
      .bg(C.white)
      .child(div().absolute().left(0).top(0).right(0).h(1).bg(LINES.light))
      .child(div().absolute().left(0).top(0).bottom(0).w(1).bg(LINES.light))
      .child(div().absolute().right(1).top(1).bottom(1).w(1).bg(LINES.mid))
      .child(div().absolute().left(2).right(1).bottom(1).h(1).bg(LINES.mid))
      .child(div().absolute().left(1).bottom(1).w(1).h(1).bg(LINES.light))
      .child(div().absolute().right(0).top(1).bottom(0).w(1).bg(LINES.dark))
      .child(div().absolute().left(1).right(0).bottom(0).h(1).bg(LINES.dark));
    const field = div()
      .absolute()
      .left(FIELD.x)
      .top(FIELD.y)
      .w(FIELD.w)
      .h(FIELD.h)
      .border(1)
      .border_color(C.black)
      .bg(C.white)
      .overflow_hidden()
      .child(
        Input.new(this.input)
          .absolute()
          .left(3)
          .top(2)
          .w(FIELD.w - 8)
          .h(16)
          .bg("#00000000")
          .font_family(largeFamily())
          .text_size(12)
          .line_height("16px")
          .text_color(C.black),
      );
    const box = div()
      .absolute()
      .left(0)
      .top(0)
      .w(W)
      .h(H)
      .bg(C.black)
      .child(inside)
      .child(
        charcoal(div())
          .absolute()
          .left(17) // Charcoal's N starts a px in from where its line does
          .top(14)
          .whitespace_nowrap()
          .text_color(C.black)
          .child(p.what === "space" ? "Name of space:" : "Name of tab:"),
      )
      .child(field)
      .child(div().absolute().left(16).top(67).child(pushButton("rename-cancel", "Cancel", { width: 60, onClick: () => closeOverlay(this.id) })))
      .child(
        div()
          .absolute()
          .left(135 - RING)
          .top(67 - RING)
          .child(defaultButton("rename-ok", "Rename", { width: 60, onClick: () => this.rename() })),
      );
    return div()
      .id("rename")
      .relative()
      .w(W + 1)
      .h(H + 1)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape") closeOverlay(this.id);
        else if (e.key === "enter") this.rename();
        else return;
        cx.stop_propagation();
      })
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      // The shadow: one px down the right and along the foot, starting two px in.
      .child(div().absolute().left(2).top(2).right(0).bottom(0).bg(C.black))
      .child(box);
  }
}
