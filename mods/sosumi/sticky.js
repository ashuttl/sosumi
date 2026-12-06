// One of Stickies' notes: a small window of coloured paper that floats over
// the work, with real text on it that you type. props { note: its id }.
// What Stickies is, and where notes are kept, is in stickies.js.
//
// Measured from Stickies in a Mac OS 9 screenshot (reference/stickies-2x.png,
// and of a note of each colour, stickies-colours-2x.png, kept with the fonts'
// sources). A note is paper with a one-px edge: all round in the note's
// darker shade while it is the front window, and otherwise white along the
// top and left and the darker shade along the right and bottom (so a black
// and white note behind is white with a black line down its right and along
// its bottom). Its top nine px are its title bar, which shows only on the
// front note: a checkerboard of the paper and the darker shade, with the
// close box four px in from the left and the zoom box four px in from the
// right. The text is Geneva 9 on lines 12 px apart (until Text Style gives
// the note another font or size: textstyle.js), four px in from the
// edge, its first line's capitals 13 px down. The front note has the grow
// mark in its bottom right corner, lying over the edge. A note has no
// shadow.
//
// It works as a Stickies note did:
// - Click it and it is the front window: its title bar shows, the menu bar
//   becomes Stickies', and every note comes in front of Herdr's windows.
//   Click anything of Herdr's and the notes are behind again (wm.js). The
//   first click on a note that is behind only brings it forward, as the
//   first click on a window behind did.
// - Drag its title bar to move it, drag the grow mark to size it: an
//   outline follows, as for every window here (drag.js).
// - Double-click the title bar and it rolls up to that bar, showing its
//   first line; again, and it rolls down.
// - The zoom box makes the note the size of what is written on it; again,
//   and it is the size it was before. (If more has been written since, it
//   fits that first.) A size given with the grow mark is the one it goes
//   back to from then on. The note keeps its width where the writing fills
//   its lines, and is made as tall as they take; where no line reaches
//   across, it is drawn in to the longest.
// - The close box throws the note away. If anything is written on it,
//   Stickies' alert comes up first: Save puts the writing in a text file
//   (asked for with the Mac's own Save box) and then the note goes, Don't
//   Save just lets it go, Cancel keeps it.
//
// From memory, not measured: how a rolled-up note looked (Andrew remembers it
// rolling up, and so it does; the emulator's Stickies would not), how much
// room the zoom box left round the text, and whether it ever made a note
// wider. That it sized a note to its writing and back is as Andrew
// described it.
//
// The text is Herdr's own text field, so typing, selecting, the clipboard
// keys and undo are the Mac's of today. What is typed is saved as you go.
// The field has no margins and leaves a strip clear down its right side, so
// it is placed and widened by hand until the text sits, and wraps, where the
// screenshot's does (checked line by line against it).

import { div } from "gpui-kit";
import { TextareaState, Textarea } from "gpui-base";
import { props, nextCommand, openOverlay, run, window as appWindow } from "herdr";
import { C, geneva9, icon, zoom, device, shared, setShared, closeOverlay, menuUp, keyOf } from "./kit.js";
import { floatHandle, floatGrowHandle, noteFloat, alsoMoves, floatClick } from "./drag.js";
import { NOTE_INFO_WIDTH } from "./noteinfo.js";
import { TEXT_STYLE_WIDTH } from "./textstyle.js";
import { ALERT_WIDTH } from "./alert.js";
import { stickyName, running, noteIds, noteOf, typeOf, setNote, setSize, backOf, setBack, spotOf, colorOf, textOf, saveText, front, setFront, noteLast, removeSticky, asking, setAsking, LEAST } from "./stickies.js";

const BAR = 9; // the title bar, inside the edge
const PAD = 4; // from the edge to the text, left and right
const RESERVE = 12;
const FOOT = 2; // under the last line, when the note is sized to its writing: as much as is over the first
const TILE = 2048; // how wide the picture of its pattern is (icons/sticky-bar-*.svg): wider than any note

