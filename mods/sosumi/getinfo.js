// Get Info: the Finder's window about one file or folder (File > Get Info, or
// a right-click on a row of a list), after Mac OS 9.0.4's own
// (reference/getinfo/file.png, folder.png, from the Mac OS 9 that runs out of
// sight). Its General Information: the thing's icon and name, then Kind,
// Size, Where, Created and Modified, a Label pop-up and a Locked box.
//
// Measured, in px from the window's top left (the capture's window is at
// 119, 110): 352 wide with its shadow; the icon at 31, 30; the name's field
// at 73, 37, 231 by 20; "Show:" and its pop-up at 73, 76, 170 wide; a line
// etched round what follows, from 19, 87; the labels in Geneva 10, bold, ending
// at 91 and the values beginning at 94, at 104, 121 and 138 for Kind, Size and
// Where, 183 and 200 for Created and Modified; the Label pop-up at 94, 248,
// 174 wide; Locked at 31, 356 there. The dates are written as it wrote them:
// "Mon, 13 Sep 1999, 12:00 PM".
//
// What is true here: Kind is the program a double-click gives the thing to
// (files.js); Size is what the disk says it takes and, for a file, its bytes,
// and for a folder how many things are in it; Where is the path, written the
// Mac's way with colons; Created is the file's birth where the disk keeps
// one; the Label pop-up sets the label as File > Label does; Locked takes
// away, or gives back, the owner's leave to write (chmod), and is dimmed for
// what the Finder here will not move or rename, and on another machine.
//
// Not as it was: one Info window, for the thing last asked about (Mac OS 9
// had one for each); Show has General Information only (it had Sharing and,
// for a program, Memory); the name is not changed here (a click on a name in
// a list does that); no Version, no Comments and no Stationery Pad, which
// there is nothing here to keep, so Locked stands where Comments began.

import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, exec, checking, window as appWindow } from "herdr";
import { C, geneva, charcoal, icon, framed, shared, setShared, closeOverlay, alert } from "./kit.js";
import { popupButton, checkbox } from "./controls.js";
import { floatHandle, noteFloat } from "./drag.js";
import { LABELS, labelPath } from "./files.js";
import { showsIn, pictureIcon } from "./pictureviewer.js";
import { readsIn } from "./acrobat.js";
import { opensInBBEdit } from "./bbedit.js";
import { playsIn } from "./audion.js";

const NAME = "get-info";
const key = (k) => `sosumi.${NAME}.${k}`;
const INSIDE = 339;
export const INFO_WIDTH = INSIDE + 13;
const TALL = 262;

// What it is about: { on, path, name, dir, label, kept, facts: { size, disk, items, made, changed, writable } | null, want }.
let I = null;
let tick = 0;
function told() {
  tick += 1;
  setShared(key("tick"), tick);
}

// A thing's facts: its bytes, what it takes on the disk in K, when it was made (0 if the disk does not
// say) and changed, whether its owner may write it, and for a folder how many things are in it.
const FACTS = `f=$1
[ -e "$f" ] || exit 4
if stat -c %s "$f" >/dev/null 2>&1; then stat -c '%s %W %Y' "$f"; else stat -f '%z %B %m' "$f"; fi
du -sk "$f" 2>/dev/null | cut -f1 | head -1
[ -w "$f" ] && echo yes || echo no
if [ -d "$f" ]; then ls -A "$f" 2>/dev/null | wc -l; fi
exit 0`;

/** File > Get Info: the window is to be about `file` (files.js: chosenFile). The menu bar then opens it. */
export function showInfo(file) {
  I = { ...file, facts: null, want: true };
  told();
}

/** Get Info's turn, from the menu bar's timer: the facts are asked for (not from the window, which is made anew each time it comes forward). */
export function infoTurn() {
  if (checking()) return;
  // Left open when Herdr was shut, it is about nothing now: it is put away.
  if (!I && shared(key("hidden")) === false) return void setShared(key("hidden"), true);
  if (!I?.want) return;
  I.want = false;
  const it = I;
  void (async () => {
    let r;
    try {
      r = await exec("sh", ["-c", FACTS, "sh", it.path], { on: it.on || null, timeout: 20000 });
    } catch {
      return;
    }
    if (I !== it || r.code !== 0) return;
    const [first, disk, writable, items] = r.stdout.trim().split("\n");
    const [size, made, changed] = (first ?? "").split(" ").map(Number);
    it.facts = { size, disk: Number(disk) || 0, made, changed, writable: writable === "yes", items: items === undefined ? null : Number(items) };
    told();
  })();
}

/** What its controls ask ("sosumi.info-…"): a label, or Locked. */
export function infoCommand(c) {
  if (!I) return;
  const it = I;
  if (c.startsWith("label-")) return labelPath(it.on, it.path, it.name, Number(c.slice(6)), (n) => I === it && ((it.label = n), told()));
  if (c === "lock" && it.facts && !it.kept && !it.on) {
    const lock = it.facts.writable;
    void exec("chmod", [lock ? "a-w" : "u+w", it.path], { timeout: 10000 })
      .then((r) => {
        if (r.code !== 0) return alert({ sign: "stop", message: `“${it.name}” could not be ${lock ? "locked" : "unlocked"}.`, ok: "OK", cancel: false });
        if (I === it) it.want = true;
      })
      .catch(() => {});
  }
}

