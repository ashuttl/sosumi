// PictureViewer: what a double-click on a picture in a disk's window opens it
// in (files.js). It is QuickTime 4's, the program Mac OS 9 gave a JPEG, GIF,
// PNG, TIFF or BMP to: read from the Internet control panel's table of name
// endings on a Mac OS 9.0.4 disk (.jpg, .gif, .png, .tif and .bmp go to
// PictureViewer, creator 'ogle'; .pct to SimpleText). A program of its own,
// with a window for every picture that is open (docwin.js), as the real one
// had: while one of them is the front window the menu bar is PictureViewer's
// (File, Edit, Image: menubar.js).
//
// Measured, in Mac OS 9.0.4 itself (reference/pictureviewer/, taken from the
// Mac OS 9 that runs out of sight: bin/mac-start), with QuickTime's Sample
// Image, 256 by 365:
// - The window is the picture and nothing else: a title bar with a close box
//   and a collapse box (no zoom box, no grow box, no scroll bars), the
//   window's 6 px edges, and the picture against the black line inside them.
//   268 by 393 for 256 by 365. Its title is the file's name. It first opened
//   18 px from the screen's left and 8 under the menu bar.
// - Image > Half Size, Normal Size, Double Size: the picture at a half (128
//   by 183: a half px goes up), as it is, and twice over. The window's top
//   left stays where it is, unless its foot would then be off the screen:
//   then it goes up, as far as 2 px under the menu bar and no further (Double
//   Size: 730 px tall on a screen of 600, its top at 22, its foot off the
//   screen).
// - Image > Fill Screen: as large as fits between 2 px under the menu bar and
//   2 px over the screen's foot, in proportion (384 by 548 there), its top
//   2 px under the menu bar, and centred across. Normal Size after it leaves
//   the top left where Fill Screen put it.
// - Image > Rotate Left, Rotate Right: a quarter turn; the window takes the
//   picture's new shape (377 by 284), its top left staying.
// - Its menus, read from the program's own MENU resources and seen: File
//   (Open…, Close, Page Setup…, Print…, Quit; Export… was QuickTime Pro's and
//   was not in the menu without it), Edit (Undo, Cut, Copy, Paste, Clear: only
//   Copy not dimmed), Image (the four sizes, the two turns, Flip Horizontal,
//   Flip Vertical), Help.
// - About PictureViewer: a picture 505 by 182 in a black line, with no title
//   bar, in the middle of the screen; a click puts it away.
// - Its words when a file cannot be shown are its own (STR# 3200, 3201):
//   "Couldn’t display", "it is in an unsupported format.", "it could not be
//   found." How it put them together was not seen: ours.
//
// Ours, and not PictureViewer's: a grow box, in the picture's bottom right
// corner (Andrew, 2026-11-25, wanted to size windows by hand, to see several
// pictures side by side). The real window had none, and no way to size a
// picture but the Image menu's four. Dragged, the picture is made as large as
// fits the outline, in proportion, and the window takes its shape.
//
// Not measured, and ours: where a second window opens (docwin.js); what it
// did with a picture larger than the screen (here it opens as Fill Screen
// leaves it); Flip Horizontal and Flip Vertical were not captured, being what
// they say. A picture narrower than a title bar can be stands at the left of
// a window 64 px wide, on white.
//
// How a picture is drawn. Herdr draws a PNG, a JPEG or a GIF at any size, but
// only from inside its own folder (tried: a path from the disk's top is taken
// as one from there): so each picture shown has a name in "sosumi-pictures"
// in Herdr's folder, for one of those kinds a link to the file where it lies.
// Herdr cannot turn a picture or flip one, and other kinds (TIFF, BMP, WebP)
// are not counted on: for those a copy is made there, a PNG, by ImageMagick,
// or by sips on a Mac (as Place Picture… does, in the Appearance control
// panel). So is a photograph whose file says it is to be shown turned, as a
// camera's does.
// The picture's size is asked of the same programs, or of `file` where there
// is neither. Without ImageMagick or sips a picture can be shown and sized,
// not turned or flipped: an alert says what to install. Copy puts the picture
// as it is shown on the clipboard (wl-copy or xclip; osascript on a Mac).
// Print… sends the picture's file to the printer Page Setup names.
// NOT TRIED: anything of this on a Mac (sips, osascript), and printing.
//
// Only pictures on this computer: Herdr gives a mod no way to bring a file's
// bytes from another machine.
//
// What each window shows is kept here, in the module, which every copy of the
// mod shares (a window behind is in pieces, each a copy); "sosumi.pv.tick"
// tells every copy that something has changed. Which windows are open is
// kept when Herdr is shut (docwin.js), and their pictures are read again; the
// size and the turns are not kept.