/**
 * How many lines a paragraph takes in `room` px, broken as Herdr's text
 * field breaks it: after a space where it can, and otherwise wherever the
 * line is full. wide: (ch) => a character's width in the note's type.
 */
export function linesOf(text, room, wide) {
  let lines = 1;
  let width = 0;
  let word = -1; // how much of the line there was before the word now being written, or -1 in the line's first word
  let before = "";
  for (const ch of text) {
    if (before === " " && ch !== " ") word = width;
    const w = wide(ch);
    width += w;
    if (width > room && width > w) {
      lines++;
      if (word > 0) width -= word;
      else width = w;
      word = -1;
    }
    before = ch;
  }
  return lines;
}

const clicked = {}; // when each note's bar was last clicked, for the second click of two

export default class Sticky {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.note;
    this.overlay = p.overlay;
    this.name = stickyName(this.id);
    // Is this the note whole and in front, or one of the pieces of it that show while it is behind (wm.js)?
    this.top = p.wm?.top === true;
    if (this.overlay) setShared(`sosumi.${this.name}.open`, this.overlay);
    this.field = TextareaState.new({ value: textOf(this.id) });
    this.dirty = false;
    this.typed = 0;
    this.saved = textOf(this.id); // what is kept, as last seen while drawing
    this.field.on("change", () => {
      // Only writing done here counts: a showing that has only been brought up to date has nothing to save.
      if (this.field.value() === this.saved) return;
      this.dirty = true;
      this.typed = Date.now();
    });
    // The keys coming to the note do not bring it to the front: they come back to it when a menu closes, and
    // by then something else may have been put in front (a window opened from that menu). Only a press does.
    this.field.on("blur", () => this.save());
    // What is typed is saved once the typing pauses (and when the note is left, moved or closed).
    cx.timer.every(500, (cx) => {
      if (this.dirty && Date.now() - this.typed > 400) this.save();
      // A note behind is shown by other copies than the one it is written in (wm.js): they follow what is kept.
      else if (!this.dirty && front() !== this.id && this.field.value() !== this.saved) this.field.set_value(this.saved);
      // Coming to the front shows art the note may not have shown before (see settle): draw again once it is there.
      const now = front() === this.id;
      if (now !== this.wasFront) this.settle(cx);
      this.wasFront = now;
    });
    // The front note takes the keys: when it is new, and when it comes back from being moved.
    if (front() === this.id) {
      this.field.focus();
      cx.timer.after(250, () => {
        if (front() === this.id) this.field.focus();
      });
    }
    this.settle(cx);
    // Thrown away, opened again somewhere else, or Stickies has quit (seen as it was last drawn): this copy
    // closes itself. It is not left to whoever opened it, who may not know which window it is.
    cx.timer.every(100, () => {
      if (this.gone) closeOverlay(this.overlay);
    });
    // Stickies' menus speak to the front note ("sosumi.sticky-copy" and so on).
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!c.startsWith("sticky-") || front() !== this.id) continue;
        try {
          this.command(c.slice(7), cx);
        } catch (e) {
          console.log(`sosumi sticky: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
  }

  // A note's art is loaded the first time it is shown, a moment after the note is drawn: draw again once it is there.
  settle(cx) {
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
  }

  close() {
    this.save();
    if (shared(`sosumi.${this.name}.open`) === this.overlay) setShared(`sosumi.${this.name}.open`, null);
  }

  // Keeps what has been written here. A copy that has not been written in keeps nothing: it would put back
  // what the note said when the copy was opened.
  save() {
    if (!this.dirty) return;
    this.dirty = false;
    // A note that has been thrown away has nothing to keep: saving now would leave its writing behind.
    if (!noteIds().includes(this.id)) return;
    saveText(this.id, this.field.value());
  }

  toFront() {
    setFront(this.id);
    noteLast(this.id);
  }

  // What the Edit menu and the menu bar ask of the front note.
  command(c, cx) {
    const f = this.field;
    const text = f.value();
    const sel = f.selected_range();
    const picked = text.slice(sel.start, sel.end);
    if (c === "focus") f.focus();
    else if (c === "select-all") {
      f.focus();
      f.set_selected_range({ start: 0, end: text.length });
    } else if (c === "copy") {
      if (picked) cx.write_to_clipboard(picked);
    } else if (c === "cut") {
      if (!picked) return;
      cx.write_to_clipboard(picked);
      f.replace("");
    } else if (c === "clear") {
      if (picked) f.replace("");
    } else if (c === "paste") {
      const clip = cx.read_from_clipboard();
      if (clip) f.replace(clip);
    } else if (c === "close") this.ask();
    else if (c === "zoom") this.fitOrBack();
    else if (c === "info") {
      this.save();
      setAsking(true);
      return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: NOTE_INFO_WIDTH, props: { role: "note-info", note: this.id } });
    }
    // Text Style, the Note menu's other item: the note's font and size (textstyle.js).
    else if (c === "style") {
      this.save();
      setAsking(true);
      return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: TEXT_STYLE_WIDTH, props: { role: "text-style", note: this.id } });
    }
    else if (c.startsWith("color-")) {
      setNote(this.id, { color: c.slice(6) });
      this.settle(cx);
    }
    if (c !== "close") f.focus();
  }

  // Closing a note throws it away. An empty one just goes; one with writing on it brings up Stickies' alert
  // first (measured, words and all: alert.js), which offers to save the writing as a text file.
  ask() {
    this.save();
    if (!this.field.value().trim()) return removeSticky(this.id);
    setAsking(true);
    openOverlay({
      mod: "sosumi",
      kind: "dialog",
      frame: "none",
      width: ALERT_WIDTH,
      props: {
        role: "alert",
        message: "Closing this note will delete it from the desktop. Do you want to save its contents as a text file before closing it?",
        ok: "Save",
        command: `sosumi.stickies-save-${this.id}`,
        alt: "Don\u2019t Save",
        altWidth: 85,
        altCommand: `sosumi.stickies-remove-${this.id}`,
      },
    });
  }

  toggle() {
    setNote(this.id, { collapsed: !noteOf(this.id).collapsed });
  }

  // The size that just holds what is written. No wider than `width`, the note's own: writing that fills
  // its lines keeps them, and the note is made as tall as they take; writing that does not reach across
  // has the note drawn in to its longest line. Never less than a note's least size, nor taller than there
  // is room for in Herdr's window below where the note is.
  fit(width) {
    const most = Math.max(LEAST.h, Math.floor((window.viewport_size().height - spotOf(this.id).y) / zoom()));
    const paragraphs = this.field.value().replace(/\s+$/, "").split("\n");
    // In the note's own type (Text Style): its characters' widths and its line's height.
    const { wide, line } = typeOf(noteOf(this.id));
    const longest = Math.max(0, ...paragraphs.map((p) => [...p].reduce((n, ch) => n + wide(ch), 0)));
    // One px more than the writing, so that the caret has somewhere to stand at a line's end.
    const w = Math.min(width, Math.max(LEAST.w, longest + 1 + 2 * PAD + 2));
    const room = w - 2 - 2 * PAD;
    const lines = paragraphs.reduce((n, p) => n + linesOf(p, room, wide), 0);
    const h = Math.min(most, Math.max(LEAST.h, 1 + BAR + 2 + lines * line + FOOT + 1));
    return { w, h };
  }

  // The zoom box: to the size of the writing, and back.
  fitOrBack() {
    const note = noteOf(this.id);
    const back = backOf(this.id);
    const same = (a, b) => a && b && a.w === b.w && a.h === b.h;
    // Still the size the zoom box last gave it: the size it goes back to, and is fitted from, is the one before that.
    const own = back && same(note, back.fit) ? { w: back.w, h: back.h } : { w: note.w, h: note.h };
    const fit = this.fit(own.w);
    if (same(note, fit)) {
      // It fits already: back to the size it was, if the zoom box made it this one.
      if (back && same(note, back.fit)) setSize(this.id, back);
      return;
    }
    setBack(this.id, { ...own, fit });
    setSize(this.id, fit);
  }

  // The title bar: the note's handle, patterned on the front note.
  bar(note, color, active, inner) {
    let strip = div().id(`${this.name}-bar`).absolute().left(1).top(1).w(inner).h(BAR).overflow_hidden();
    // One picture of the pattern, wider than any note, of which this much shows. Herdr draws a picture a
    // whole number of the display's pixels tall, and as wide as goes with that, in the middle of the room it
    // was given: at a zoom that is not a whole number each 64 px stretch of this pattern came out a fraction
    // narrower than its room, and the gaps showed as seams. So there is one stretch, and it is given room
    // that is a whole number of pixels tall already (the next one up: the bar cuts off what is over), so
    // that it fills it. It starts two px before the bar, since Herdr softens the outer edge of a picture it
    // scales; the pattern is a checkerboard, so two px on it is the same again.
    const dots = zoom() * device();
    const tall = Math.ceil(BAR * dots - 0.001) / dots;
    if (active) strip = strip.child(icon(`sticky-bar-${color.key}`, (TILE * tall) / BAR, tall).absolute().left(-2).top(0));
    // A click brings the note to the front; a second within half a second rolls it up or down. The drag
    // begins at the press, so that a pointer flicked up off the bar still has the note (drag.js: floatClick,
    // which says when the press was only a click). Whichever copy of the note drew last says what a click does.
    floatClick[this.name] = () => {
      const now = Date.now();
      const twice = now - (clicked[this.name] ?? 0) < 500;
      clicked[this.name] = twice ? 0 : now;
      this.toFront();
      if (twice) this.toggle();
      else if (!noteOf(this.id).collapsed) run("sosumi.sticky-focus");
    };
    return floatHandle(strip, this.name, 0, 1, false, true);
  }

  closeBox(color) {
    return div()
      .id(`${this.name}-close`)
      .absolute()
      .left(5)
      .top(2)
      .w(7)
      .h(7)
      .child(icon(`sticky-close-${color.key}`, 7))
      .child(div().id(`${this.name}-close-press`).absolute().top(0).left(0).size_full().active((s) => s.bg("#00000055")))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(() => this.ask());
  }

  zoomBox(color, w) {
    return div()
      .id(`${this.name}-zoom`)
      .absolute()
      .left(w - 12)
      .top(2)
      .w(7)
      .h(7)
      .child(icon(`sticky-zoom-${color.key}`, 7))
      .child(div().id(`${this.name}-zoom-press`).absolute().top(0).left(0).size_full().active((s) => s.bg("#00000055")))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        this.fitOrBack();
        this.field.focus();
        cx.notify();
      });
  }

  render() {
    // No longer one of Stickies' notes: nothing to draw, and the copy closes itself (in its timer). (One
    // that has been opened again somewhere else is closed by main.js, as any window's old showing is.)
    this.gone = !running() || !noteIds().includes(this.id);
    if (this.gone) return div();
    const note = noteOf(this.id);
    const type = typeOf(note); // what it is written in (Text Style)
    const color = colorOf(note);
    if (!this.dirty) this.saved = textOf(this.id);
    // Where the other notes are, in real pixels, for a press outside this one.
    const z = zoom();
    this.others = noteIds()
      .filter((id) => id !== this.id)
      .map((id) => {
        const at = spotOf(id);
        const n = noteOf(id);
        return { x: at.x, y: at.y, w: n.w * z, h: (n.collapsed ? BAR + 2 : n.h) * z };
      });
    // In front only while Herdr itself is: a note behind another program's windows is behind.
    // Its bar and boxes show only on the showing that is the front window of all: a note that is in pieces
    // behind something is a note behind (wm.js).
    const active = front() === this.id && appWindow()?.active !== false && props()?.wm?.top !== false;
    const w = note.w;
    const h = note.collapsed ? BAR + 2 : note.h;
    const inner = w - 2;
    const light = active ? color.edge : C.white;
    let el = div()
      .id(this.name)
      .relative()
      .w(w)
      .h(h)
      .bg(color.paper)
      .text_color(C.black)
      // The art of Stickies' boxes (the alert's caution sign, Note Info's icon), one px of each, under the
      // note's own edge: shown here, it is loaded by the time a box needs it, where otherwise the box could
      // come up without it for a moment.
      .child(div().absolute().left(0).top(0).w(1).h(1).overflow_hidden().child(icon("caution", 32)).child(icon("stickies-32", 32)))
      .child(this.bar(note, color, active, inner));
    if (note.collapsed) {
      // Rolled up: the bar, and the first line of what is written.
      const first = textOf(this.id).split("\n")[0] ?? "";
      el = el.child(geneva9(div()).absolute().left(active ? 16 : 5).top(1).right(4).h(BAR).overflow_hidden().whitespace_nowrap().child(div().mt(-1).child(first)));
    } else {
      // Herdr's text field keeps RESERVE px down its right side clear (for a scroll bar, it seems: measured, by
      // where it wraps). A note has no scroll bar, so the field is made that much wider than the room the
      // text has, and the part past the note's edge is cut off.
      el = el.child(
        div()
          .absolute()
          .left(1)
          .top(1 + BAR + 2)
          .w(inner)
          .h(h - BAR - 4)
          .overflow_hidden()
          .child(
            Textarea.new(this.field)
              .absolute()
              .left(PAD)
              .top(0)
              .w(inner - 2 * PAD + RESERVE)
              .h_full()
              .bg("#00000000")
              .font_family(type.family)
              .text_size(type.size)
              .line_height(`${type.line}px`)
              .text_color(C.black),
          ),
      );
    }
    el = el
      .child(div().absolute().left(0).top(0).w(w).h(1).bg(light))
      .child(div().absolute().left(0).top(1).w(1).h(h - 1).bg(light))
      .child(div().absolute().left(w - 1).top(1).w(1).h(h - 1).bg(color.edge))
      .child(div().absolute().left(1).top(h - 1).w(w - 1).h(1).bg(color.edge));
    if (active) {
      el = el.child(this.closeBox(color));
      // The zoom box and the grow mark are for a note that is rolled down: rolled up, it has no size to change.
      if (!note.collapsed)
        el = el.child(this.zoomBox(color, w)).child(
          floatGrowHandle(
            div()
              .id(`${this.name}-grow`)
              .absolute()
              .left(w - 8)
              .top(h - 8)
              .w(8)
              .h(8)
              .child(icon(`sticky-grow-${color.key}`, 8)),
            this.name,
            LEAST,
          ),
        );
    }
    return (
      // The whole note hears the pointer move after a press on its bar, which is too low to count on (drag.js).
      alsoMoves(el, this.name)
        .on_size_change((s) => noteFloat(this.name, s))
        // A press on the note keeps to the note: Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          this.toFront();
        })
        // Stickies' own keys, while the keys are the note's: Command-N for a new note, Command-W to close this
        // one. Herdr has uses of its own for both, which would otherwise act on the terminal behind.
        .on_key_down((e, cx) => {
          if (keyOf(e) === "cmd-n") run("sosumi.stickies-new");
          else if (keyOf(e) === "cmd-w") this.ask();
          else return;
          cx.stop_propagation();
        })
        // A press anywhere else leaves Stickies, unless it is on the menu bar or in one of its menus, which are
        // Stickies' own while a note is in front, or in a box Stickies is showing (its alert, Note Info).
        .on_mouse_down_out((e) => {
          // Only the note whole and in front answers: a piece of it, left from when it was behind and not yet
          // gone, hears a press on the rest of the note as a press outside it.
          if (!this.top || front() !== this.id) return;
          if (menuUp() || asking()) return;
          // On another note: Stickies stays in front, and that note says so itself (wm.js). Leaving here
          // first would put every note behind for a moment.
          const p = e.position;
          if (p && this.others.some((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h)) return;
          const bar = (shared("sosumi.desk.bar") ?? 20) * zoom();
          if (e.position && e.position.y < bar) return;
          this.save();
          setFront(null);
        })
    );
  }
}
