// SimpleText: what a double-click on a file in a disk's window opens it in
// (files.js): a window with the file's text in it, to be read and, as in
// SimpleText itself, changed. It is a program of its own with one window:
// while that is the front window the menu bar is SimpleText's (File, Edit,
// Font, Size: menubar.js) and the application menu says SimpleText.
//
// One document at a time: opening another file shows it in the same window.
// Herdr reads text of up to 1 MB; anything else (a picture, a program, a
// bigger file) brings up an alert that says it could not be opened.
//
// Measured from a SimpleText window in Mac OS 9 (reference/simpletext-2x.png):
// the text's room is 486 px wide and 390 tall, white; the text starts 5 px
// in; past a black line down its right is the scroll bar (controls.js), drawn
// plain with flat arrows while everything shows; under them, past a black
// line, a white strip as tall as a scroll bar, with the grow box at its right
// end. The grow box sizes the window (an outline follows, as for a Finder
// window: drag.js), and the text is wrapped again to its new width. The zoom
// box takes it to its standard size, and back to the size and place it had.
//
// The text is in Monaco 9 until another is chosen in the Font and Size
// menus (SimpleText's own start was Geneva 12): what is read here is mostly
// code, which wants its columns kept, and 486 px of Monaco 9 is 81 of them.
// The fonts and sizes offered are those there are pixel fonts for.
//
// Editing (2026-11-22). A file on this computer, of no more than LIMIT
// characters, is in Herdr's own text field, as a note's writing is
// (sticky.js): typing, selecting, the clipboard keys and undo are the Mac's
// of today, and lines are wrapped at the window's edge, as SimpleText
// wrapped them. Nothing is written until Save (File menu, Command-S), and
// Herdr writes only if the file is still as it was read: agents change the
// same files, and a file changed since is not overwritten (an alert says so;
// Revert reads it again). Closing with changes unsaved, or opening another
// file, asks first, in Stickies' three-button alert. FROM MEMORY, not
// captured: the alert's words, and what SimpleText's File and Edit menus held.
//
// Save As… (File menu, 2026-11-24) brings up the Save box BBEdit has (savebox.js), without BBEdit's own
// part of it: the document is written under the new name and is that file's from then on. It is how the
// empty window SimpleText has when started with no file becomes a document. Not laid out after
// SimpleText's own box (reference/save-dialog-2x.png: a taller list, and two pictures for stationery).
//
// The scroll bar is ours, not the field's. The field is made as tall as all
// of its text (it grows with what is in it), so that it never scrolls by
// itself, and is shown through the text's room, moved up by as much as the
// bar says: the bar, its arrows, the wheel and the thumb work as in any
// window here. The field's height is measured, not worked out. What a field
// that never scrolls cannot do is keep the caret in view, so that is done
// here: when the caret moves, the line it is on is worked out (how the text
// before it breaks into lines, by the font's widths, as a note's zoom box
// works out its writing: linesOf, sticky.js) and the bar is moved to show
// it. Not done: scrolling while a selection is dragged past the window's edge.
//
// A file on another machine (Herdr writes here only), or a longer one, is
// shown as before, to be read and not changed: its lines drawn one by one,
// each cut off at the window's edge.
//
// What the window shows is kept here, in the module, not in the window, for
// the reason files.js gives; "sosumi.simpletext.tick" tells every copy of
// the window that it has changed. A window behind is in pieces, each a copy
// with a field of its own: only the copy that is written in changes what is
// kept, and the others take it up from here.

import { div } from "gpui-kit";
import { h_flex, v_flex, TextareaState, Textarea } from "gpui-base";
import { props, run, readTextFile, writeTextFile, checking, nextCommand, openOverlay, window as appWindow } from "herdr";
import { C, framedGrow, growCorner, alert, zoom, shared, setShared, alertSound, DIALOG_FRAME, keyOf } from "./kit.js";
import { FIND, TEXT_FIND } from "./textfind.js";
import { ScrollBar, SCROLL_BAR } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { WINDOWS } from "./wm.js";
import { ALERT_WIDTH } from "./alert.js";
import { linesOf } from "./sticky.js";
import { NOTE_FONT_WIDTHS } from "./metrics.js";
import { SAVERS } from "./bbstate.js";
import { DOCS } from "./pagesetup.js";
import { openSaveBox } from "./savebox.js";

const NAME = "simpletext";
const key = (what) => `sosumi.${NAME}.${what}`;