import { div, image } from "gpui-kit";
import { props, run, exec, appHome, pickFiles, checking, nextCommand, openOverlay, window as appWindow } from "herdr";
import { C, ASSETS, framedGrow, growCorner, alert, zoom, shared, setShared, effect, platform, closeOverlay, keyOf } from "./kit.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { docName, docWindow, docsOf, openDocWindow, closeDocWindow, docSpot } from "./docwin.js";
import { DOCS } from "./pagesetup.js";

export const PICTUREVIEWER = "pictureviewer";
const TICK = "sosumi.pv.tick";
const FIRST = { x: 18, y: 28 }; // where the first window opens (measured)
const EDGES = { w: 13, h: 29 }; // what of the window is not the picture, with its px of shadow: 6 + 7 across, 22 + 7 down
const UNDER_BAR = 2; // how near the menu bar a window is put
const MENU_BAR = 20; // the menu bar's height, to the foot of its black line (as Mac OS 9's)
const LEAST = 64; // the narrowest the inside of a window is (ours)
const SMALLEST = { w: LEAST + EDGES.w, h: 16 + EDGES.h }; // the smallest the grow box makes a window
const DIR = "sosumi-pictures";
const WARM = 300; // ms a turned picture is drawn out of sight before it is shown
const ABOUT = { w: 507, h: 184 };
export const PV_ABOUT_WIDTH = ABOUT.w;

// The kinds, by the end of a file's name, each with the document icon PictureViewer gave it (its own
// ics8 icons, by tools/mac_icons.py; WebP came later and borrows JPEG's).
const KINDS = { png: "png", jpg: "jpeg", jpeg: "jpeg", jpe: "jpeg", gif: "gif", bmp: "bmp", tif: "tiff", tiff: "tiff", webp: "jpeg" };
const DIRECT = ["png", "jpg", "jpeg", "jpe", "gif"]; // drawn from the file where it lies
const endOf = (name) => String(name).split(".").pop().toLowerCase();
/** Is a file of this name one PictureViewer shows? */
export const showsIn = (name) => String(name).includes(".") && endOf(name) in KINDS;
/** The Finder's small icon for a picture of this name ("list-picture-jpeg" and so on), or null if it is not one. */
export const pictureIcon = (name) => (showsIn(name) ? `list-picture-${KINDS[endOf(name)]}` : null);

// A picture's size and which way up its file says it is: "W H ORIENTATION", or "FILE …" with what `file` says.
const PROBE = `f=$1
[ -r "$f" ] || exit 4
if im=$(command -v magick || command -v identify); then
  case $im in */magick) set -- "$im" identify ;; *) set -- "$im" ;; esac
  "$@" -format '%w %h %[orientation]\\n' "$f[0]" 2>/dev/null || exit 3
elif command -v sips >/dev/null 2>&1; then
  sips -g pixelWidth -g pixelHeight "$f" 2>/dev/null | awk '/pixelWidth/{w=$2}/pixelHeight/{h=$2}END{if(w>0&&h>0)print w,h,"Undefined";else exit 3}'
else
  printf 'FILE %s\\n' "$(file -b "$f")"
fi`;
// A copy to draw: $1 the picture, $2 the file to make, $3 1 to flip it left to right first, $4 the degrees to
// turn it then, clockwise, $5 what this window's older copies' names begin with, $6 "link" if the file will
// do as it is (a link to it is made, or failing that a copy). Leaves with 5 where there is nothing to make
// it with.
const COPY = `mkdir -p "$(dirname "$2")" || exit 3
rm -f "$5"*
if [ "$6" = link ]; then ln -s "$1" "$2" 2>/dev/null || cp "$1" "$2" || exit 3
elif im=$(command -v magick || command -v convert); then
  if [ "$3" = 1 ]; then "$im" "$1[0]" -auto-orient -flop -rotate "$4" "$2" || exit 3
  else "$im" "$1[0]" -auto-orient -rotate "$4" "$2" || exit 3; fi
elif command -v sips >/dev/null 2>&1; then
  sips -s format png "$1" --out "$2" >/dev/null 2>&1 || exit 3
  if [ "$3" = 1 ]; then sips -f horizontal "$2" >/dev/null 2>&1 || exit 3; fi
  if [ "$4" != 0 ]; then sips -r "$4" "$2" >/dev/null 2>&1 || exit 3; fi
else exit 5; fi
exit 0`;
// The clipboard: $1 the file, $2 its kind ("image/png"). Leaves with 5 where there is nothing to do it with.
const CLIP = `if [ -n "$WAYLAND_DISPLAY" ] && command -v wl-copy >/dev/null 2>&1; then wl-copy --type "$2" < "$1" >/dev/null 2>&1 &
elif command -v xclip >/dev/null 2>&1; then xclip -selection clipboard -t "$2" -i "$1" >/dev/null 2>&1 &
else exit 5; fi
exit 0`;

