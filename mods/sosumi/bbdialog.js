// BBEdit's dialogs (bbedit.js): the boxes its Text, Tools and Search commands ask their questions in. One
// role, "bb-dialog", draws whichever is asked for (props.dialog) from its entry in DIALOGS: what it is
// called, how big it is, and what is in it and where. Its answer goes to BBEdit's window (bbstate.js),
// which does the work; what it was answered with is kept for the next time it comes up.
//
// Laid out after BBEdit 5.1.1's own (reference/bbedit/bbedit-dlg-*.png, one px for one): the words, their
// order and the buttons are the captures'; the places are read off them by eye, to a few px, not counted.
// Those with a title bar had one (a box that could be moved); the others were plain boxes, as here.
// Left out, where a dialog had more than is done here: Hard Wrap's Philip Bar and its Paragraph
// Indentation; Find's patterns menu, Find All, Extend Selection and all of Multi-File Search.
// Not captured, so FROM MEMORY or ours: Get Info's box.
// Save As…'s box is not in the table: it is Mac OS 9's own, with a list in it (savebox.js).
//
// A field's own caret and selection colour are Herdr's. Tab does not go from one field to the next.

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run, openOverlay } from "herdr";
import { C, largeFamily, charcoal, framed, closeOverlay, setShared } from "./kit.js";
import { pushButton, defaultButton, checkbox, radio, RING } from "./controls.js";
import { answer, SEARCH, KEPT, NOW } from "./bbstate.js";
import SaveBox from "./savebox.js";

const label = (x, y, text) => ({ t: "label", x, y, text });
const check = (x, y, text, k) => ({ t: "check", x, y, text, k });
const pick = (x, y, text, k, v) => ({ t: "radio", x, y, text, k, v });
const field = (x, y, w, k, h = 20) => ({ t: "field", x, y, w, h, k });
const rule = (x, y, h) => ({ t: "rule", x, y, h });
const ONLY = "Selection Only";