const TEXT = { w: 486, h: 390, left: 5, top: 4 };
const FRAME = 13;
// What of the window is not the text's room: across, its edges, the line and the scroll bar; down, the
// title bar (22), the line and the strip along the foot, as tall as a scroll bar, and the bottom edge (7).
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + 1 + SCROLL_BAR + 7 };
/** The whole window as it first opens, with its column and row of shadow: the text's room as measured. */
const SIZE = { w: TEXT.w + AROUND.w, h: TEXT.h + AROUND.h };
export const SIMPLETEXT_WIDTH = SIZE.w;
const LEAST = { w: AROUND.w + 160, h: AROUND.h + 60 }; // the smallest it can be made (ours)
/** The window's size now: as it was last sized (its grow box, its zoom box), or as it first opens. */
function sizeNow() {
  const kept = shared(key("size"));
  return { w: Math.max(LEAST.w, Math.round(kept?.w ?? SIZE.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? SIZE.h)) };
}
// The text's room, as the window was last drawn: kept by the module, for what is worked out between drawings.
const room = { w: TEXT.w, h: TEXT.h };

// The fonts there are pixel fonts for, in the order of Mac OS 9's menu, each size with its line's height
// in px: the same as a Stickies note's (NOTE_FONTS in stickies.js says where the numbers are from), less
// the sizes SimpleText's Size menu did not list.
export const TEXT_FONTS = {
  Capitals: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Charcoal: { 12: 16 },
  Chicago: { 12: 16 },
  Courier: { 9: 11, 10: 12, 12: 12, 14: 15, 18: 18, 24: 23 },
  Gadget: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Geneva: { 9: 12, 10: 13, 12: 16, 14: 19, 18: 23, 24: 29 },
  Helvetica: { 9: 11, 10: 12, 12: 14, 14: 15, 18: 18, 24: 25 },
  "Hoefler Text": { 9: 9, 10: 10, 12: 12, 14: 14, 18: 18, 24: 24 },
  Monaco: { 9: 11, 10: 13, 12: 16, 14: 18 },
  "New York": { 9: 12, 10: 12, 12: 16, 14: 19, 18: 23, 24: 29 },
  Palatino: { 10: 12, 12: 14, 14: 16, 18: 20, 24: 25 },
  Sand: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Skia: { 9: 9, 10: 10, 12: 12, 14: 14, 18: 18, 24: 24 },
  Symbol: { 9: 13, 10: 11, 12: 17, 14: 15, 18: 24, 24: 31 },
  Techno: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Textile: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Times: { 9: 11, 10: 12, 12: 12, 14: 15, 18: 19, 24: 24 },
};
export const TEXT_SIZES = [9, 10, 12, 14, 18, 24];
/** The font and size chosen now: { font, size, line, family }. Call from render. */
export function textFont() {
  const kept = shared(key("font"));
  const font = TEXT_FONTS[kept] ? kept : "Monaco";
  const want = Number(shared(SIZE_KEY)) || 9;
  const size = TEXT_FONTS[font][want] ? want : 9;
  return { font, size, line: TEXT_FONTS[font][size], family: `${font} Pixel ${size}` };
}
export const FONT_KEY = key("font");
// The type's size has a key of its own: "size" is the window's (sizeNow), and the two under one key undid each other.
export const SIZE_KEY = key("type-size");

const LIMIT = 256 * 1024; // characters: a longer file is read, not changed
const lineRoom = () => room.w - 2 * TEXT.left; // how wide a line of the text may be
const RESERVE = 12; // what Herdr's text field keeps clear down its right side (sticky.js)
const FOOT = 4; // under the last line, scrolled to the end

// The document. raw: the file as it was read or last written, which is what Herdr compares with before it
// writes. text: what the window says now. clean: what it said when it was read or last saved, as the
// field gives it back. gen counts documents (another opened, or this one read again), stamp changes to
// its text. tall: the field's height, measured.
const D = { path: null, on: "", name: "untitled", raw: null, text: "", clean: null, crlf: false, editable: false, dirty: false, lines: [""], pending: null, held: null, tick: 0, gen: 0, stamp: 0, tall: 0 };
// Its thumb is as long as the share of the text that shows, as a Finder window's is here (Andrew asked,
// 2026-11-22). Mac OS 9's SimpleText had the plain square thumb, which is what its capture shows.
const bar = new ScrollBar("simpletext-bar", { proportional: true });
bar.onScroll = () => told(); // a window behind is in pieces, each a copy: all of them follow the bar

