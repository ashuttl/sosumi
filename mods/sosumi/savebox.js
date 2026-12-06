// The Save box: what Save As… brings up, in BBEdit (bbedit.js) and in SimpleText (simpletext.js). Mac OS
// 9's own box for the question, as BBEdit 5.1.1 showed it: the folder's name in a pop-up, what is in the
// folder in a list, the disk's name, Eject, Desktop, New, Cancel and Save, and a field for the name. It is
// drawn by the "bb-dialog" role (bbdialog.js hands it over), and the program that asked does the writing
// (bbstate.js: SAVERS).
//
// Herdr has a folder picker of the Mac's own (pickFolder) and no save box. The picker is not used: this
// box goes through folders itself, as the real one did, so nothing of today's Mac comes up over it.
//
// Measured, one px for one, from BBEdit 5.1.1 in Mac OS 9.0 (reference/bbedit/bbedit-save-dialog.png):
// - The box: one of the old white dialog boxes (as rename.js's), 356 x 257 in a black line, #bbbbbb along
//   the top and down the left inside it, #999999 then #555555 down the right and along the foot, and a
//   shadow one px wide starting two px in. What follows is counted from inside those lines.
// - The pop-up: 19 px tall, 10 down, centred over the list, as wide as its name and 56 px more: a small
//   open folder 8 px in, the name 25 px in, then 9 px, a line, and the raised part with its two arrows
//   (its ends are transcribed: icons/save-popup-*.svg).
// - The list: 16 px in and 33 down, 218 x 92 in a black line: five rows of 18 px, each a 16 px icon 3 px
//   in and the name in Charcoal 22 px in, its line a px down the row; past a black line the scroll bar,
//   whose thumb is as long as the share that shows. A folder is black. Anything else is gray (#808080)
//   and its icon pale, and cannot be chosen: the list is there to show what names are taken.
// - The disk: its picture and its name, the name ending 331 px in, its line 12 px down.
// - The buttons, 80 px wide and 256 px in: Eject 36 down (dimmed in the capture too), Desktop 64, New 92
//   (the word 15 px in, its folder 46 px in), a line of #808080 123 down, Cancel 134, Save 165 in its ring.
// - "Save “untitled” as:" 21 px in, its line 140 down; the field 16 px in and 158 down, 218 x 22 in a
//   black line, its text 5 px in on a line 3 px down.
// - For BBEdit, under a line of #808080 200 down: Save as Stationery and Save Selection Only, 14 px in,
//   214 and 230 down, and Options… 244 px in and 212 down, 96 wide.
//
// What it does: a double-click on a folder (or Open, which Save becomes while a folder is chosen) goes
// into it; the pop-up lists the folders it is in, up to the disk, and the Desktop, and goes to one;
// Desktop (Command-D) goes to the Desktop; Return saves, Esc cancels. A name that is taken brings up
// "Replace existing…?", and the file is written over only on Replace: Return there is Cancel.
//
// Left out, and dimmed where the real box had it live: New (a folder), Save as Stationery, Save Selection
// Only, Options… (BBEdit's: the line ends, which the status bar's file button has here). Not done: going
// through the list with the arrow keys or by typing a name's first letters; Tab from the name to the
// list; other disks. One picture of a folder and one of a document stand for every kind in the list (the
// real one drew each file's own icon), and the pop-up's folder is the same at the disk and the Desktop.
// FROM MEMORY, not captured: the pop-up's menu; a chosen row's colour; Save reading Open while a folder
// is chosen; the Replace alert's words and which of its buttons Return presses (alert.js's box, with the
// caution sign).

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run, exec, home, openOverlay, settings, nextCommand, checking } from "herdr";
import { alertSound, C, largeFamily, charcoal, icon, textWidth, closeOverlay, setShared, openMenu, zoom, TOP_HIDDEN, keyOf } from "./kit.js";
import { pushButton, defaultButton, checkbox, RING, ScrollBar } from "./controls.js";
import { ALERT_WIDTH } from "./alert.js";
import { SAVE, SAVERS } from "./bbstate.js";