// Each: title (none: a plain box), w and h of what is inside the frame, items, buttons [{ label, x, y, w,
// does: what is answered ("cancel" answers nothing), main: Return presses it, needs: a field that must
// not be empty }], values: what it starts with, focus: the field the keys go to.
const TAB_BOX = (name, does) => ({
  title: name,
  w: 364,
  h: 86,
  items: [label(4, 8, name), field(8, 24, 34, "n"), label(52, 27, "spaces per tab"), check(20, 56, ONLY, "only")],
  buttons: [{ label: "Cancel", x: 272, y: 8, w: 80, does: "cancel" }, { label: name, x: 272, y: 46, w: 80, does, main: true }],
  values: { n: "4", only: true },
  focus: "n",
});
const LINES_BOX = (verb, does) => ({
  w: 416,
  h: 132,
  items: [label(8, 8, `${verb} Lines Containing:`), field(8, 28, 400, "find", 38), check(12, 82, "Case Sensitive", "caseSensitive"), check(12, 102, "Grep", "grep")],
  buttons: [{ label: "Cancel", x: 210, y: 100, w: 80, does: "cancel" }, { label: verb, x: 320, y: 100, w: 80, does, main: true, needs: "find" }],
  values: { find: "", caseSensitive: false, grep: false },
  focus: "find",
});
const DIALOGS = {
  "change-case": {
    title: "Change Case",
    w: 320,
    h: 194,
    items: [
      label(4, 8, "Change Case"),
      pick(16, 33, "Upper Case", "how", "upper"),
      pick(16, 49, "Lower Case", "how", "lower"),
      pick(16, 73, "Capitalize Words", "how", "words"),
      pick(16, 89, "Capitalize Sentences", "how", "sentences"),
      pick(16, 105, "Capitalize Lines", "how", "lines"),
      pick(16, 129, "Form Words", "how", "form-words"),
      pick(16, 145, "Form Sentences", "how", "form-sentences"),
      check(16, 169, ONLY, "only"),
    ],
    buttons: [{ label: "Cancel", x: 231, y: 128, w: 80, does: "cancel" }, { label: "Change", x: 231, y: 164, w: 80, does: "change-case", main: true }],
    values: { how: "upper", only: true },
  },
  "hard-wrap": {
    title: "Hard Wrap",
    w: 262,
    h: 172,
    items: [check(12, 10, ONLY, "only"), check(12, 30, "Paragraph Fill", "fill"), label(12, 58, "Break Lines at:"), pick(28, 80, "Window Width", "at", "window"), pick(28, 98, "Character Width:", "at", "width"), field(160, 93, 44, "width")],
    buttons: [{ label: "Cancel", x: 70, y: 138, w: 80, does: "cancel" }, { label: "Hard Wrap", x: 170, y: 138, w: 80, does: "hard-wrap", main: true }],
    values: { only: true, fill: true, at: "width", width: "72" },
    focus: "width",
  },
  "zap-gremlins": {
    title: "Zap Gremlins",
    w: 458,
    h: 138,
    items: [
      label(4, 8, "Zap Action:"),
      check(25, 39, "Filter Line Feeds", "feeds"),
      check(25, 55, "Zap 8-bit Characters", "eight"),
      check(25, 71, "Zap Control Characters", "control"),
      label(247, 8, "Zapped Characters:"),
      rule(238, 34, 56),
      pick(280, 39, "Delete", "how", "delete"),
      pick(280, 55, "Replace with Code", "how", "code"),
      pick(280, 75, "Replace with", "how", "with"),
      field(386, 69, 26, "ch"),
    ],
    buttons: [{ label: "Cancel", x: 266, y: 106, w: 80, does: "cancel" }, { label: "Zap", x: 374, y: 106, w: 80, does: "zap-gremlins", main: true }],
    values: { feeds: true, eight: true, control: true, how: "delete", ch: "•" },
  },
  entab: TAB_BOX("Entab", "entab"),
  detab: TAB_BOX("Detab", "detab"),
  "prefix-suffix": {
    w: 370,
    h: 134,
    items: [pick(16, 12, "Insert", "mode", "insert"), pick(92, 12, "Delete", "mode", "delete"), field(10, 32, 212, "text"), label(10, 66, "at the"), pick(72, 58, "Beginning", "where", "begin"), pick(72, 74, "End", "where", "end"), label(166, 66, "of each line"), check(12, 106, ONLY, "only")],
    buttons: [{ label: "Cancel", x: 278, y: 70, w: 80, does: "cancel" }, { label: "Do It", x: 278, y: 104, w: 80, does: "prefix-suffix", main: true, needs: "text" }],
    values: { mode: "insert", text: "> ", where: "begin", only: true },
    focus: "text",
  },
  sort: {
    w: 344,
    h: 132,
    items: [check(26, 16, "Ignore Leading White Space", "leading"), check(26, 35, "Sort Lines According to Leading Numerals", "numerals"), check(26, 54, "Ignore Character Case", "ignoreCase"), check(26, 73, "Sort in descending order", "descending")],
    buttons: [{ label: "Cancel", x: 168, y: 100, w: 64, does: "cancel" }, { label: "OK", x: 246, y: 100, w: 64, does: "sort", main: true }],
    values: { leading: false, numerals: false, ignoreCase: false, descending: false },
  },
  "copy-lines": LINES_BOX("Copy", "copy-lines"),
  "cut-lines": LINES_BOX("Cut", "cut-lines"),
  "convert-ascii": {
    w: 372,
    h: 164,
    items: [
      label(8, 8, "Convert 8-bit text to 7-bit text:"),
      pick(18, 44, "ß becomes B", "eszett", "B"),
      pick(18, 60, "ß becomes ss", "eszett", "ss"),
      pick(18, 86, "«» becomes \"\"", "guillemets", '"'),
      pick(18, 102, "«» becomes <<>>", "guillemets", "<<"),
      pick(18, 126, "• becomes *", "bullet", "*"),
      pick(18, 142, "• becomes o", "bullet", "o"),
      rule(160, 40, 112),
      pick(180, 44, "Convert Selection", "scope", "selection"),
      pick(180, 60, "Convert Document", "scope", "document"),
      pick(180, 86, "Change In Place", "to", "place"),
      pick(180, 102, "Copy to Clipboard", "to", "clipboard"),
    ],
    buttons: [{ label: "Cancel", x: 178, y: 132, w: 80, does: "cancel" }, { label: "Convert", x: 276, y: 132, w: 80, does: "convert-ascii", main: true }],
    values: { eszett: "B", guillemets: '"', bullet: "*", scope: "selection", to: "place" },
  },
  "go-to-line": {
    title: "Go To Line",
    w: 292,
    h: 96,
    items: [label(48, 52, "Line:"), field(88, 47, 60, "line")],
    buttons: [{ label: "Cancel", x: 198, y: 24, w: 80, does: "cancel" }, { label: "Go To", x: 198, y: 62, w: 80, does: "go-to-line", main: true, needs: "line" }],
    values: { line: "1" },
    focus: "line",
  },
  find: {
    title: "Find",
    w: 524,
    h: 206,
    items: [
      label(10, 10, "Search For:"),
      check(180, 12, "Use Grep", "grep"),
      field(22, 30, 378, "find", 38),
      check(24, 84, "Start at Top", "top"),
      check(24, 100, "Wrap Around", "wrap"),
      check(24, 116, "Backwards", "backwards"),
      check(232, 84, ONLY, "selection"),
      check(232, 108, "Entire Word", "word"),
      check(232, 124, "Case Sensitive", "caseSensitive"),
      label(10, 146, "Replace With:"),
      field(22, 166, 378, "with", 26),
    ],
    buttons: [
      { label: "Find", x: 414, y: 14, w: 96, does: "find", main: true, needs: "find" },
      { label: "Find All", x: 414, y: 42, w: 96, off: true },
      { label: "Replace", x: 414, y: 80, w: 96, does: "replace", needs: "find" },
      { label: "Replace All", x: 414, y: 104, w: 96, does: "replace-all", needs: "find" },
      { label: "Don’t Find", x: 414, y: 138, w: 96, does: "search-set" },
      { label: "Cancel", x: 414, y: 170, w: 96, does: "cancel" },
    ],
    values: {},
    focus: "find",
    search: true,
  },
  info: {
    title: "Get Info",
    w: 320,
    h: 150,
    items: [],
    buttons: [{ label: "OK", x: 242, y: 116, w: 64, does: "cancel", main: true }],
    values: {},
    info: true,
  },
};