function told() {
  D.tick += 1;
  setShared(key("tick"), D.tick);
}

/** Has the document changes that are not saved? */
export const textDirty = () => D.editable && D.dirty;
/** Can the document be changed (and so saved)? */
export const textEditable = () => D.editable;

/**
 * Opens a file in SimpleText: read a moment later by whichever window of ours is showing (readPending).
 * fresh: the file is not there yet, and the document starts empty; saving it makes the file.
 */
export function openDocument(path, on, name, fresh = false) {
  D.pending = { path, on: on ?? "", name, fresh };
}

// The three-button alert (Stickies': alert.js), with what each button runs. While it is up a press in it
// is not a press on the window under it: said the way Stickies says it, which the alert itself unsays.
function ask(message, save, dont) {
  setShared("sosumi.stickies.asking", true);
  openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ALERT_WIDTH, props: { role: "alert", message, ok: "Save", command: save, alt: "Don’t Save", altWidth: 85, altCommand: dont, cancelCommand: "sosumi.text-focus" } });
}

/** Reads the file that was asked for, if one was: call from a timer. */
export function readPending(cx) {
  const p = D.pending;
  if (!p || checking()) return;
  D.pending = null;
  // With changes unsaved, it asks first; the answer comes back as a command (command, below).
  if (textDirty() && !p.force) {
    D.held = p;
    ask(`Save changes to the document “${D.name}” before opening “${p.name}”?`, "sosumi.text-save-open", "sosumi.text-dont-open");
    return;
  }
  cx.spawn(async () => {
    let text = p.fresh ? "" : null;
    try {
      if (!p.fresh) text = await readTextFile(p.path, { on: p.on || null });
    } catch {}
    if (text === null) {
      alert({ sign: "stop", message: `The document “${p.name}” could not be opened, because it is not text, or is larger than SimpleText can read.`, ok: "OK", cancel: false });
      return;
    }
    D.path = p.path;
    D.on = p.on;
    D.name = p.name;
    D.raw = p.fresh ? null : text; // (nothing to compare with: Herdr then writes only if there is still no such file)
    D.crlf = text.includes("\r\n");
    D.text = text.replace(/\r\n?/g, "\n");
    D.clean = null; // the first field to take the text says what it is given back as
    D.dirty = false;
    D.editable = !p.on && text.length <= LIMIT;
    // For a document that is only read: its lines, a tab going to the next fourth column.
    D.lines = D.editable
      ? [""]
      : D.text.split("\n").map((l) => {
          if (!l.includes("\t")) return l;
          let out = "";
          for (const ch of l) out += ch === "\t" ? " ".repeat(4 - (out.length % 4)) : ch;
          return out;
        });
    if (D.lines.length > 1 && D.lines.at(-1) === "") D.lines.pop();
    D.gen += 1;
    D.stamp += 1;
    D.tall = 0;
    bar.scrollTo(0);
    told();
    // The window is shown, in front (the menu bar's copy of the mod does it).
    run("sosumi.open-simpletext");
  });
}

// Writes the document, if the file is still as it was read. Says whether it was written.
async function save() {
  if (!textEditable() || !D.path) return false;
  const text = D.text;
  const out = D.crlf ? text.replace(/\n/g, "\r\n") : text;
  try {
    await writeTextFile(D.path, out, D.raw);
  } catch (e) {
    console.log(`sosumi simpletext: ${D.path} not saved: ${e}`);
    alert({ sign: "stop", message: `The document “${D.name}” could not be saved. It may have been changed by another program since it was opened: Revert, in the File menu, reads it again, without the changes made here.`, ok: "OK", cancel: false });
    return false;
  }
  D.raw = out;
  D.clean = text;
  D.dirty = D.text !== text; // (written in meanwhile)
  told();
  return true;
}