// "Mon, 13 Sep 1999, 12:00 PM", as Get Info wrote a date.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function when(secs) {
  if (!secs || secs < 0) return "—";
  const d = new Date(secs * 1000);
  const h = d.getHours();
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// K as the Finder gave them: "63 K", "1.2 MB", "3.4 GB".
function room(k) {
  if (k < 1024) return `${Math.max(k, 0) || "zero"} K`;
  if (k < 1024 * 1024) return `${Math.round((k / 1024) * 10) / 10} MB`;
  return `${Math.round((k / 1024 / 1024) * 100) / 100} GB`;
}
function kindOf(it) {
  if (it.dir) return "folder";
  if (!it.on && playsIn(it.name)) return "Audion 3 document";
  if (showsIn(it.name)) return "PictureViewer document";
  if (readsIn(it.name)) return "Acrobat™ Reader 4.0 document";
  if (opensInBBEdit(it.name)) return "BBEdit 5.1 document";
  return "SimpleText document";
}
// The path the Mac's way: the disk, then each folder with a colon after it, up to the one the thing is in.
function where(it) {
  const parts = it.path.split("/").filter(Boolean).slice(0, -1);
  return [it.on || "Macintosh HD", ...parts].map((p) => `${p}:`).join(" ");
}

export default class GetInfo {
  init(_p, cx) {
    this.id = props()?.overlay;
    if (!cx || checking()) return;
    // The icon may not have been shown before: drawn again for a while after a change.
    cx.timer.every(250, (cx) => {
      if (Date.now() - (this.changed ?? 0) < 3000) cx.notify();
    });
  }

  render() {
    const stamp = shared(key("tick"));
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.changed = Date.now();
    }
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const it = I;
    const f = it?.facts;
    const bold = (text, right, y) => [0, 1].map((dx) => geneva(div()).absolute().left(right - 80 + dx).top(y).w(80).flex().justify_end().whitespace_nowrap().child(text));
    const value = (text, y) => geneva(div()).absolute().left(82).top(y).w(INSIDE - 96).whitespace_nowrap().overflow_hidden().child(text);
    const line = (label, text, y) => [...bold(label, 78, y), value(text, y)];
    const size = !f ? "" : it.dir ? `${room(f.disk)} on disk${f.items === null ? "" : `, for ${commas(f.items)} item${f.items === 1 ? "" : "s"}`}` : `${room(f.disk)} on disk (${commas(f.size)} bytes)`;
    const art = it?.dir ? "desk-folder" : null;
    const small = it ? (it.dir ? "list-folder" : (pictureIcon(it.name) ?? (readsIn(it.name) ? "list-pdf" : "list-document"))) : "list-document";
    const labels = LABELS.map((l) => ({ label: l.name, ...(l.color ? { swatch: l.color } : {}), act: { run: [`sosumi.info-label-${l.n}`] } }));
    const lockable = Boolean(f) && !it.kept && !it.on;
    let body = div()
      .id("get-info")
      .relative()
      .w(INSIDE)
      .h(TALL)
      .bg(C.g2)
      .text_color(C.black)
      // The icon: the folder's own at 32 px; a file's, which there is only at 16 px here, doubled.
      .child(div().absolute().left(25).top(8).child(art ? icon(art, 32) : icon(small, 32)))
      .child(
        div()
          .absolute()
          .left(67)
          .top(15)
          .w(231)
          .h(20)
          .border(1)
          .border_color(C.black)
          .bg(C.white)
          .overflow_hidden()
          .child(charcoal(div()).absolute().left(3).top(1).whitespace_nowrap().child(it?.name ?? "")),
      )
      // The line etched round the facts, behind "Show:" and its pop-up, which stand in its top side.
      .child(div().absolute().left(13).top(66).w(INSIDE - 26).h(TALL - 66 - 30).border(1).border_color(C.white))
      .child(div().absolute().left(12).top(65).w(INSIDE - 26).h(TALL - 66 - 30).border(1).border_color("#888888"))
      .child(div().absolute().left(20).top(60).w(224).h(12).bg(C.g2))
      .child(charcoal(div()).absolute().left(26).top(56).whitespace_nowrap().child("Show:"))
      .child(div().absolute().left(67).top(54).child(popupButton("info-show", { width: 170, items: [{ label: "General Information", act: {} }], at: 0, behind: !active })))
      .children(line("Kind:", it ? kindOf(it) : "", 82))
      .children(line("Size:", size, 99))
      .children(line("Where:", it ? where(it) : "", 116))
      .children(line("Created:", f ? when(f.made) : "", 161))
      .children(line("Modified:", f ? when(f.changed) : "", 178))
      .children(bold("Label:", 78, 207))
      .child(div().absolute().left(82).top(204).child(popupButton("info-label", { width: 174, items: labels, at: Math.max(0, LABELS.findIndex((l) => l.n === (it?.label ?? 0))), behind: !active || !it })))
      .child(
        div()
          .absolute()
          .left(25)
          .top(TALL - 22)
          .child(checkbox("info-locked", "Locked", { on: Boolean(f) && !f.writable, disabled: !lockable || !active, onClick: () => infoCommand("lock") })),
      );
    const top = {
      id: "get-info",
      title: it ? `${it.name} Info` : "Info",
      active,
      shaded: collapsed,
      onClose: () => {
        setShared(key("hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (bar) => floatHandle(bar, NAME),
    };
    return (
      framed(top, v_flex().child(body))
        .w(INFO_WIDTH)
        .on_size_change((s) => noteFloat(NAME, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