/** Brings up one of BBEdit's dialogs. */
export function openBBDialog(name) {
  const d = DIALOGS[name];
  if (!d) return;
  // (While it is up a press is the dialog's own: without this, a press on a button of it that stood over
  // the main window also brought the main window in front of BBEdit's. menubar.js, "asking".)
  setShared("sosumi.stickies.asking", true);
  openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: d.w + (d.title ? 13 : 4), props: { role: "bb-dialog", dialog: name } });
}

const n = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export default class BBDialog {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.name = p.dialog;
    // The Save box is a thing of its own (savebox.js), drawn in this role's place.
    if (this.name === "save-as") {
      this.box = new SaveBox();
      return this.box.init(p, cx);
    }
    const d = (this.d = DIALOGS[this.name]);
    if (!d || !cx) return;
    // It starts as it was last answered; Find, with what was last looked for.
    this.v = { ...d.values, ...(d.search ? SEARCH : KEPT[this.name]) };
    // Selection Only means nothing with nothing selected.
    if ("only" in this.v && !NOW.selected) this.v.only = false;
    if (d.search && !NOW.selected) this.v.selection = false;
    if (this.name === "convert-ascii" && !NOW.selected) this.v.scope = "document";
    this.inputs = {};
    for (const it of d.items) {
      if (it.t !== "field") continue;
      const input = InputState.new({ value: String(this.v[it.k] ?? "") });
      input.on("change", () => {
        this.v[it.k] = input.value();
        cx.notify();
      });
      input.on("submit", () => this.press(d.buttons.find((b) => b.main)));
      this.inputs[it.k] = input;
    }
    const first = () => {
      const input = this.inputs[d.focus];
      if (!input) return;
      input.focus();
      const text = input.value();
      if (text === String(this.v[d.focus] ?? "") && !this.typed) input.set_selected_range({ start: 0, end: text.length });
    };
    first();
    cx.timer.after(150, first);
    cx.timer.after(500, first);
    this.handle = cx.focus_handle();
    // With no field to take the keys, the box itself does: Return and Esc are heard.
    if (!this.inputs[d.focus]) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
  }

  /** The dialog has gone, however it went. */
  close() {
    if (this.box) return this.box.gone();
    setShared("sosumi.stickies.asking", null);
  }

  usable(b) {
    return !b.off && (!b.needs || String(this.v[b.needs] ?? "") !== "");
  }

  press(b) {
    if (!b || !this.usable(b) || this.done) return;
    this.done = true; // (Return is heard by the field and by the box)
    setShared("sosumi.stickies.asking", null);
    closeOverlay(this.id);
    if (b.does !== "cancel") {
      if (this.d.search) Object.assign(SEARCH, this.v);
      else KEPT[this.name] = { ...this.v };
      answer(b.does, { ...this.v });
    }
    run("sosumi.bb-focus"); // the keys go back to the text, and its window takes the answer up
  }

  item(it, i) {
    const at = (el) => div().absolute().left(it.x).top(it.y).child(el);
    if (it.t === "label") return at(charcoal(div()).whitespace_nowrap().text_color(C.black).child(it.text));
    if (it.t === "rule") return div().absolute().left(it.x).top(it.y).w(2).h(it.h).child(div().absolute().left(0).top(0).w(1).h(it.h).bg(C.g7)).child(div().absolute().left(1).top(0).w(1).h(it.h).bg(C.white));
    if (it.t === "check") {
      const off = (it.k === "only" || it.k === "selection") && !NOW.selected;
      return at(checkbox(`bbd-${i}`, it.text, { on: this.v[it.k] === true, disabled: off, onClick: (_e, cx) => ((this.v[it.k] = this.v[it.k] !== true), cx.notify()) }));
    }
    if (it.t === "radio") {
      const off = it.k === "scope" && it.v === "selection" && !NOW.selected;
      return at(radio(`bbd-${i}`, it.text, { on: this.v[it.k] === it.v, disabled: off, onClick: (_e, cx) => ((this.v[it.k] = it.v), cx.notify()) }));
    }
    const input = this.inputs[it.k];
    return div()
      .absolute()
      .left(it.x)
      .top(it.y)
      .w(it.w)
      .h(it.h)
      .border(1)
      .border_color(C.black)
      .bg(C.white)
      .overflow_hidden()
      .on_key_down(() => (this.typed = true))
      .child(
        Input.new(input)
          .absolute()
          .left(3)
          .top(1)
          .w(it.w - 8)
          .h(16)
          .bg("#00000000")
          .font_family(largeFamily())
          .text_size(12)
          .line_height("16px")
          .text_color(C.black),
      );
  }

  // Get Info: what the document and the selection hold. (Ours: BBEdit's own box was not captured.)
  infoItems() {
    const row = (y, name, a, b) => [label(16, y, name), label(150, y, a), label(236, y, b)];
    return [
      label(16, 10, NOW.name),
      label(150, 34, "Selection"),
      label(236, 34, "Document"),
      ...row(54, "Characters:", n(NOW.sel.chars), n(NOW.all.chars)),
      ...row(72, "Words:", n(NOW.sel.words), n(NOW.all.words)),
      ...row(90, "Lines:", n(NOW.sel.lines), n(NOW.all.lines)),
      label(16, 118, `Line breaks: ${{ mac: "Macintosh", unix: "Unix", dos: "DOS" }[NOW.breaks]}`),
    ];
  }

  render(cx) {
    if (this.box) return this.box.render(cx);
    const d = this.d;
    if (!d) return div();
    const items = d.info ? this.infoItems() : d.items;
    let body = div().relative().w(d.w).h(d.h).bg(C.g2);
    body = body.children(items.map((it, i) => this.item(it, i)));
    for (const [i, b] of d.buttons.entries()) {
      const o = { width: b.w, disabled: !this.usable(b), onClick: () => this.press(b) };
      // The button Return presses has the ring, unless it cannot be pressed.
      body = body.child(
        b.main && this.usable(b)
          ? div()
              .absolute()
              .left(b.x - RING)
              .top(b.y - RING)
              .child(defaultButton(`bbd-b${i}`, b.label, o))
          : div().absolute().left(b.x).top(b.y).child(pushButton(`bbd-b${i}`, b.label, o)),
      );
    }
    const box = d.title
      ? framed({ id: "bb-dialog", title: d.title, active: true }, body)
      : div()
          .relative()
          .w(d.w + 4)
          .h(d.h + 4)
          .bg(C.black)
          .child(div().absolute().left(1).top(1).w(d.w + 2).h(d.h + 2).bg(C.g2).child(div().absolute().left(0).top(0).right(0).h(1).bg(C.white)).child(div().absolute().left(0).top(0).bottom(0).w(1).bg(C.white)).child(div().absolute().right(0).top(0).bottom(0).w(1).bg(C.g7)).child(div().absolute().left(0).right(0).bottom(0).h(1).bg(C.g7)).child(div().absolute().left(1).top(1).child(body)));
    return div()
      .id("bb-dialog-root")
      .w(d.w + (d.title ? 13 : 4))
      .track_focus(this.handle)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (e.key === "escape") this.press(d.buttons.find((b) => b.does === "cancel"));
        else if (e.key === "enter") this.press(d.buttons.find((b) => b.main));
        else return;
        cx.stop_propagation();
      })
      .child(box);
  }
}