// What each window shows, by the window's name: { path, title, natural: { w, h } (the file's own), turned
// (its file says it is to be shown turned), src (what is drawn: a path), w, h (what is drawn, at Normal
// Size), scale, flop, turn (the picture is flipped left to right, then turned by `turn` quarters clockwise:
// every turn and flip there is, is one of those eight), busy, at (the window's place, as last drawn) }.
const PICS = {};
let tick = 0;
let front = null; // the front window's name, as last drawn in front
let made = 0; // counts copies, for their names

function told() {
  tick += 1;
  setShared(TICK, tick);
}

const stop = (message) => alert({ sign: "stop", message, ok: "OK", cancel: false });

/** The picture's size as its file gives it, { w, h, turned }, or a number saying why not (4: not found; 3: not a picture). */
async function probe(path) {
  let r;
  try {
    r = await exec("sh", ["-c", PROBE, "sh", path], { timeout: 30000 });
  } catch {
    return 3;
  }
  if (r.code !== 0) return r.code === 4 ? 4 : 3;
  const out = r.stdout.trim().split("\n")[0] ?? "";
  if (out.startsWith("FILE ")) {
    const m = /precision \d+, (\d+)x(\d+)/.exec(out) ?? /, (\d+) x (\d+)/.exec(out);
    return m ? { w: Number(m[1]), h: Number(m[2]), turned: false } : 3;
  }
  const [w, h, way] = out.split(" ");
  if (!(Number(w) > 0 && Number(h) > 0)) return 3;
  return { w: Number(w), h: Number(h), turned: Boolean(way) && !["Undefined", "TopLeft", "undefined"].includes(way) };
}

// What is drawn for the picture as it is now flipped and turned: a link to the file itself where that will
// do, or a copy made for it. Says whether there is something to draw (0), or why not (5: nothing to make a
// copy with; 3).
async function draw(name) {
  const p = PICS[name];
  const plain = !p.flop && !p.turn && !p.turned && DIRECT.includes(endOf(p.path));
  made += 1;
  const file = `${name}-${Date.now().toString(36)}${made}.${plain ? endOf(p.path) : "png"}`;
  const dir = `${appHome()}/${DIR}`;
  let r;
  try {
    r = await exec("sh", ["-c", COPY, "sh", p.path, `${dir}/${file}`, p.flop ? "1" : "0", String(p.turn * 90), `${dir}/${name}-`, plain ? "link" : "make"], { timeout: 120000 });
  } catch {
    return 3;
  }
  if (r.code !== 0) return r.code === 5 ? 5 : 3;
  const size = plain ? { w: p.natural.w, h: p.natural.h } : await probe(`${dir}/${file}`);
  if (typeof size === "number") return 3;
  p.src = `${DIR}/${file}`;
  p.w = size.w;
  p.h = size.h;
  return 0;
}

const NO_TOOLS = () =>
  platform() === "macos"
    ? "it could not be made ready for the screen."
    : "ImageMagick is not installed.\nIt is what turns a picture, and reads the kinds Herdr does not, on this computer. Install it (the package is “imagemagick”) and try again.";

// The screen, in the units Herdr's zoom multiplies: its size, and the menu bar's height.
function screen() {
  const z = zoom();
  const view = window.viewport_size();
  return { w: view.width / z, h: view.height / z, bar: MENU_BAR };
}

// The largest the picture can be shown: between 2 px under the menu bar and 2 px over the screen's foot (measured), and as much across (ours).
function fillScale(p) {
  const s = screen();
  return Math.max(0.01, Math.min((s.w - 2 * UNDER_BAR - (EDGES.w - 1)) / p.w, (s.h - s.bar - 2 * UNDER_BAR - (EDGES.h - 1)) / p.h));
}