// Save As: the Save box (savebox.js, the one BBEdit has) asks for a folder and a name, and the document is
// written there by this, and is that file's from then on. replace: there is a file of that name, and the
// box was told to write over it: Herdr does so only if it is text, and still what is read here a moment
// before. A document that was only being read (one from another machine, or the empty window SimpleText
// has when it is started with no file) is opened again from the file just written, to be changed.
async function saveAs(path, replace) {
  const text = D.text;
  const out = D.crlf ? text.replace(/\n/g, "\r\n") : text;
  const name = path.split("/").pop();
  const failed = (why) => {
    alert({ sign: "stop", message: `The document could not be saved as “${name}”${why}`, ok: "OK", cancel: false });
    return false;
  };
  let expected = null;
  if (replace) {
    try {
      expected = await readTextFile(path);
    } catch {}
    if (expected === null) return failed(", because what is there under that name is not text, or is larger than SimpleText can read. It has been left as it was.");
  }
  try {
    await writeTextFile(path, out, expected);
  } catch (e) {
    console.log(`sosumi simpletext: ${path} not saved: ${e}`);
    return failed(replace ? ". The file of that name may have been changed by another program a moment ago. It has been left as it was." : ". Nothing was written.");
  }
  const was = D.editable;
  D.path = path;
  D.on = "";
  D.name = name;
  D.raw = out;
  D.clean = text;
  D.dirty = D.text !== text;
  if (!was) D.pending = { path, on: "", name, force: true };
  told();
  return true;
}
SAVERS.simpletext = { save: saveAs };
DOCS.simpletext = () => ({ name: D.name, text: D.text }); // for Print… (pagesetup.js)

const hide = () => setShared(key("hidden"), true);

// Close: with changes unsaved, it asks first.
function requestClose() {
  if (!textDirty()) return hide();
  ask(`Save changes to the document “${D.name}” before closing?`, "sosumi.text-save-close", "sosumi.text-dont-close");
}

// What the menus, the keys and the alert ask of the document itself ("sosumi.text-..."). Every copy of
// the window hears a command; the first to come is the one that counts.
const last = { c: null, at: 0 };
function command(c) {
  if (!["save", "save-as", "revert", "close", "save-close", "dont-close", "save-open", "dont-open"].includes(c)) return;
  if (last.c === c && Date.now() - last.at < 300) return;
  last.c = c;
  last.at = Date.now();
  const reopen = () => {
    if (D.held) D.pending = { ...D.held, force: true };
    D.held = null;
  };
  if (c === "save") void save();
  else if (c === "save-as") openSaveBox("simpletext", D.name, D.path && !D.on ? D.path.replace(/\/[^/]*$/, "") || "/" : null);
  else if (c === "revert") {
    if (D.path) D.pending = { path: D.path, on: D.on, name: D.name, force: true };
  } else if (c === "close") requestClose();
  else if (c === "save-close") void save().then((ok) => ok && hide());
  else if (c === "dont-close") {
    D.dirty = false;
    hide();
  } else if (c === "save-open") void save().then((ok) => ok && reopen());
  else if (c === "dont-open") {
    D.dirty = false;
    reopen();
  }
}

/** How wide a character is in the font chosen, for working out how lines break. */
function wideOf(f) {
  const widths = NOTE_FONT_WIDTHS[`${f.font} ${f.size}`];
  return typeof widths === "number" ? () => widths : (ch) => widths?.[ch] ?? Math.round(f.size * 0.66);
}
const linesIn = (text, wide) => text.split("\n").reduce((n, p) => n + linesOf(p, lineRoom(), wide), 0);