const ASKING = "sosumi.stickies.asking";
// (SimpleText's is the same box without BBEdit's part at its foot: ours, not SimpleText's own box.)
const BOX = { w: 356, h: 257, plain: 199 };
const LINES = { light: "#bbbbbb", mid: "#999999", dark: "#555555" };
const GRAY = "#808080";
const ROW = 18;
const ROWS = 5;
const LIST = { x: 16, y: 33, w: 218, h: ROWS * ROW + 2, names: 201 };
const FIELD = { x: 16, y: 158, w: 218, h: 22 };
const BUTTONS = { x: 256, w: 80 };
const POPUP = { h: 19, left: 6, right: 22, icon: 8, name: 25, after: 31 };

const base = (path) => path.replace(/\/+$/, "").split("/").pop() || "/";
const parent = (path) => path.replace(/\/+$/, "").replace(/\/[^/]*$/, "") || "/";
const DISK = "Macintosh HD";
const nameOf = (dir) => (dir === "/" ? DISK : base(dir));

/** Brings up the Save box for `who` ("bbedit", "simpletext", or "stickies" off the Mac): the document's name now, and its folder if it has one. */
export function openSaveBox(who, name, dir) {
  Object.assign(SAVE, { who, name, dir: dir ?? null });
  // While it is up a press is the box's own, and not one on the window under it (menubar.js hears every
  // press, and brings the main window forward for one that is over it: "sosumi.stickies.asking" stops that,
  // as for an alert). A press beside the box does not put it away: it must be answered.
  setShared(ASKING, true);
  openOverlay({ mod: "sosumi", kind: "dialog", modal: true, frame: "none", width: BOX.w + 1, height: (who === "bbedit" ? BOX.h : BOX.plain) + 1, props: { role: "bb-dialog", dialog: "save-as" } });
}

const sosumi = alertSound;