const shownSize = (p) => ({ w: Math.max(1, Math.round(p.w * p.scale)), h: Math.max(1, Math.round(p.h * p.scale)) });
const inside = (p) => Math.max(LEAST, shownSize(p).w); // how wide the window's inside is

// The window is put where its new size wants it. fill: as Fill Screen put it. Otherwise its top left stays,
// unless its foot or its right side would be off the screen: then it goes up, or left, as far as it may.
function place(name, fill = false) {
  const p = PICS[name];
  const z = zoom();
  const s = screen();
  const size = shownSize(p);
  const w = inside(p) + EDGES.w;
  const h = size.h + EDGES.h;
  const at = p.at ?? docSpot(name, FIRST);
  let x = at.x / z;
  let y = at.y / z;
  if (fill) {
    x = Math.max(0, Math.floor((s.w - w) / 2));
    y = s.bar + UNDER_BAR;
  } else {
    if (y + h - 1 > s.h) y = Math.max(s.bar + UNDER_BAR, s.h - (h - 1));
    if (x + w - 1 > s.w) x = Math.max(0, s.w - (w - 1));
  }
  const to = { x: Math.round(x * z), y: Math.round(y * z) };
  if (to.x === at.x && to.y === at.y) return;
  p.at = to;
  setShared(`sosumi.${name}.at`, to);
  run(`sosumi.move-${name}`);
}

/**
 * Opens a picture in PictureViewer, in a window of its own; one open already comes to the front. Says in an
 * alert why not, if it cannot be shown.
 */
export async function openPicture(path, on, title) {
  if (checking()) return;
  const called = title ?? path.split("/").pop();
  if (on) return void stop(`Couldn’t display “${called}” because it is on another computer.\nPictureViewer shows the pictures on this one.`);
  const name = docName(PICTUREVIEWER, "", path);
  if (docWindow(name) && PICS[name]) return void run(`sosumi.open-${name}`);
  if (PICS[name]?.busy) return;
  PICS[name] = { path, title: called, busy: true, scale: 1, flop: false, turn: 0 };
  const fail = (why) => {
    delete PICS[name];
    closeDocWindow(name);
    stop(`Couldn’t display “${called}” because ${why}`);
  };
  const size = await probe(path);
  if (typeof size === "number") return fail(size === 4 ? "it could not be found." : "it is in an unsupported format.");
  const p = PICS[name];
  p.natural = { w: size.w, h: size.h };
  p.turned = size.turned;
  const how = await draw(name);
  if (how !== 0) return fail(how === 5 ? NO_TOOLS() : "it is in an unsupported format.");
  // One too large for the screen opens as Fill Screen would leave it (ours: what PictureViewer did is not measured).
  const most = fillScale(p);
  const large = most < 1;
  if (large) p.scale = most;
  p.busy = false;
  if (!docWindow(name)) effect("wopn");
  openDocWindow({ program: PICTUREVIEWER, on: "", path, title: called }, FIRST);
  p.at = docSpot(name, FIRST);
  place(name, large);
  told();
  run(`sosumi.open-${name}`);
}

/** The windows left open when Herdr was shut have their pictures read again: call from a timer. */
export function picturesTurn() {
  if (checking()) return;
  for (const w of docsOf(PICTUREVIEWER)) {
    if (PICS[w.name]) continue;
    PICS[w.name] = { path: w.path, title: w.title, busy: true, scale: 1, flop: false, turn: 0 };
    void (async () => {
      const p = PICS[w.name];
      const size = await probe(w.path);
      if (typeof size !== "number") {
        p.natural = { w: size.w, h: size.h };
        p.turned = size.turned;
        if ((await draw(w.name)) === 0) {
          p.scale = Math.min(1, fillScale(p));
          p.busy = false;
          return told();
        }
      }
      // It is gone, or cannot be shown now: its window goes, without a word.
      delete PICS[w.name];
      closeDocWindow(w.name);
    })();
  }
}

/** Has PictureViewer a window open? */
export const picturesOpen = () => docsOf(PICTUREVIEWER).length > 0;

function close(name) {
  if (!docWindow(name)) return;
  closeDocWindow(name);
  const dir = `${appHome()}/${DIR}`;
  void exec("sh", ["-c", 'rm -f "$1"*', "sh", `${dir}/${name}-`], { timeout: 10000 }).catch(() => {});
  delete PICS[name];
  if (front === name) front = null;
  told();
}