export default class SimpleText {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.top = props()?.wm?.top === true; // the window whole and in front, not a piece of it behind
    if (!cx || checking()) return;
    this.field = TextareaState.new({ value: D.text });
    this.field.set_soft_wrap(true);
    this.field.set_auto_grow(1, 1000000); // as tall as its text: it is scrolled from here (see the top)
    this.took(false);
    this.field.on("change", () => {
      const v = this.field.value();
      if (v === this.given) return; // only brought up to date
      this.given = v;
      if (!D.editable) return;
      D.text = v;
      D.dirty = v !== D.clean;
      D.stamp += 1;
      this.stamp = D.stamp;
    });
    if (this.top && D.editable) {
      this.field.focus();
      cx.timer.after(250, () => this.field.focus());
    }
    cx.timer.every(150, (cx) => {
      readPending(cx);
      // Another document, or text written in another copy of the window: taken up here.
      if (this.gen !== D.gen || this.stamp !== D.stamp) {
        const opened = this.gen !== D.gen;
        this.field.set_value(D.text);
        this.took(opened);
        if (opened && this.top && D.editable) this.field.focus();
        cx.notify();
      }
      if (this.top && D.editable && this.follow()) cx.notify();
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!c.startsWith("text-")) continue;
        try {
          command(c.slice(5));
          if (this.top) this.edit(c.slice(5), cx);
        } catch (e) {
          console.log(`sosumi simpletext: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
  }

  // The field has just been given the document's text: what it gives back is what "unchanged" looks like.
  took(opened) {
    this.given = this.field.value();
    this.gen = D.gen;
    this.stamp = D.stamp;
    if (D.clean === null) D.clean = this.given;
    if (opened) this.caret = null;
  }

  // The Edit menu, on the field (as a note's: sticky.js).
  edit(c, cx) {
    const f = this.field;
    if (c === "focus") return f.focus();
    // Edit > Find…, Find Again, Replace…, Replace Again (textfind.js has the boxes, and FIND what they were
    // told). Find looks on from the selection's end, and round from the head again with Wrap-Around Search;
    // what it finds is selected, and the bar follows it. Replace puts the other words where the next find
    // is; Replace All, everywhere from the head. With nothing found the Mac's alert sounds, as it did.
    if (c === "find" || c === "replace") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: TEXT_FIND.w + DIALOG_FRAME.w, props: { role: "text-find", kind: c } });
    if (c === "find-go" || c === "find-again" || c === "replace-go" || c === "replace-again" || c === "replace-all") {
      if (!FIND.what) return void (c.startsWith("find") ? run("sosumi.text-find") : run("sosumi.text-replace"));
      const fold = (t) => (FIND.cs ? t : t.toLowerCase());
      const want = fold(FIND.what);
      const next = (from) => {
        const hay = fold(f.value());
        let at = hay.indexOf(want, from);
        if (at < 0 && FIND.wrap && from > 0) at = hay.indexOf(want);
        return at;
      };
      f.focus();
      if (c === "replace-all") {
        if (!D.editable) return;
        let from = 0;
        let n = 0;
        for (let at = fold(f.value()).indexOf(want, from); at >= 0 && n < 5000; at = fold(f.value()).indexOf(want, from)) {
          f.set_selected_range({ start: at, end: at + FIND.what.length });
          f.replace(FIND.with);
          from = at + FIND.with.length;
          n += 1;
        }
        if (!n) alertSound();
        return;
      }
      const at = next(f.selected_range().end);
      if (at < 0) return void alertSound();
      f.set_selected_range({ start: at, end: at + FIND.what.length });
      if (c.startsWith("replace") && D.editable) {
        f.replace(FIND.with);
        f.set_selected_range({ start: at, end: at + FIND.with.length });
      }
      return;
    }
    if (!D.editable) return;
    const text = f.value();
    const sel = f.selected_range();
    const picked = text.slice(sel.start, sel.end);
    if (c === "select-all") {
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
    }
  }

  // The caret has moved: the bar is moved, if it must be, so that the caret's line shows. Says whether it was.
  follow() {
    const sel = this.field.selected_range();
    const was = this.caret;
    const f = this.font;
    if (!f) return false;
    this.caret = { start: sel.start, end: sel.end, stamp: D.stamp, family: f.family };
    if (!was || (was.start === sel.start && was.end === sel.end && was.stamp === D.stamp)) return false;
    // The end of the selection that moved.
    const at = sel.end !== was.end ? sel.end : sel.start;
    const wide = wideOf(f);
    const text = D.text;
    const line = linesIn(text.slice(0, at), wide) - 1;
    // How tall a line is, by the field's own measure where it has one: worked out and measured then agree
    // at the end of the text, wherever between they may differ.
    if (!this.all || this.all.stamp !== D.stamp || this.all.family !== f.family || this.all.w !== room.w) this.all = { stamp: D.stamp, family: f.family, w: room.w, lines: linesIn(text, wide) };
    const each = D.tall > 0 ? D.tall / this.all.lines : f.line;
    const y = TEXT.top + line * each;
    const before = bar.top;
    if (y - TEXT.top < bar.top) bar.scrollTo(y - TEXT.top);
    else if (y + each + FOOT > bar.top + room.h) bar.scrollTo(y + each + FOOT - room.h);
    if (bar.top === before) return false;
    told();
    return true;
  }

  // The zoom box: to the standard size, and back to the size and place it had. The standard size is ours
  // (FROM MEMORY that SimpleText's was a page's width and the screen's height): as wide as it first opens,
  // and from under the menu bar to the foot of the screen, moved left if it would not all show.
  zoomBox() {
    const z = zoom();
    const view = window.viewport_size();
    const bar = shared("sosumi.desk.bar") ?? 20;
    const now = sizeNow();
    const at = this.at;
    const y = Math.round((bar + 4) * z);
    const h = Math.max(LEAST.h, Math.floor(view.height / z - bar - 8));
    const x = Math.max(0, Math.min(at.x, Math.round(view.width - (SIZE.w + 4) * z)));
    const standard = now.w === SIZE.w && now.h === h && Math.abs(at.x - x) < 1 && Math.abs(at.y - y) < 1;
    const to = standard ? this.back : { w: SIZE.w, h, at: { x, y } };
    if (!to) return;
    if (!standard) setShared(key("back"), { ...now, at });
    setShared(key("size"), { w: to.w, h: to.h });
    setShared(key("at"), to.at);
    run(`sosumi.move-${NAME}`);
  }

  render() {
    shared(key("tick")); // drawn again when the document changes
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const f = textFont();
    this.font = f;
    const whole = sizeNow();
    room.w = whole.w - AROUND.w;
    room.h = whole.h - AROUND.h;
    // Where the window is (real pixels), for the zoom box: as it was left, or where a window of ours first opens (menubar.js).
    const step = Math.max(0, WINDOWS.indexOf(NAME)) * 32;
    this.at = shared(key("at")) ?? { x: (48 + step) * zoom(), y: (64 + step) * zoom() };
    this.back = shared(key("back")) ?? null;
    let text;
    if (D.editable && this.field) {
      // The bar counts px: all of the field, and a little under its last line.
      bar.step = f.line;
      bar.set(Math.ceil(TEXT.top + D.tall + FOOT), room.h, room.h);
      text = div()
        .id("simpletext-text")
        .relative()
        .w(room.w)
        .h(room.h)
        .flex_none()
        .overflow_hidden()
        .bg(C.white)
        .on_scroll_wheel((e, cx) => {
          if (bar.wheeled(e, f.line, 1)) cx.notify();
        })
        // A click under the last line is a click in the text.
        .on_click(() => this.field.focus())
        // SimpleText's own keys, while the keys are the text's: Herdr has uses of its own for both.
        .on_key_down((e, cx) => {
          if (keyOf(e) === "cmd-s") run("sosumi.text-save");
          else if (keyOf(e) === "cmd-w") run("sosumi.text-close");
          else if (keyOf(e) === "cmd-f") run("sosumi.text-find");
          else if (keyOf(e) === "cmd-g") run("sosumi.text-find-again");
          else if (keyOf(e) === "cmd-r") run("sosumi.text-replace");
          else if (keyOf(e) === "cmd-d") run("sosumi.text-replace-again");
          else return;
          cx.stop_propagation();
        })
        .child(
          div()
            .absolute()
            .left(TEXT.left)
            .top(TEXT.top - bar.top)
            .w(lineRoom() + RESERVE)
            .on_size_change((s) => {
              const tall = s.height / zoom();
              if (Math.abs(tall - D.tall) < 0.5) return;
              D.tall = tall;
              told();
            })
            .child(Textarea.new(this.field).w_full().bg("#00000000").font_family(f.family).text_size(f.size).line_height(`${f.line}px`).text_color(C.black)),
        );
    } else {
      bar.step = 1;
      const rows = Math.floor((room.h - TEXT.top) / f.line);
      bar.set(D.lines.length, rows, room.h);
      const lines = D.lines.slice(bar.top, bar.top + rows).map((l) => div().h(f.line).flex_none().whitespace_nowrap().child(l || " "));
      text = v_flex()
        .id("simpletext-text")
        .w(room.w)
        .h(room.h)
        .flex_none()
        .overflow_hidden()
        .bg(C.white)
        .pl(TEXT.left)
        .pt(TEXT.top)
        .text_color(C.black)
        .font_family(f.family)
        .text_size(f.size)
        .line_height(`${f.line}px`)
        .on_scroll_wheel((e, cx) => {
          if (bar.wheeled(e, f.line)) cx.notify();
        })
        .children(lines);
    }
    // Along the foot, under a black line: a white strip as tall as a scroll bar, a black line, and the grow
    // box, which sizes the window (measured: reference/simpletext-2x.png).
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(div().w(room.w).h(SCROLL_BAR).flex_none().bg(C.white))
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("simpletext-grow"), NAME, LEAST, 7, true));
    const body = bar.follow(
      v_flex()
        .id("simpletext-body")
        .child(h_flex().flex_none().child(text).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(bar.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
    );
    const top = {
      id: "simpletext",
      title: D.name,
      active,
      shaded: collapsed,
      onClose: () => run("sosumi.text-close"),
      onZoom: () => this.zoomBox(),
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, NAME),
    };
    return (
      framedGrow(top, body)
        .w(whole.w)
        .on_size_change((s) => noteFloat(NAME, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