// What a folder holds: [{ name, dir }], in the order of the alphabet, capitals and small letters together.
// At the top of the disk, what the Mac's own Finder hides is left out, as in the disk's window (files.js).
async function read(dir) {
  const r = await exec("sh", ["-c", 'cd -- "$1" 2>/dev/null || exit 3; ls -1pL 2>/dev/null; exit 0', "sh", dir], { timeout: 15000 });
  if (r.code !== 0) return null;
  const hidden = new Set();
  if (dir === "/") {
    const h = await exec("sh", ["-c", TOP_HIDDEN], { timeout: 15000 });
    for (const line of h.stdout.split("\n")) {
      const [flags, ...rest] = line.split("\t");
      if (parseInt(flags, 16) & 0x8000) hidden.add(rest.join("\t"));
    }
  }
  const out = [];
  for (const line of r.stdout.split("\n")) {
    const isDir = line.endsWith("/");
    const name = isDir ? line.slice(0, -1) : line;
    // (Names that begin with a dot are left out everywhere, as the box left out what the Finder hid.)
    if (!name || name.startsWith(".") || hidden.has(name)) continue;
    out.push({ name, dir: isDir });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
}

// Is there something of that name already? "d": a folder, "f": something else, "n": nothing.
async function there(path) {
  try {
    const r = await exec("sh", ["-c", 'if [ -d "$1" ]; then echo d; elif [ -e "$1" ] || [ -L "$1" ]; then echo f; else echo n; fi', "sh", path], { timeout: 15000 });
    return r.stdout.trim() || "n";
  } catch {
    return "n";
  }
}

export default class SaveBox {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.who = SAVE.who;
    this.bbedit = this.who === "bbedit";
    this.dir = SAVE.dir ?? SAVE.last ?? home();
    this.entries = [];
    this.chosen = -1;
    this.text = SAVE.name;
    this.bar = new ScrollBar("save-bar", { proportional: true, step: 1 });
    if (!cx || checking()) return;
    this.input = InputState.new({ value: this.text });
    this.input.set_selected_range({ start: 0, end: this.text.length });
    this.input.on("change", () => {
      const v = this.input.value();
      if (v === this.text) return;
      this.text = v;
      this.chosen = -1; // a name being typed is the one meant, not a folder chosen in the list
      cx.notify();
    });
    // (Return in the field: taken up on the box's next turn, which has what a reading needs to begin.)
    this.input.on("submit", () => (this.want = true));
    cx.timer.every(60, (cx) => {
      if (!this.want) return;
      this.want = false;
      this.main(cx);
    });
    const first = () => {
      this.input.focus();
      if (this.text === SAVE.name) this.input.set_selected_range({ start: 0, end: this.text.length });
    };
    first();
    cx.timer.after(150, first);
    cx.timer.after(600, first);
    this.handle = cx.focus_handle();
    this.go(this.dir, cx);
    // The pop-up's menu and the Replace alert answer by a command.
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!c.startsWith("bb-savebox-") || this.done) continue;
        const what = c.slice(11);
        if (what.startsWith("go-")) {
          const to = this.trail()[Number(what.slice(3))];
          if (to) this.go(to.path, cx);
        } else if (what === "replace" && this.asking) {
          const path = this.asking;
          this.asking = null;
          this.write(path, true, cx);
        } else if (what === "back") {
          this.asking = null;
          this.input.focus();
        }
        // (The alert, put away, says that nothing is being asked: the box still is.)
        if (!this.done) setShared(ASKING, true);
        cx.notify();
      }
    });
  }

  // Goes to a folder: its list is read, and shown when it is in.
  go(dir, cx) {
    const turn = (this.turn = (this.turn ?? 0) + 1);
    cx.spawn(async (cx) => {
      let got = null;
      try {
        got = await read(dir);
      } catch {}
      if (turn !== this.turn) return;
      if (got === null) {
        // A folder that cannot be opened: the box stays where it is (or, as it comes up, goes home).
        if (!this.read && dir !== home()) return this.go(home(), cx);
        return sosumi();
      }
      this.read = true;
      this.dir = dir;
      this.entries = got;
      this.chosen = -1;
      this.bar.scrollTo(0);
      this.input?.focus();
      // (The name it came up with is selected until something is typed, as the real box's was.)
      if (this.input && this.text === SAVE.name) this.input.set_selected_range({ start: 0, end: this.text.length });
      cx.notify();
    });
  }

  // The folders this one is in, itself first, up to the disk; then the Desktop.
  trail() {
    const out = [];
    for (let d = this.dir; ; d = parent(d)) {
      out.push({ label: nameOf(d), path: d });
      if (d === "/") break;
    }
    out.push({ label: "Desktop", path: `${home()}/Desktop` });
    return out;
  }

  close() {
    this.done = true;
    setShared(ASKING, null);
    closeOverlay(this.id);
    run(this.bbedit ? "sosumi.bb-focus" : this.who === "stickies" ? "sosumi.sticky-focus" : "sosumi.text-focus");
  }

  /** The box has gone, however it went (bbdialog.js). */
  gone() {
    if (this.done) return;
    this.done = true;
    setShared(ASKING, null);
    SAVERS[this.who]?.cancel?.();
  }

  cancel() {
    if (this.done || this.busy) return;
    SAVERS[this.who]?.cancel?.();
    this.close();
  }

  usable() {
    return this.chosen >= 0 || this.text.trim() !== "";
  }

  // Save, or Open while a folder is chosen in the list.
  main(cx) {
    if (this.done || this.busy || this.asking || !this.usable()) return;
    const picked = this.entries[this.chosen];
    if (picked) return this.go(`${this.dir === "/" ? "" : this.dir}/${picked.name}`, cx);
    const name = this.text.trim();
    // (A name cannot hold a slash here, which is what parts folders now; a Mac's could not hold a colon.)
    if (name.includes("/") || name === "." || name === "..") return sosumi();
    const path = `${this.dir === "/" ? "" : this.dir}/${name}`;
    this.busy = true;
    cx.spawn(async (cx) => {
      const is = await there(path);
      this.busy = false;
      if (this.done) return;
      // A folder of that name: it is opened, as Return on a folder's name did.
      if (is === "d") return this.go(path, cx);
      if (is === "f") {
        this.asking = path;
        openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ALERT_WIDTH, props: { role: "alert", message: `Replace existing “${name}”?`, ok: "Cancel", command: "sosumi.bb-savebox-back", cancel: false, other: "Replace", otherCommand: "sosumi.bb-savebox-replace", cancelCommand: "sosumi.bb-savebox-back" } });
        return;
      }
      this.write(path, false, cx);
    });
  }

  // The program that asked writes its document there. If it could not, it has said so, and the box stays.
  write(path, replace, cx) {
    if (this.busy || this.done) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      let ok = false;
      try {
        ok = (await SAVERS[this.who]?.save(path, replace)) === true;
      } catch (e) {
        console.log(`sosumi save box: ${path} not saved: ${e}`);
      }
      this.busy = false;
      if (ok) {
        SAVE.last = this.dir;
        this.close();
      } else this.input.focus();
      cx.notify();
    });
  }

  popup() {
    const name = nameOf(this.dir);
    const w = Math.min(LIST.w, POPUP.name + textWidth(name) + POPUP.after);
    const middle = div()
      .absolute()
      .left(POPUP.left)
      .top(0)
      .w(w - POPUP.left - POPUP.right)
      .h(POPUP.h)
      .bg("#dddddd")
      .child(div().absolute().left(0).top(0).right(0).h(1).bg(C.black))
      .child(div().absolute().left(0).top(1).right(0).h(1).bg(C.white))
      .child(div().absolute().left(0).bottom(1).right(0).h(1).bg("#aaaaaa"))
      .child(div().absolute().left(0).bottom(0).right(0).h(1).bg(C.black));
    return div()
      .id("save-popup")
      .absolute()
      .left(LIST.x + Math.round((LIST.w - w) / 2))
      .top(10)
      .w(w)
      .h(POPUP.h)
      .child(middle)
      .child(icon("save-popup-left", POPUP.left, POPUP.h).absolute().left(0).top(0))
      .child(icon("save-popup-right", POPUP.right, POPUP.h).absolute().right(0).top(0))
      .child(icon("save-popup-folder", 13, 12).absolute().left(POPUP.icon).top(3))
      .child(
        charcoal(div())
          .absolute()
          .left(POPUP.name)
          .top(2)
          .w(w - POPUP.name - POPUP.right - 2)
          .overflow_hidden()
          .whitespace_nowrap()
          .text_color(C.black)
          .child(name),
      )
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        if (!e.bounds || this.busy) return;
        // Its menu comes up over it, the folder shown now lying on the button.
        const items = this.trail().map((t, i) => ({ label: t.label, icon: "list-folder", shortcut: null, act: { run: [`sosumi.bb-savebox-go-${i}`] } }));
        openMenu(items, { x: e.bounds.x, y: e.bounds.y }, { minWidth: w });
      });
  }

  list() {
    const bar = this.bar;
    bar.set(this.entries.length, ROWS, ROWS * ROW);
    const rows = this.entries.slice(bar.top, bar.top + ROWS).map((it, k) => {
      const i = bar.top + k;
      let row = div()
        .id(`save-row-${i}`)
        .relative()
        .h(ROW)
        .w(LIST.names)
        .flex_none()
        .when(i === this.chosen, (el) => el.bg(C.hilite))
        .child(icon(it.dir ? "list-folder" : "list-document", 16).absolute().left(3).top(1).when(!it.dir, (el) => el.opacity(0.5)))
        .child(
          charcoal(div())
            .absolute()
            .left(22)
            .top(1)
            .w(LIST.names - 24)
            .overflow_hidden()
            .whitespace_nowrap()
            .text_color(it.dir ? C.black : GRAY)
            .child(it.name),
        );
      if (it.dir)
        row = row.on_click((e, cx) => {
          if (e.click_count >= 2) {
            this.chosen = i;
            this.main(cx);
          } else this.chosen = i;
          cx.notify();
        });
      return row;
    });
    return div()
      .absolute()
      .left(LIST.x)
      .top(LIST.y)
      .w(LIST.w)
      .h(LIST.h)
      .bg(C.black)
      .child(
        div()
          .id("save-list")
          .absolute()
          .left(1)
          .top(1)
          .w(LIST.names)
          .h(ROWS * ROW)
          .bg(C.white)
          .overflow_hidden()
          .on_scroll_wheel((e, cx) => {
            if (bar.wheeled(e, ROW)) cx.notify();
          })
          .children(rows),
      )
      .child(div().absolute().left(LIST.names + 2).top(1).child(bar.render()));
  }

  render(cx) {
    const at = (x, y, el) => div().absolute().left(x).top(y).child(el);
    const words = (x, y, text, color = C.black) => charcoal(div()).absolute().left(x).top(y).whitespace_nowrap().text_color(color).child(text);
    const picked = this.entries[this.chosen];
    const diskW = textWidth(DISK);
    const H = this.bbedit ? BOX.h : BOX.plain;
    // Inside the black line: 354 x 255, and what is measured is counted from a px inside that.
    let inside = div()
      .absolute()
      .left(1)
      .top(1)
      .w(BOX.w - 2)
      .h(H - 2)
      .bg(C.white)
      .child(div().absolute().left(0).top(0).right(0).h(1).bg(LINES.light))
      .child(div().absolute().left(0).top(0).bottom(0).w(1).bg(LINES.light))
      .child(div().absolute().right(1).top(1).bottom(1).w(1).bg(LINES.mid))
      .child(div().absolute().right(1).top(1).w(1).h(1).bg(LINES.light))
      .child(div().absolute().left(2).right(1).bottom(1).h(1).bg(LINES.mid))
      .child(div().absolute().left(1).bottom(1).w(1).h(1).bg(LINES.light))
      .child(div().absolute().right(0).top(1).bottom(0).w(1).bg(LINES.dark))
      .child(div().absolute().left(1).right(0).bottom(0).h(1).bg(LINES.dark));
    let body = div()
      .absolute()
      .left(1)
      .top(1)
      .w(351)
      .h(H - 5)
      .child(this.popup())
      .child(this.list())
      .child(icon("save-disk", 16, 6).absolute().left(332 - diskW - 21).top(17))
      .child(words(332 - diskW, 12, DISK))
      .child(at(BUTTONS.x, 36, pushButton("save-eject", "Eject", { width: BUTTONS.w, disabled: true })))
      .child(at(BUTTONS.x, 64, pushButton("save-desktop", "Desktop", { width: BUTTONS.w, onClick: (_e, cx) => this.go(`${home()}/Desktop`, cx) })))
      // New, with its folder: dimmed here (a folder cannot be made from this box).
      .child(at(BUTTONS.x, 92, pushButton("save-new", "", { width: BUTTONS.w, disabled: true })))
      .child(words(BUTTONS.x + 14, 94, "New", C.g7))
      .child(icon("save-new-folder", 15, 16).absolute().left(BUTTONS.x + 46).top(94).opacity(0.5))
      .child(div().absolute().left(254).top(123).w(84).h(1).bg(GRAY))
      .child(at(BUTTONS.x, 134, pushButton("save-cancel", "Cancel", { width: BUTTONS.w, onClick: () => this.cancel() })))
      .child(at(BUTTONS.x - RING, 165 - RING, defaultButton("save-save", picked ? "Open" : "Save", { width: BUTTONS.w, disabled: !this.usable(), onClick: (_e, cx) => this.main(cx) })))
      .child(words(20, 140, this.bbedit ? `Save “${SAVE.name}” as:` : this.who === "stickies" ? "Save this note’s text as:" : "Save this document as:"))
      .child(
        div()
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
              .left(4)
              .top(2)
              .w(FIELD.w - 9)
              .h(16)
              .bg("#00000000")
              .font_family(largeFamily())
              .text_size(12)
              .line_height("16px")
              .text_color(C.black),
          ),
      );
    if (this.bbedit)
      body = body
        .child(div().absolute().left(12).top(200).w(328).h(1).bg(GRAY))
        .child(at(14, 214, checkbox("save-stationery", "Save as Stationery", { on: false, disabled: true })))
        .child(at(14, 230, checkbox("save-selection", "Save Selection Only", { on: false, disabled: true })))
        .child(at(244, 212, pushButton("save-options", "Options…", { width: 96, disabled: true })));
    inside = inside.child(body);
    return this.bar.follow(
      div()
        .id("save-box")
        .relative()
        .w(BOX.w + 1)
        .h(H + 1)
        .track_focus(this.handle)
        .on_key_down((e, cx) => {
          if (e.key === "escape") this.cancel();
          else if (e.key === "enter") this.main(cx);
          else if (keyOf(e) === "cmd-d") this.go(`${home()}/Desktop`, cx);
          else return;
          cx.stop_propagation();
        })
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        // The shadow: one px down the right and along the foot, starting two px in.
        .child(div().absolute().left(2).top(2).right(0).bottom(0).bg(C.black))
        .child(div().absolute().left(0).top(0).w(BOX.w).h(H).bg(C.black).child(inside)),
    );
  }
}