// A size chosen: the picture's, and the window's place after it.
function size(name, to) {
  const p = PICS[name];
  p.scale = to === "fill" ? fillScale(p) : to;
  place(name, to === "fill");
  told();
}

// A turn or a flip: flop and turn after it, and the picture drawn anew. Its size on the screen stays as it was chosen.
async function turn(name, how) {
  const p = PICS[name];
  if (p.busy) return;
  const was = { flop: p.flop, turn: p.turn };
  // Flipped left to right, a picture turned k quarters is one turned back k quarters and flipped first.
  if (how === "left") p.turn = (p.turn + 3) % 4;
  else if (how === "right") p.turn = (p.turn + 1) % 4;
  else {
    p.flop = !p.flop;
    p.turn = ((how === "flip-v" ? 6 : 4) - p.turn) % 4;
  }
  p.busy = true;
  const shown = { src: p.src, w: p.w, h: p.h };
  const done = await draw(name);
  if (done === 0) {
    // Herdr draws nothing for a picture until it has read it: the new one is drawn out of sight for a
    // moment first (render: `warm`), the old one still showing, so that the window does not go white.
    const next = { src: p.src, w: p.w, h: p.h };
    Object.assign(p, shown, { warm: next.src });
    told();
    await exec("sleep", [String(WARM / 1000)], { timeout: 5000 }).catch(() => {}); // (a mod has no clock to wait by outside a window)
    if (PICS[name] !== p) return;
    Object.assign(p, next, { warm: null });
  }
  p.busy = false;
  if (done !== 0) {
    Object.assign(p, was);
    return void stop(`Couldn’t display “${p.title}” that way because ${done === 5 ? NO_TOOLS() : "of an error."}`);
  }
  place(name);
  told();
}

// Edit > Copy: the picture as it is shown, to the clipboard.
async function copy(name) {
  const p = PICS[name];
  const file = `${appHome()}/${p.src}`;
  const kind = { png: "image/png", gif: "image/gif" }[endOf(file)] ?? "image/jpeg";
  let code = 3;
  try {
    if (platform() === "macos") {
      const as = { "image/png": "«class PNGf»", "image/gif": "GIF picture" }[kind] ?? "JPEG picture";
      code = (await exec("osascript", ["-e", `set the clipboard to (read (POSIX file ${JSON.stringify(file)}) as ${as})`], { timeout: 30000 })).code;
    } else code = (await exec("sh", ["-c", CLIP, "sh", file, kind], { timeout: 30000 })).code;
  } catch {}
  if (code !== 0) stop(`Couldn’t copy “${p.title}” because ${code === 5 ? "there is nothing here to put a picture on the clipboard with.\nInstall “wl-clipboard” (or “xclip”) and try again." : "of an error."}`);
}

/** File > Open…: the system's file box, for one picture or several. */
async function openBox() {
  const picked = await pickFiles({ prompt: "Open", multiple: true });
  for (const path of picked ?? []) await openPicture(path, "", path.split("/").pop());
}

/**
 * What the menus and the keys ask of PictureViewer ("sosumi.pv-…"): heard by the menu bar, which says which
 * window is in front (`top`), since no window need be open for Open… or About.
 */
export function pictureCommand(c, top) {
  if (c === "open") return void openBox().catch((e) => console.log(`sosumi pictureviewer: open failed: ${e}`));
  if (c === "about") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ABOUT.w, props: { role: "pv-about" } });
  if (c === "focus") return; // heard by the front window itself
  const name = PICS[top] ? top : PICS[front] ? front : null;
  if (!name || PICS[name].busy || !PICS[name].src) return;
  if (c === "close") return close(name);
  if (c === "quit") return docsOf(PICTUREVIEWER).forEach((w) => close(w.name));
  if (c === "half") return size(name, 0.5);
  if (c === "normal") return size(name, 1);
  if (c === "double") return size(name, 2);
  if (c === "fill") return size(name, "fill");
  if (["left", "right", "flip-h", "flip-v"].includes(c)) return void turn(name, c).catch((e) => console.log(`sosumi pictureviewer: ${c} failed: ${e}`));
  if (c === "copy") return void copy(name).catch((e) => console.log(`sosumi pictureviewer: copy failed: ${e}`));
}

