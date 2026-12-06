// Stickies' Text Style box: the font and size the front note is written in.
// props { note: its id }. OK, or Return, gives the note that type; Cancel, or
// Esc, leaves it as it was.
//
// Measured from Text Style in a Mac OS 9 screenshot (reference/
// stickies-text-style-2x.png): the box (kit.js: a dialog box, white inside),
// "Font:" and "Size:" in Geneva 10, their two pop-up menu buttons, and Cancel
// and OK. The pop-up menu buttons are the small ones, 16 px tall with their
// names in Geneva 10 (the Appearance control panel's are 20, in Charcoal):
// their ends are that screenshot's own px (icons/small-popup-left.svg,
// -right.svg), with a white line, twelve rows of gray, a line of shade and
// the outline between. Each one's menu is the small menu the Control Strip's
// modules have (reference/stickies-font-menu-2x.png: Geneva 10 on 13 px
// rows, a bullet at what is chosen now), lying with that item on the button.
//
// Left out, as nothing here can do them: the eight check boxes of Style
// (Plain, Bold, Italic, Underline, Outline, Shadow, Condensed, Extended).
// Herdr's text field draws a font as it is. So the box is that much shorter:
// the buttons stand as far under Size as they stood under the check boxes.
// And the menus list only what there are pixel fonts for (stickies.js:
// NOTE_FONTS), where Mac OS 9 listed every font installed and six sizes.

import { div } from "gpui-kit";
import { props, run } from "herdr";
import { C, geneva, icon, dialog, DIALOG_FRAME, openMenu, zoom, closeOverlay, shared, setShared, SMALL_MENU } from "./kit.js";
import { pushButton, defaultButton, RING } from "./controls.js";
import { noteOf, typeOf, setNote, setAsking, NOTE_FONTS } from "./stickies.js";

// What is in the box, in px: as measured, less the 60 px the check boxes took.
const W = 228;
const H = 108;
export const TEXT_STYLE_WIDTH = W + DIALOG_FRAME.w;
const FONT = { x: 60, y: 16, w: 160 };
const SIZE = { x: 60, y: 41, w: 61 };
const LABELS = { font: 29, size: 28 }; // where "Font:" and "Size:" start
const BUTTONS = 76;
const CAP = { left: 3, right: 19, h: 16 };
// The type chosen in the box and not yet given to the note: { note, font, size }. A shared value, since a
// pop-up's menu is another copy of the mod and says what was chosen through one.
const DRAFT = "sosumi.stickies.style";

// From the top of a line of Geneva 10 to the top of its capitals.
const TEXT_RISE = 2;

/** A small pop-up menu button, `w` wide, saying `label`; a press brings up its menu (`items`, the one at `at` chosen now) with that item on the button. */
function smallPopup(id, w, label, items, at) {
  const middle = div()
    .absolute()
    .top(0)
    .left(CAP.left)
    .w(w - CAP.left - CAP.right)
    .h(CAP.h)
    .flex()
    .flex_col()
    .child(div().h(1).flex_none().bg(C.black))
    .child(div().h(1).flex_none().bg(C.white))
    .child(div().flex_1().min_h(0).bg(C.g2))
    .child(div().h(1).flex_none().bg(C.g5))
    .child(div().h(1).flex_none().bg(C.black));
  return div()
    .relative()
    .flex_none()
    .w(w)
    .h(CAP.h)
    .child(div().absolute().top(0).left(0).child(icon("small-popup-left", CAP.left, CAP.h)))
    .child(middle)
    .child(div().absolute().top(0).right(0).child(icon("small-popup-right", CAP.right, CAP.h)))
    .child(
      geneva(div())
        .absolute()
        .left(6)
        .top(4 - TEXT_RISE)
        .w(w - CAP.right - 8)
        .overflow_hidden()
        .whitespace_nowrap()
        .text_color(C.black)
        .child(label),
    )
    .child(
      div()
        .id(id)
        .absolute()
        .top(0)
        .left(0)
        .size_full()
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          if (!e.bounds) return;
          const z = zoom();
          // The item chosen now lies on the button, its name over the button's.
          openMenu(
            items.map((it, i) => ({ label: it.label, checked: i === at, shortcut: null, act: it.act })),
            { x: e.bounds.x - (SMALL_MENU.lead - 6 + SMALL_MENU.frame) * z, y: e.bounds.y + (1 - SMALL_MENU.frame - Math.max(0, at) * SMALL_MENU.row) * z },
            { small: true, minWidth: w },
          );
        }),
    );
}

export default class TextStyle {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.note = p.note;
    const t = typeOf(noteOf(this.note));
    setShared(DRAFT, { note: this.note, font: t.font, size: t.size });
    this.handle = cx.focus_handle();
    this.handle.focus();
    // The buttons' ends may not have been shown before: draw again once they are loaded.
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
  }

  // What is chosen in the box now: the draft, if it is this note's, as a type the note could have.
  chosen() {
    const d = shared(DRAFT);
    return typeOf(d && d.note === this.note ? d : noteOf(this.note));
  }

  // Put away however it is: Stickies is no longer showing a box.
  close() {
    setAsking(false);
    setShared(DRAFT, null);
  }

  done(apply) {
    if (apply) {
      const t = this.chosen();
      setNote(this.note, { font: t.font, size: t.size });
    }
    this.close();
    closeOverlay(this.id);
    // The keys go back to the note.
    run("sosumi.sticky-focus");
  }

  render() {
    const now = this.chosen();
    const fonts = Object.keys(NOTE_FONTS);
    const sizes = Object.keys(NOTE_FONTS[now.font]).map(Number);
    // A font chosen keeps the size if it has it, and otherwise takes the nearest it has.
    const near = (font, size) => {
      const has = Object.keys(NOTE_FONTS[font]).map(Number);
      return has.includes(size) ? size : has.reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
    };
    const fontItems = fonts.map((f) => ({ label: f, act: { shared: [DRAFT, { note: this.note, font: f, size: near(f, now.size) }] } }));
    const sizeItems = sizes.map((s) => ({ label: String(s), act: { shared: [DRAFT, { note: this.note, font: now.font, size: s }] } }));
    // A label in Geneva 10 starting `left` px in, its capitals `top` px down.
    const label = (left, top, value) =>
      geneva(div())
        .absolute()
        .left(left)
        .top(top - TEXT_RISE)
        .whitespace_nowrap()
        .text_color(C.black)
        .child(value);
    const body = div()
      .id("text-style")
      .relative()
      .w(W)
      .h(H)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "enter") this.done(true);
        else if (e.key === "escape") this.done(false);
        else return;
        cx.stop_propagation();
      })
      .child(label(LABELS.font, FONT.y + 4, "Font:"))
      .child(div().absolute().left(FONT.x).top(FONT.y).child(smallPopup("text-style-font", FONT.w, now.font, fontItems, fonts.indexOf(now.font))))
      .child(label(LABELS.size, SIZE.y + 4, "Size:"))
      .child(div().absolute().left(SIZE.x).top(SIZE.y).child(smallPopup("text-style-size", SIZE.w, String(now.size), sizeItems, sizes.indexOf(now.size))))
      .child(div().absolute().left(65).top(BUTTONS).child(pushButton("text-style-cancel", "Cancel", { width: 58, onClick: () => this.done(false) })))
      .child(
        div()
          .absolute()
          .left(145 - RING)
          .top(BUTTONS - RING)
          .child(defaultButton("text-style-ok", "OK", { width: 58, onClick: () => this.done(true) })),
      );
    return dialog({ id: "text-style", title: "Text Style" }, body).on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