// For Print… (pagesetup.js): the front picture's file, as it is shown.
DOCS.pictureviewer = () => {
  const p = PICS[front];
  return p?.src ? { name: p.title, file: `${appHome()}/${p.src}` } : null;
};

// The keys, while a picture's window has them: PictureViewer's own (its MENU resources).
const KEYS = { "cmd-0": "half", "cmd-1": "normal", "cmd-2": "double", "cmd-3": "fill", "cmd-[": "left", "cmd-]": "right", "cmd-w": "close", "cmd-c": "copy", "cmd-o": "open" };

export default class PictureViewer {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.name = p.win;
    this.top = p.wm?.top === true; // the window whole and in front, not a piece of it behind
    if (!cx || checking()) return;
    this.handle = cx.focus_handle();
    if (this.top) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    // A picture not shown before is drawn once it is loaded: so it is drawn again for a while after a change.
    cx.timer.every(200, (cx) => {
      if (Date.now() - (this.changed ?? 0) < 4000) cx.notify();
    });
    // A menu takes the keys while it is open, and gives them back ("sosumi.pv-focus": menu.js).
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c !== "pv-focus" || !this.top) continue;
        this.handle.focus();
        cx.notify();
      }
    });
  }

  render() {
    const stamp = shared(TICK); // drawn again when a picture changes
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.changed = Date.now();
    }
    const name = this.name;
    const win = docWindow(name);
    const p = PICS[name];
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    if (this.top) front = name;
    const collapsed = shared(`sosumi.${name}.collapsed`) === true;
    const roll = () => setShared(`sosumi.${name}.collapsed`, !collapsed);
    if (p) p.at = docSpot(name, FIRST);
    // The grow box was dragged: the picture as large as fits the outline it left, in proportion. (What was
    // kept under this name before the window opened is not a drag: the first drawing only takes note of it.)
    const dragged = shared(`sosumi.${name}.size`);
    const mark = dragged ? `${dragged.w}x${dragged.h}` : "";
    if (p?.src) {
      if (p.sized !== undefined && p.sized !== mark && dragged) p.scale = Math.max(0.01, Math.min((dragged.w - EDGES.w) / p.w, (dragged.h - EDGES.h) / p.h));
      p.sized = mark;
    }
    const ready = Boolean(p?.src);
    const size = ready ? shownSize(p) : { w: 256, h: 192 };
    const wide = ready ? inside(p) : size.w;
    let body = div().id(`${name}-picture`).relative().w(wide).h(size.h).flex_none().overflow_hidden().bg(C.white);
    if (ready) body = body.child(image(p.src).absolute().left(0).top(0).w(size.w).h(size.h));
    if (p?.warm) body = body.child(image(p.warm).absolute().left(0).top(0).w(1).h(1).opacity(0));
    // The grow box, over the picture's corner (ours: see the top).
    body = body.child(div().absolute().right(0).bottom(0).child(floatGrowHandle(growCorner(`${name}-grow`), name, SMALLEST, 7, true)));
    const top = {
      id: name,
      title: win?.title ?? p?.title ?? "",
      active,
      shaded: collapsed,
      onClose: () => run("sosumi.pv-close"),
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, name),
    };
    let el = framedGrow(top, body)
      .w(wide + EDGES.w)
      .on_size_change((s) => noteFloat(name, s))
      // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.handle?.focus();
      })
      .on_key_down((e, cx) => {
        const c = KEYS[keyOf(e)];
        if (!c) return;
        run(`sosumi.pv-${c}`);
        cx.stop_propagation();
      });
    if (this.handle) el = el.track_focus(this.handle);
    return el;
  }
}

/** About PictureViewer: its picture, in the middle of the screen, put away by a click (or Return, or Escape). */
export class PictureAbout {
  init(_p, cx) {
    this.id = props()?.overlay;
    if (!cx || checking()) return;
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(250, () => this.handle.focus());
  }

  render() {
    let el = div()
      .id("pv-about")
      .relative()
      .w(ABOUT.w)
      .h(ABOUT.h)
      .bg(C.white)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(() => closeOverlay(this.id))
      .on_key_down((e, cx) => {
        if (e.key !== "escape" && e.key !== "enter") return;
        closeOverlay(this.id);
        cx.stop_propagation();
      })
      .child(image(`${ASSETS}/icons/pictureviewer-about.png`).absolute().left(0).top(0).w(ABOUT.w).h(ABOUT.h));
    if (this.handle) el = el.track_focus(this.handle);
    return el;
  }
}
