// Acrobat Reader 4.0: what a double-click on a PDF in a disk's window opens it
// in (files.js). Adobe's, as it stood on a Mac OS 9 disk beside the system
// (Andrew, 2026-11-25: "we should have a PDF reader, too", and Adobe's own,
// not one of ours). A program of its own, with a window for every document
// that is open (docwin.js); while one of them is the front window the menu
// bar is Acrobat Reader's (menubar.js).
//
// Measured, in Mac OS 9.0.4 itself (reference/acrobat/, taken from the Mac OS
// 9 that runs out of sight: bin/mac-start), with the ReadMe.pdf it came with:
// - The window: a title bar with close, zoom and collapse boxes. Under it the
//   tool bar, 27 px tall (a white line, 25 px of #cecece, a line of #9c9c9c),
//   and a black line. Then the page on #9c9c9c, with a scroll bar down the
//   side; a black line; and along the foot, in the 14 px a scroll bar takes:
//   a button, the zoom's figure in a white field as wide as the figure wants
//   (39 px for "99%", 45 for "100%"), its pop-up's arrow, first and previous
//   page, "2 of 3" in a white field 45 px wide, next and last, the page's
//   size in a gray field 66 px wide ("8.5 x 11 in"), the layout's button, and
//   then the bar that scrolls sideways and the grow box.
// - The tool bar's buttons are 23 px square, in groups: open, print; the pane
//   at the left; the hand, the zoom tool; the text tool; first, previous,
//   next, last page; back, forward; Actual Size, Fit in Window, Fit Width;
//   the two turns; Find. One chosen (a tool, a zoom) or held is its picture
//   a px right and down inside a sunken line: black over it and at its left,
//   white under it and at its right. One that cannot be used is gray (first
//   and previous on the first page, and so on).
// - Its menus, as seen (menu-*.png): File, Edit, Document, View, Window, Help.
// - It opened ReadMe.pdf at Fit Width, on one page (View > Single Page).
// - The splash it starts with is also its About box: a picture, 505 by 379,
//   in a black line with a shadow.
// - Its icons are its own, from its resource fork (tools/acrobat_art.py).
//
// The pages are drawn better than Reader 4 drew them: by poppler (pdftoppm),
// at the display's own pixels, smoothed. Each page shown is a PNG made for
// that size in "sosumi-pdf" in Herdr's folder (Herdr draws only pictures from
// inside it), kept while the window is open so that going back to a page is
// at once. A turned view wants ImageMagick as well (or sips on a Mac).
//
// Ours, or not measured: the 4 px of gray round a page and its plain black
// line (the top was measured; the rest is taken to be the same); the keys
// that are not in its menus (the arrows, Page Up and Down, Home, End, Space);
// that the wheel past a page's foot goes to the next page, and past its head
// to the one before; where a second window opens (docwin.js); the first
// window's size. The buttons at the foot do not look pressed while held.
//
// The pane at the left (the tool bar's third button; Window > Show Bookmarks,
// Show Thumbnails): 184 px of bookmarks or thumbnails under a strip of two
// tabs, a scroll bar, and a bar 6 px wide between it and the page, measured
// (pane-*.png). A bookmark is a page's picture and its name, 18 px to a row,
// 20 px further in for each level, with a triangle before one that has
// others under it; a click goes to its page. They are the document's own
// outline, read by poppler (pdftohtml). A thumbnail is the page 76 px wide
// with its number under it, the one showing in the highlight's tint; a click
// goes to it. Ours: the thumbnails are real pictures of the pages (Reader 4
// showed gray boxes until asked to make them); top-level bookmarks are bold
// and the rest plain (in the real one a bookmark's own style said which); the
// pane cannot be made wider, has no bar along its foot and no menu at its
// strip's right end; the box that shows what part of the page is in view is
// left out.
//
// Document > Go To Page… (Command-N): its box, after the capture (go-to-page.png).
//
// Edit > Find… (Command-F, the tool bar's binoculars) and Find Again
// (Command-G): the box after the capture (find.png), with its three check
// boxes. The words of each page and where they lie are poppler's (pdftotext
// -bbox); what is found is gone to, and marked on the page in the highlight
// colour (the real one showed it white on black, which a mod cannot draw over
// a picture). Ours: the box has a window's title bar (the real one's was
// thinner); the words of the alert when nothing is found.
//
// Not built: the zoom and text tools, Continuous and Facing pages, Full
// Screen, links, Copy. Their buttons and items are
// there, and do nothing or are dimmed.
//
// Only documents on this computer: Herdr gives a mod no way to bring a file's
// bytes from another machine.
// NOT TRIED: anything of this on a Mac.

import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, run, exec, appHome, pickFiles, checking, nextCommand, openOverlay, window as appWindow } from "herdr";
import { C, ASSETS, framedGrow, growCorner, alert, zoom, perPx, shared, setShared, effect, platform, closeOverlay, icon, geneva, geneva9, openMenu, dialog, DIALOG_FRAME, charcoal, largeFamily, highlight, keyOf } from "./kit.js";
import { InputState, Input } from "gpui-base";
import { ScrollBar, SCROLL_BAR, followBars, pushButton, defaultButton, checkbox, RING } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { docName, docWindow, docsOf, openDocWindow, closeDocWindow, docSpot } from "./docwin.js";
import { DOCS } from "./pagesetup.js";

export const ACROBAT = "acrobat";
const TICK = "sosumi.ar.tick";
const DIR = "sosumi-pdf";
const FIRST = { x: 18, y: 28 }; // where the first window opens (ours)
const FRAME = 13; // a window's two edges and its px of shadow
const TOOLBAR = 27;
const BAR_ART = 500; // how much of the tool bar is a picture; the rest is plain
const CELL = 23;
const GRAY = "#9c9c9c";
const FACE = "#cecece";
const PAD = 4; // the gray round a page
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + TOOLBAR + 1 + 1 + SCROLL_BAR + 7 };
const SIZE = { w: 500 + AROUND.w, h: 420 + AROUND.h }; // a new window's size (ours)
const LEAST = { w: 340 + AROUND.w, h: 120 + AROUND.h };
const STEPS = [0.125, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4, 8]; // Zoom In and Zoom Out go by these (its pop-up's, with 75%; 1600% is left out)
const MOST_PX = 6000; // the widest a page is ever made, in the display's pixels
const KEPT = 10; // pages kept made, for a window
const ABOUT = { w: 506, h: 380 };
export const AR_ABOUT_WIDTH = ABOUT.w;
const WHEEL = 24;
// The pane at the left: its body, the line and scroll bar beside it, a line, and the bar between it and the page.
const PANE = { body: 184, strip: 17, split: 6, row: 18, indent: 20, thumb: 76 };
PANE.w = PANE.body + 1 + SCROLL_BAR + 1 + PANE.split;
const PANE_KEY = "sosumi.acrobat.pane"; // the tab last shown, for the next time the pane is opened
const THUMBS_MOST = 400; // pages given thumbnails
const GOTO = { w: 228, h: 92 };
const FIND = { w: 351, h: 108 };
const FIND_PAGES = 40; // pages whose words are asked for at a time

// The tool bar's buttons: where each one's 23 px begins, in the bar's picture (tools/acrobat_art.py), and
// what it asks for ("sosumi.ar-…"). Those with nothing to ask are part of the picture only.
const TOOLS = [
  ["open", 38, "open"],
  ["print", 61, "print"],
  ["pane", 90, "pane"],
  ["hand", 119, null],
  // Ours: the zoom tool and the text tool do nothing here, so they are dimmed for good (IDLE).
  ["zoom", 142, null],
  ["text", 171, null],
  ["first", 200, "first"],
  ["prev", 223, "prev"],
  ["next", 246, "next"],
  ["last", 269, "last"],
  ["back", 298, "back"],
  ["forward", 321, "forward"],
  ["actual", 350, "actual"],
  ["fit", 373, "fit"],
  ["width", 396, "width"],
  ["ccw", 425, "ccw"],
  ["cw", 448, "cw"],
  ["find", 477, "find"],
];

const IDLE = ["zoom", "text"];

/** Is a file of this name one Acrobat Reader shows? */
export const readsIn = (name) => /\.pdf$/i.test(String(name));

// What `pdfinfo` says of a document, or why not: 4 not found, 5 no pdfinfo, 3 not a PDF it can read.
const PROBE = `[ -r "$1" ] || exit 4
command -v pdfinfo >/dev/null 2>&1 || exit 5
n=$(pdfinfo "$1" 2>/dev/null | awk '/^Pages:/{print $2}')
[ -n "$n" ] || exit 3
[ "$n" -gt 2000 ] && n=2000
pdfinfo -f 1 -l "$n" "$1" 2>/dev/null || exit 3`;
// The document's bookmarks, as poppler's pdftohtml gives its outline (nothing, if it has none or there is no pdftohtml).
const OUTLINE = `command -v pdftohtml >/dev/null 2>&1 || exit 0
pdftohtml -i -xml -stdout -f 1 -l 1 "$1" 2>/dev/null | sed -n '/<outline>/,$p'`;
// Every page's thumbnail at once: $1 the document, $2 what the files' names begin with, $3 the last page, $4 how wide in pixels.
const THUMBS = `mkdir -p "$(dirname "$2")" || exit 3
pdftoppm -png -cropbox -f 1 -l "$3" -scale-to-x "$4" -scale-to-y -1 "$1" "$2" || exit 3`;
// The words of pages $2 to $3 of $1, each with where it lies on its page, in points from the page's top left.
const WORDS = `command -v pdftotext >/dev/null 2>&1 || exit 5
pdftotext -bbox -cropbox -f "$2" -l "$3" "$1" - 2>/dev/null`;
// A page made: $1 the document, $2 the page, $3 how wide in pixels, $4 the PNG to make, $5 degrees to turn
// it, clockwise. Leaves with 5 where there is nothing to make it with, 6 nothing to turn it with.
const MAKE = `mkdir -p "$(dirname "$4")" || exit 3
command -v pdftoppm >/dev/null 2>&1 || exit 5
pdftoppm -png -cropbox -singlefile -f "$2" -l "$2" -scale-to-x "$3" -scale-to-y -1 "$1" "\${4%.png}" || exit 3
[ "$5" = 0 ] && exit 0
if im=$(command -v magick || command -v convert); then "$im" "$4" -rotate "$5" "$4" || exit 3
elif command -v sips >/dev/null 2>&1; then sips -r "$5" "$4" >/dev/null 2>&1 || exit 3
else exit 6; fi`;

// What each window shows, by the window's name: { path, title, pages, sizes: [{ w, h }] (each page's, in
// points, as it lies), page (from 1), mode ("width", "fit", "actual" or a number: the scale), turn (quarters
// clockwise), shown: { src, key } (the picture drawn now), cache: { key: src }, want (the key that should
// show), busy, back: [], forward: [] (pages been to), bar, across (its scroll bars) }.
const DOC = {};
let tick = 0;
let front = null;
let made = 0;

function told() {
  tick += 1;
  setShared(TICK, tick);
}

const stop = (message) => alert({ sign: "stop", message, ok: "OK", cancel: false });
const NO_POPPLER = () =>
  platform() === "macos"
    ? "poppler is not installed.\nIt is what draws a PDF’s pages here. Install it (“brew install poppler”) and try again."
    : "poppler is not installed.\nIt is what draws a PDF’s pages here. Install it (the package is “poppler” or “poppler-utils”) and try again.";

async function probe(path) {
  let r;
  try {
    r = await exec("sh", ["-c", PROBE, "sh", path], { timeout: 30000 });
  } catch {
    return 3;
  }
  if (r.code !== 0) return [3, 4, 5].includes(r.code) ? r.code : 3;
  const sizes = [];
  let pages = 0;
  for (const line of r.stdout.split("\n")) {
    let m;
    if ((m = /^Pages:\s+(\d+)/.exec(line))) pages = Number(m[1]);
    else if ((m = /^Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+) pts/.exec(line))) sizes[Number(m[1]) - 1] = { w: Number(m[2]), h: Number(m[3]) };
    else if ((m = /^Page\s+(\d+) rot:\s+(\d+)/.exec(line))) {
      const s = sizes[Number(m[1]) - 1];
      if (s && Number(m[2]) % 180 === 90) sizes[Number(m[1]) - 1] = { w: s.h, h: s.w };
    }
  }
  if (!pages || !sizes[0]) return 3;
  return { pages, sizes, outline: await outlineOf(path) };
}

const unescaped = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
// The bookmarks: [{ depth, title, page, kids: has others under it }], in order.
async function outlineOf(path) {
  let out = "";
  try {
    out = (await exec("sh", ["-c", OUTLINE, "sh", path], { timeout: 30000 })).stdout;
  } catch {
    return [];
  }
  const items = [];
  let depth = 0;
  for (const line of out.split("\n")) {
    const t = line.trim();
    if (t === "<outline>") depth += 1;
    else if (t === "</outline>") depth -= 1;
    else {
      const m = /^<item page="(\d+)">(.*)<\/item>$/.exec(t);
      if (m) items.push({ depth: Math.max(0, depth - 1), title: unescaped(m[2]).replace(/[\u200b\s]+/g, " ").trim(), page: Number(m[1]), kids: false });
    }
  }
  items.forEach((it, i) => (it.kids = items[i + 1] !== undefined && items[i + 1].depth > it.depth));
  return items;
}

// The words of the pages from `a` to `b`, kept: p.words[page] = [{ t, x0, y0, x1, y1 }]. False if they cannot be had.
async function readWords(p, a, b) {
  let r;
  try {
    r = await exec("sh", ["-c", WORDS, "sh", p.path, String(a), String(b)], { timeout: 120000 });
  } catch {
    return false;
  }
  if (r.code !== 0) return false;
  let page = a - 1;
  for (const line of r.stdout.split("\n")) {
    if (line.includes("<page ")) {
      page += 1;
      p.words[page] = [];
      continue;
    }
    const m = /<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*)<\/word>/.exec(line);
    if (m && p.words[page]) p.words[page].push({ t: unescaped(m[5]), x0: Number(m[1]), y0: Number(m[2]), x1: Number(m[3]), y1: Number(m[4]) });
  }
  for (let n = a; n <= b; n++) p.words[n] ??= [];
  return true;
}

// Where `q` is on a page, at or after word `from` (or, backwards, at or before it): { index, box } or null.
function hitOn(words, find, from) {
  const fold = (t) => (find.mcase ? t : t.toLowerCase());
  const bare = (t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const want = fold(find.q.trim().split(/\s+/).join(" "));
  const n = want.split(" ").length;
  const order = [];
  for (let i = 0; i + n <= words.length; i++) order.push(i);
  if (find.back) order.reverse();
  for (const i of order) {
    if (find.back ? i > from : i < from) continue;
    const got = words.slice(i, i + n);
    const text = fold(got.map((w) => w.t).join(" "));
    if (find.whole ? fold(got.map((w) => bare(w.t)).join(" ")) === want || text === want : text.includes(want))
      return { index: i, box: { x0: Math.min(...got.map((w) => w.x0)), y0: Math.min(...got.map((w) => w.y0)), x1: Math.max(...got.map((w) => w.x1)), y1: Math.max(...got.map((w) => w.y1)) } };
  }
  return null;
}

// Find, and Find Again: from just past what was last found (or the head of the page showing), on through
// the document and round to where it began.
async function find(name) {
  const p = DOC[name];
  if (!p || p.reading || !p.find?.q.trim() || p.finding) return;
  p.finding = true;
  try {
    const back = p.find.back;
    const step = back ? -1 : 1;
    const startAt = p.hit && p.hit.page === p.page ? p.hit.index + step : back ? Infinity : 0;
    for (let k = 0; k <= p.pages; k++) {
      const page = ((p.page - 1 + step * k + p.pages * 2) % p.pages) + 1;
      if (!p.words[page]) {
        const a = back ? Math.max(1, page - FIND_PAGES + 1) : page;
        if (!(await readWords(p, a, Math.min(p.pages, a + FIND_PAGES - 1)))) {
          return void stop("Acrobat Reader could not search this document: its words could not be read.\nThat wants poppler’s pdftotext.");
        }
        if (DOC[name] !== p) return;
      }
      // The page begun on is searched from where the last find was, and again whole when the search comes round to it.
      const from = k === 0 ? startAt : back ? Infinity : 0;
      const hit = hitOn(p.words[page], p.find, from);
      if (hit && !(k === p.pages && p.hit && hit.index === p.hit.index && page === p.hit.page)) {
        p.hit = { page, ...hit };
        if (page !== p.page) go(p, page);
        p.reveal = true;
        return told();
      }
    }
    alert({ sign: "note", message: `Acrobat Reader has finished searching the document. “${p.find.q.trim()}” was not found.`, ok: "OK", cancel: false, cancelCommand: "sosumi.ar-focus" });
  } finally {
    p.finding = false;
  }
}

/** The Find box's answer (it is another window of the mod): what to find, and how. */
export function findFor(what) {
  const p = DOC[front];
  if (!p) return;
  p.find = what;
  p.hit = null;
  p.seek = true; // taken up at the menu bar's next turn (pdfsTurn): the box is going, and what it began would never come back
}

// The thumbnails are made, all at once (poppler makes a hundred in a third of a second), the first time they are to be shown.
async function makeThumbs(name) {
  const p = DOC[name];
  if (!p || p.thumbs) return;
  const last = Math.min(p.pages, THUMBS_MOST);
  p.thumbs = { ready: false, digits: String(last).length, prefix: `${DIR}/${name}-t`, last };
  let code = 3;
  try {
    code = (await exec("sh", ["-c", THUMBS, "sh", p.path, `${appHome()}/${p.thumbs.prefix}`, String(last), String(Math.round(PANE.thumb * perPx()))], { timeout: 180000 })).code;
  } catch {}
  if (DOC[name] !== p) return;
  p.thumbs.ready = code === 0;
  p.thumbs.failed = code !== 0;
  told();
}

// The page as the view has it, in points: turned a quarter, its sides change places.
function pageSize(p, page = p.page) {
  const s = p.sizes[page - 1] ?? p.sizes[0];
  return p.turn % 2 ? { w: s.h, h: s.w } : s;
}

// How large the page is shown: its scale, for the room there is.
function scaleOf(p, room) {
  const s = pageSize(p);
  const across = (room.w - 2 * PAD - 2) / s.w;
  if (p.mode === "width") return Math.max(0.05, across);
  if (p.mode === "fit") return Math.max(0.05, Math.min(across, (room.h - 2 * PAD - 2) / s.h));
  if (p.mode === "actual") return 1;
  return p.mode;
}

const shownSize = (p, scale) => {
  const s = pageSize(p);
  return { w: Math.max(1, Math.round(s.w * scale)), h: Math.max(1, Math.round(s.h * scale)) };
};

// The picture a page at a size is: its name among those made, and how wide in the display's pixels.
function keyFor(p, scale) {
  const size = shownSize(p, scale);
  const px = Math.min(MOST_PX, Math.max(16, Math.round(size.w * perPx())));
  return `${p.page}-${px}-${p.turn}`;
}

// Makes the picture `p.want` names, unless it is made; then it is the one shown. One at a time for a window.
async function make(name) {
  const p = DOC[name];
  if (!p || p.busy) return;
  p.busy = true;
  p.began = Date.now();
  try {
    while (DOC[name] === p && p.want && p.shown?.key !== p.want) {
      const key = p.want;
      if (!p.cache[key]) {
        const [page, px, turn] = key.split("-").map(Number);
        made += 1;
        const file = `${name}-${Date.now().toString(36)}${made}.png`;
        // The picture is made as wide as the page lies; a view turned a quarter is as wide as the page is tall.
        const lying = turn % 2 ? Math.round((px * (p.sizes[page - 1] ?? p.sizes[0]).w) / (p.sizes[page - 1] ?? p.sizes[0]).h) : px;
        let code = 3;
        try {
          code = (await exec("sh", ["-c", MAKE, "sh", p.path, String(page), String(lying), `${appHome()}/${DIR}/${file}`, String(turn * 90)], { timeout: 120000 })).code;
        } catch {}
        if (DOC[name] !== p) return;
        if (code !== 0) {
          // It cannot be made: say so once, and go back to what shows.
          p.want = p.shown?.key ?? null;
          if (p.shown) Object.assign(p, p.was ?? {});
          stop(`Couldn’t show “${p.title}” that way because ${code === 5 ? NO_POPPLER() : code === 6 ? "there is nothing here to turn a page with.\nInstall ImageMagick (the package is “imagemagick”) and try again." : "of an error."}`);
          break;
        }
        p.cache[key] = `${DIR}/${file}`;
        const keys = Object.keys(p.cache);
        if (keys.length > KEPT) {
          const old = keys.find((k) => k !== key && k !== p.shown?.key);
          if (old) {
            void exec("rm", ["-f", `${appHome()}/${p.cache[old]}`], { timeout: 10000 }).catch(() => {});
            delete p.cache[old];
          }
        }
        // Herdr draws nothing for a picture until it has read it: it is drawn out of sight for a moment
        // first (render: `warm`), what showed still showing, so that the page does not go white.
        p.warm = p.cache[key];
        told();
        await exec("sleep", ["0.15"], { timeout: 5000 }).catch(() => {});
        if (DOC[name] !== p) return;
      }
      p.shown = { key, src: p.cache[key] };
      p.warm = null;
      p.was = { page: p.page, mode: p.mode, turn: p.turn };
      told();
    }
  } finally {
    p.busy = false;
  }
}

function fresh(path, title) {
  const bar = new ScrollBar(`ar-bar-${made}`, { proportional: true, step: WHEEL });
  const across = new ScrollBar(`ar-across-${made}`, { across: true, proportional: true, step: WHEEL });
  made += 1;
  bar.onScroll = told;
  across.onScroll = told;
  const side = new ScrollBar(`ar-side-${made}`, { proportional: true, step: PANE.row });
  side.onScroll = told;
  return { path, title, pages: 0, sizes: [], page: 1, mode: "width", turn: 0, shown: null, cache: {}, want: null, busy: false, back: [], forward: [], bar, across, reading: true, outline: [], shut: {}, pane: null, side, thumbs: null, words: {}, find: null, hit: null };
}

/**
 * Opens a PDF in Acrobat Reader, in a window of its own; one open already comes to the front. Says in an
 * alert why not, if it cannot be shown.
 */
export async function openPdf(path, on, title) {
  if (checking()) return;
  const called = title ?? path.split("/").pop();
  if (on) return void stop(`There was an error opening “${called}”: it is on another computer.\nAcrobat Reader shows the documents on this one.`);
  const name = docName(ACROBAT, "", path);
  if (docWindow(name) && DOC[name]) return void run(`sosumi.open-${name}`);
  if (DOC[name]?.reading) return;
  DOC[name] = fresh(path, called);
  const got = await probe(path);
  if (typeof got === "number") {
    delete DOC[name];
    closeDocWindow(name);
    return void stop(`There was an error opening “${called}”: ${got === 4 ? "it could not be found." : got === 5 ? NO_POPPLER() : "it is not a PDF that can be read."}`);
  }
  const p = DOC[name];
  Object.assign(p, got, { reading: false });
  if (!docWindow(name)) effect("wopn");
  openDocWindow({ program: ACROBAT, on: "", path, title: called }, FIRST);
  told();
  run(`sosumi.open-${name}`);
}

/**
 * Acrobat Reader's turn, from the menu bar's timer. The windows left open when Herdr was shut have their
 * documents read again; and a page wanted at a size it is not shown at is made (a page turned, the window
 * sized, the zoom changed). From here and not from a window: the window manager makes a window anew each
 * time it comes to the front, and what one copy of it was waiting for is then never heard.
 */
export function pdfsTurn() {
  if (checking()) return;
  for (const w of docsOf(ACROBAT)) {
    const d = DOC[w.name];
    if (d && !d.reading && d.want && d.shown?.key !== d.want) {
      if (d.busy && Date.now() - d.began > 150000) d.busy = false; // one that never came back
      if (!d.busy) void make(w.name).catch((e) => console.log(`sosumi acrobat: ${e}`));
    }
    if (d && d.seek) {
      d.seek = false;
      void find(w.name).catch((e) => console.log(`sosumi acrobat: find failed: ${e}`));
    }
    if (d && !d.reading && d.pane === "thumbs" && !d.thumbs) void makeThumbs(w.name).catch((e) => console.log(`sosumi acrobat: ${e}`));
    if (DOC[w.name]) continue;
    DOC[w.name] = fresh(w.path, w.title);
    void (async () => {
      const got = await probe(w.path);
      if (typeof got !== "number") {
        Object.assign(DOC[w.name], got, { reading: false });
        return told();
      }
      // It is gone, or cannot be shown now: its window goes, without a word.
      delete DOC[w.name];
      closeDocWindow(w.name);
    })();
  }
}

/** Has Acrobat Reader a window open? */
export const pdfsOpen = () => docsOf(ACROBAT).length > 0;

function close(name) {
  if (!docWindow(name)) return;
  closeDocWindow(name);
  void exec("sh", ["-c", 'rm -f "$1"*', "sh", `${appHome()}/${DIR}/${name}-`], { timeout: 10000 }).catch(() => {});
  delete DOC[name];
  if (front === name) front = null;
  told();
}

// To a page: the one left is somewhere to go back to.
function go(p, page, remember = true) {
  const to = Math.max(1, Math.min(p.pages, page));
  if (to === p.page) return;
  if (remember) {
    p.back.push(p.page);
    p.forward = [];
  }
  p.page = to;
  p.follow = true; // the thumbnails go to where the page's own is
  p.bar.scrollTo(0);
  told();
}

// The scale now, as a number, whatever the mode: from what shows.
const scaleNow = (p) => p.scale ?? 1;

async function openBox() {
  const picked = await pickFiles({ prompt: "Open", multiple: true });
  for (const path of picked ?? []) await openPdf(path, "", path.split("/").pop());
}

/**
 * What the menus, the buttons and the keys ask of Acrobat Reader ("sosumi.ar-…"): heard by the menu bar,
 * which says which window is in front (`top`), since no window need be open for Open… or About.
 */
export function acrobatCommand(c, top) {
  if (c === "open") return void openBox().catch((e) => console.log(`sosumi acrobat: open failed: ${e}`));
  if (c === "about") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ABOUT.w, props: { role: "ar-about" } });
  if (c === "focus") return; // heard by the front window itself
  if (c === "quit") return docsOf(ACROBAT).forEach((w) => close(w.name));
  const name = DOC[top] ? top : DOC[front] ? front : null;
  const p = name ? DOC[name] : null;
  if (!p || p.reading) return;
  if (c === "close") return close(name);
  if (c === "first") return go(p, 1);
  if (c === "last") return go(p, p.pages);
  if (c === "prev") return go(p, p.page - 1);
  if (c === "next") return go(p, p.page + 1);
  if (c.startsWith("page-")) return go(p, Number(c.slice(5)) || 1);
  // The pane at the left: the tool bar's button shows it, on the tab it last had, or puts it away; Window's
  // two items show a tab, or put the pane away if that tab is showing.
  if (c === "pane" || c === "bookmarks" || c === "thumbs") {
    const want = c === "pane" ? (p.pane ? null : shared(PANE_KEY) === "thumbs" || !p.outline.length ? "thumbs" : "bookmarks") : p.pane === c ? null : c;
    p.pane = want;
    if (want) setShared(PANE_KEY, want);
    p.side.scrollTo(0);
    return told();
  }
  if (c.startsWith("mark-")) {
    // A bookmark's triangle: what is under it is shown or put away.
    const i = Number(c.slice(5));
    p.shut[i] = !p.shut[i];
    return told();
  }
  if (c === "find") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: FIND.w + DIALOG_FRAME.w, props: { role: "ar-find", ...(p.find ?? {}) } });
  if (c === "find-again") return p.find ? void (p.seek = true) : acrobatCommand("find", top);
  if (c === "goto") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: GOTO.w + DIALOG_FRAME.w, props: { role: "ar-goto", page: p.page, pages: p.pages } });
  if (c === "back" && p.back.length) {
    p.forward.push(p.page);
    return go(p, p.back.pop(), false);
  }
  if (c === "forward" && p.forward.length) {
    p.back.push(p.page);
    return go(p, p.forward.pop(), false);
  }
  if (["width", "fit", "actual"].includes(c)) p.mode = c;
  else if (c === "zoom-in") p.mode = STEPS.find((s) => s > scaleNow(p) + 0.001) ?? STEPS[STEPS.length - 1];
  else if (c === "zoom-out") p.mode = [...STEPS].reverse().find((s) => s < scaleNow(p) - 0.001) ?? STEPS[0];
  else if (c.startsWith("zoom-")) p.mode = Math.max(0.05, Math.min(16, Number(c.slice(5)) / 1000 || 1));
  else if (c === "cw") p.turn = (p.turn + 1) % 4;
  else if (c === "ccw") p.turn = (p.turn + 3) % 4;
  else return;
  told();
}

/** What its menus show of the front document: { page, pages, mode, back, forward }, or null with none. */
export function acrobatState(top) {
  const p = DOC[top] ?? DOC[front];
  return p && !p.reading ? { page: p.page, pages: p.pages, mode: p.mode, back: p.back.length > 0, forward: p.forward.length > 0, pane: p.pane, found: Boolean(p.find) } : null;
}

// For Print… (pagesetup.js): the front document's own file, which a printer takes as it is.
DOCS.acrobat = () => {
  const p = DOC[front];
  return p ? { name: p.title, file: p.path } : null;
};

// The keys, while a document's window has them: its menus' own, and (ours) the ones a reader's hand goes to.
const KEYS = {
  "cmd-o": "open", "cmd-w": "close", "cmd-p": "print",
  "cmd-0": "fit", "cmd-1": "actual", "cmd-2": "width", "cmd-3": "width",
  "cmd-=": "zoom-in", "cmd-+": "zoom-in", "cmd--": "zoom-out", "cmd-shift-=": "cw", "cmd-shift-+": "cw", "cmd-shift--": "ccw",
  "cmd-left": "back", "cmd-right": "forward", "cmd-n": "goto", "cmd-f": "find", "cmd-g": "find-again", f5: "bookmarks", f6: "thumbs",
  right: "next", left: "prev", pagedown: "next", pageup: "prev", home: "first", end: "last",
}; // fmt: skip

const inches = (pt) => String(Math.round((pt / 72) * 100) / 100);
const percent = (scale) => `${scale < 0.2 ? Math.round(scale * 1000) / 10 : Math.round(scale * 100)}%`; // whole figures, as it showed them (12.5% is its own)
const black = () => div().w(1).h(SCROLL_BAR).flex_none().bg(C.black);
const gap = (w, color = FACE) => div().w(w).h(SCROLL_BAR).flex_none().bg(color);

export default class Acrobat {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.name = p.win;
    this.top = p.wm?.top === true; // the window whole and in front, not a piece of it behind
    this.down = null; // the tool bar's button the pointer is down on
    if (!cx || checking()) return;
    this.handle = cx.focus_handle();
    if (this.top) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    // A page not shown before is drawn once it is loaded: so it is drawn again for a while after a change.
    cx.timer.every(150, (cx) => {
      if (Date.now() - (this.changed ?? 0) < 4000) cx.notify();
    });
    // A menu takes the keys while it is open, and gives them back ("sosumi.ar-focus": menu.js).
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c !== "ar-focus" || !this.top) continue;
        this.handle.focus();
        cx.notify();
      }
    });
  }

  // One of the tool bar's buttons, over the bar's picture: nothing where it is plain; its dimmed picture
  // where it cannot be used; its picture a px right and down in a sunken line where it is chosen or held.
  tool([name, x, act], state) {
    const off = state.off.includes(name);
    const on = !off && (state.on.includes(name) || this.down === name);
    let el = div().id(`${this.name}-tb-${name}`).absolute().left(x).top(2).w(CELL).h(CELL).overflow_hidden();
    if (off) el = el.child(div().absolute().left(0).top(0).child(icon(`acrobat-tb-${name}-off`, CELL)));
    else if (on)
      el = el
        .bg(FACE)
        .child(div().absolute().left(1).top(1).child(icon(`acrobat-tb-${name}`, CELL)))
        .child(div().absolute().left(0).top(0).w(CELL).h(1).bg(C.black))
        .child(div().absolute().left(0).top(0).w(1).h(CELL).bg(C.black))
        .child(div().absolute().left(0).bottom(0).w(CELL).h(1).bg(C.white))
        .child(div().absolute().right(0).top(0).w(1).h(CELL).bg(C.white));
    if (!act || off) return el;
    return el
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.handle?.focus();
        this.down = name;
        effect("btnp");
        cx.notify();
      })
      // Let go on the button it went down on, it is chosen. (Not on_click: the button is drawn anew, pressed,
      // between the press and the letting go, and a click was then never heard.)
      .on_mouse_up("left", (_e, cx) => {
        if (this.down !== name) return;
        this.down = null;
        effect("btnr");
        run(act === "print" ? "sosumi.print-acrobat" : `sosumi.ar-${act}`);
        cx.notify();
      });
  }

  // A button at the foot.
  foot(name, w, act, off = false) {
    const el = div().id(`${this.name}-foot-${name}`).w(w).h(SCROLL_BAR).flex_none().child(icon(`acrobat-foot-${name}${off ? "-off" : ""}`, w, SCROLL_BAR));
    return off || !act ? el : el.on_click((e, cx) => act(e, cx));
  }

  // The pane at the left: the strip of two tabs, then bookmarks or thumbnails beside their scroll bar, and
  // the bar between the pane and the page.
  pane(p, tall) {
    const name = this.name;
    const bodyH = tall - PANE.strip;
    const marks = p.pane === "bookmarks";
    const tab = (id, x, w, c) => div().id(`${name}-tab-${id}`).absolute().left(x).top(1).w(w).h(PANE.strip - 1).on_click(() => p.pane !== c && run(`sosumi.ar-${c}`));
    const strip = div()
      .relative()
      .w(PANE.w)
      .h(PANE.strip)
      .flex_none()
      .bg(FACE)
      .child(div().absolute().left(0).top(0).child(icon(marks ? "acrobat-tabs-bookmarks" : "acrobat-tabs-thumbnails", 200, PANE.strip)))
      .child(div().absolute().left(200).top(PANE.strip - 1).w(PANE.w - 200).h(1).bg(C.black))
      .child(tab("bookmarks", 3, 68, "bookmarks"))
      .child(tab("thumbs", 73, 70, "thumbs"));
    let body = div().id(`${name}-side`).relative().w(PANE.body).h(bodyH).flex_none().overflow_hidden();
    let whole = bodyH;
    if (marks) {
      // The bookmarks that show: all but those under one that is shut.
      const rows = [];
      let hide = null; // the depth under which rows are hidden
      p.outline.forEach((it, i) => {
        if (hide !== null && it.depth > hide) return;
        hide = it.kids && p.shut[i] ? it.depth : null;
        rows.push({ ...it, i });
      });
      whole = Math.max(bodyH, 2 + rows.length * PANE.row + 2);
      p.side.set(whole, bodyH, bodyH);
      body = body.bg(C.white);
      rows.forEach((r, k) => {
        const y = 2 + k * PANE.row - p.side.top;
        if (y + PANE.row < 0 || y > bodyH) return;
        const x = r.depth * PANE.indent;
        const words = (dx) => geneva(div()).absolute().left(42 + x + dx).top(y + 2).whitespace_nowrap().text_color(C.black).child(r.title);
        let row = div().id(`${name}-mark-${r.i}`).absolute().left(0).top(y).w(Math.max(PANE.body, 600)).h(PANE.row).on_click(() => run(`sosumi.ar-page-${r.page}`));
        body = body.child(row).child(div().absolute().left(24 + x).top(y).child(icon("acrobat-bm-page", 13, 16))).child(words(0));
        if (r.depth === 0) body = body.child(words(1)); // bold, as QuickDraw made it: struck twice, a px apart
        if (r.kids)
          body = body.child(
            div()
              .id(`${name}-tri-${r.i}`)
              .absolute()
              .left(x)
              .top(y)
              .w(20)
              .h(PANE.row)
              .on_click((_e, cx) => {
                cx.stop_propagation();
                run(`sosumi.ar-mark-${r.i}`);
              })
              .child(p.shut[r.i] ? div().absolute().left(8).top(3).child(icon("acrobat-bm-shut", 6, 11)) : div().absolute().left(4).top(6).child(icon("acrobat-bm-open", 11, 6))),
          );
      });
    } else {
      const t = p.thumbs;
      const sizeOf = (n) => {
        const s = pageSize(p, n);
        return { w: PANE.thumb, h: Math.max(20, Math.min(120, Math.round((PANE.thumb * s.h) / s.w))) };
      };
      // Each stands under the last: its picture, a gap, its number, a gap.
      const tops = [];
      let y = 6;
      for (let n = 1; n <= p.pages; n++) {
        tops.push(y);
        y += sizeOf(n).h + 33;
      }
      whole = Math.max(bodyH, y);
      p.side.set(whole, bodyH, bodyH);
      // After a page is gone to, its thumbnail is brought into view if it is not.
      if (p.follow) {
        p.follow = false;
        const at = tops[p.page - 1];
        if (at < p.side.top || at + sizeOf(p.page).h + 27 > p.side.top + bodyH) p.side.scrollTo(at - 6);
      }
      body = body.bg(GRAY);
      for (let n = 1; n <= p.pages; n++) {
        const at = tops[n - 1] - p.side.top;
        const sz = sizeOf(n);
        if (at + sz.h + 33 < 0 || at > bodyH) continue;
        const here = n === p.page;
        let pic = div().absolute().left(19).top(at).w(sz.w).h(sz.h).bg(C.white);
        if (t?.ready && n <= t.last) pic = pic.child(image(`${t.prefix}-${String(n).padStart(t.digits, "0")}.png`).absolute().left(0).top(0).w(sz.w).h(sz.h));
        body = body
          .child(div().absolute().left(21).top(at + 2).w(sz.w).h(sz.h).bg(C.black))
          .child(pic)
          .child(
            geneva9(div())
              .absolute()
              .left(19 + Math.round((sz.w - 23) / 2))
              .top(at + sz.h + 5)
              .w(23)
              .h(15)
              .border(1)
              .border_color(C.black)
              .bg(here ? highlight().color : C.white)
              .text_color(C.black)
              .flex()
              .justify_center()
              .pt(1)
              .child(String(n)),
          )
          .child(div().id(`${name}-thumb-${n}`).absolute().left(19).top(at).w(sz.w).h(sz.h + 22).on_click(() => run(`sosumi.ar-page-${n}`)));
      }
    }
    body = body.on_scroll_wheel((e, cx) => {
      if (p.side.wheeled(e, WHEEL, 1)) cx.notify();
    });
    const split = h_flex().w(PANE.split).h(bodyH).flex_none().child(div().w(1).h(bodyH).bg(C.white)).child(div().w(3).h(bodyH).bg(FACE)).child(div().w(1).h(bodyH).bg(GRAY)).child(div().w(1).h(bodyH).bg(C.black));
    return v_flex()
      .w(PANE.w)
      .h(tall)
      .flex_none()
      .child(strip)
      .child(h_flex().flex_none().child(body).child(div().w(1).h(bodyH).flex_none().bg(C.black)).child(p.side.render()).child(div().w(1).h(bodyH).flex_none().bg(C.black)).child(split));
  }

  render() {
    const stamp = shared(TICK); // drawn again when a document changes
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.changed = Date.now();
    }
    const name = this.name;
    const win = docWindow(name);
    const p = DOC[name];
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    if (this.top) front = name;
    const collapsed = shared(`sosumi.${name}.collapsed`) === true;
    const roll = () => setShared(`sosumi.${name}.collapsed`, !collapsed);
    const kept = shared(`sosumi.${name}.size`);
    const view = window.viewport_size();
    const z = zoom();
    // A new window is no larger than the screen has room for under the menu bar.
    const whole = {
      w: Math.max(LEAST.w, Math.round(kept?.w ?? Math.min(SIZE.w, view.width / z - 2 * FIRST.x))),
      h: Math.max(LEAST.h, Math.round(kept?.h ?? Math.min(SIZE.h, view.height / z - FIRST.y - 30))),
    };
    const ready = Boolean(p && !p.reading);
    // The pane at the left takes its width from the page's room, if the window is wide enough to leave the page any.
    const full = whole.w - AROUND.w;
    const side = ready && p.pane && full - PANE.w >= 120 ? PANE.w : 0;
    const room = { w: full - side, h: whole.h - AROUND.h };

    let page = div();
    let figure = "";
    let state = { on: ["hand"], off: [...IDLE, "first", "prev", "next", "last", "back", "forward"] };
    const bar = p?.bar ?? (this.spareBar ??= new ScrollBar(`${name}-bar`, { proportional: true }));
    const across = p?.across ?? (this.spareAcross ??= new ScrollBar(`${name}-across`, { across: true, proportional: true }));
    let whole_ = { w: room.w, h: room.h };
    if (ready) {
      const scale = scaleOf(p, room);
      p.scale = scale;
      const size = shownSize(p, scale);
      p.want = keyFor(p, scale);
      figure = percent(scale);
      whole_ = { w: Math.max(room.w, size.w + 2 + 2 * PAD), h: Math.max(room.h, size.h + 2 + 2 * PAD) };
      // In the middle of the room across, where the room is wider than the page (as it stood at Fit in Window).
      const left = Math.max(PAD, Math.floor((whole_.w - size.w - 2) / 2));
      page = div().absolute().left(left).top(PAD).w(size.w + 2).h(size.h + 2).bg(C.black).child(div().absolute().left(1).top(1).w(size.w).h(size.h).bg(C.white));
      // What shows is drawn at the size wanted, whatever size it was made for: so the page keeps its place
      // while the one made for this size is on its way.
      if (p.shown && Number(p.shown.key.split("-")[0]) === p.page && Number(p.shown.key.split("-")[2]) === p.turn)
        page = page.child(image(p.shown.src).absolute().left(1).top(1).w(size.w).h(size.h));
      // What Find found, marked in the highlight colour (only on a page that is not turned).
      if (p.hit && p.hit.page === p.page && p.turn === 0) {
        const b = p.hit.box;
        page = page.child(
          div()
            .absolute()
            .left(1 + Math.floor(b.x0 * scale) - 1)
            .top(1 + Math.floor(b.y0 * scale) - 1)
            .w(Math.ceil((b.x1 - b.x0) * scale) + 2)
            .h(Math.ceil((b.y1 - b.y0) * scale) + 2)
            .bg(`${highlight().color}99`)
            .border(1)
            .border_color("#00000066"),
        );
        // And brought into view, once.
        if (p.reveal) {
          p.reveal = false;
          const y = PAD + b.y0 * scale;
          if (y < bar.top || y + 24 > bar.top + room.h) bar.scrollTo(Math.max(0, y - Math.round(room.h / 3)));
        }
      }
      if (p.warm) page = page.child(image(p.warm).absolute().left(0).top(0).w(1).h(1).opacity(0));
      state = {
        on: ["hand", ...(side ? ["pane"] : []), ...(["actual", "fit", "width"].includes(p.mode) ? [p.mode] : [])],
        off: [...IDLE, ...(p.page <= 1 ? ["first", "prev"] : []), ...(p.page >= p.pages ? ["next", "last"] : []), ...(p.back.length ? [] : ["back"]), ...(p.forward.length ? [] : ["forward"])],
      };
    }
    bar.set(whole_.h, room.h, room.h);
    // Along the foot: what stands before the bar that scrolls sideways.
    const zoomW = 21 + 6 * Math.max(3, figure.length);
    const count = ready ? `${p.page} of ${p.pages}` : "";
    const countW = Math.max(45, 9 + 6 * count.length);
    // The page's size: 66 px was enough for "8.5 x 11 in"; a longer one has what it needs (ours).
    const sizeText = ready ? `${inches(pageSize(p).w)} x ${inches(pageSize(p).h)} in` : "";
    const sizeW = Math.max(66, 8 + 6 * sizeText.length);
    const before = 5 + 22 + 1 + zoomW + 1 + 14 + 1 + 2 + 1 + 14 + 1 + 14 + 1 + countW + 1 + 14 + 1 + 14 + 1 + 2 + 1 + sizeW + 1 + 22 + 1 + 2 + 1;
    const acrossLen = Math.max(48, full + 1 + SCROLL_BAR - before - 1 - SCROLL_BAR);
    across.set(whole_.w, Math.min(room.w, whole_.w), acrossLen);

    const tools = div()
      .relative()
      .w_full()
      .h(TOOLBAR)
      .flex_none()
      .overflow_hidden()
      .bg(FACE)
      .child(div().absolute().left(0).top(0).w_full().h(1).bg(C.white))
      .child(div().absolute().left(0).bottom(0).w_full().h(1).bg(GRAY))
      .child(div().absolute().left(0).top(0).child(icon("acrobat-toolbar", BAR_ART, TOOLBAR)))
      .children(TOOLS.map((t) => this.tool(t, state)))
      .on_mouse_up("left", (_e, cx) => {
        if (this.down === null) return;
        this.down = null;
        cx.notify();
      });

    const paper = div()
      .id(`${name}-paper`)
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(GRAY)
      .on_scroll_wheel((e, cx) => {
        if (!ready) return;
        // Past a page's foot the wheel goes on to the next page, and past its head to the one before (ours).
        const way = e.delta_lines ? -e.delta_lines.y : -(e.delta?.y ?? 0);
        const edge = (way > 0 && bar.top >= bar.max) || (way < 0 && bar.top <= 0);
        if (edge && Math.abs(way) > 0) {
          this.pushed = (this.pushed ?? 0) + (e.delta_lines ? way * WHEEL : way);
          if (Math.abs(this.pushed) > 3 * WHEEL) {
            const to = p.page + (this.pushed > 0 ? 1 : -1);
            this.pushed = 0;
            if (to >= 1 && to <= p.pages) {
              go(p, to);
              if (to < p.page + 1 && way < 0) bar.scrollTo(1e9);
            }
          }
          return;
        }
        this.pushed = 0;
        const down = bar.wheeled(e, WHEEL, 1);
        const over = across.wheeled(e, WHEEL, 1);
        if (down || over) cx.notify();
      })
      // The hand: a press on the page takes hold of it, and it goes with the pointer (the body hears the moves).
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        this.handle?.focus();
        if (ready && (bar.max || across.max)) this.pan = { x: e.position.x, y: e.position.y, top: bar.top, left: across.top };
      })
      .child(div().absolute().left(-across.top).top(-bar.top).w(whole_.w).h(whole_.h).child(page));

    const text = (w, content, color) =>
      geneva9(div()).w(w).h(SCROLL_BAR).flex_none().bg(color).text_color(C.black).overflow_hidden().whitespace_nowrap().flex().justify_center().pt(2).child(content);
    const zooms = () => [
      ...[16, 8, 4, 2, 1.5, 1.25, 1, 0.5, 0.25, 0.125].map((s) => ({ label: `${s * 100}%`, shortcut: null, checked: p.mode === s, act: { run: [`sosumi.ar-zoom-${s * 1000}`] } })),
      { sep: true },
      { label: "Fit in Window", shortcut: null, checked: p.mode === "fit", act: { run: ["sosumi.ar-fit"] } },
      { label: "Actual Size", shortcut: null, checked: p.mode === "actual", act: { run: ["sosumi.ar-actual"] } },
      { label: "Fit Width", shortcut: null, checked: p.mode === "width", act: { run: ["sosumi.ar-width"] } },
    ];
    const layouts = () => [
      { label: "Single Page", shortcut: null, checked: true, act: { run: ["sosumi.ar-focus"] } },
      { label: "Continuous", shortcut: null, disabled: true },
      { label: "Continuous - Facing", shortcut: null, disabled: true },
    ];
    // A pop-up at the foot comes up over its button, as the real ones did, its last item by the button.
    const pop = (items) => (e) => ready && openMenu(items(), e?.position ? { x: e.position.x - 8 * z, y: Math.max(0, e.position.y - (items().length * 16 + 4) * z) } : undefined, {});
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .bg(FACE)
      .child(gap(3))
      .child(gap(1, GRAY))
      .child(black())
      .child(this.foot("split", 22, () => run("sosumi.ar-pane")))
      .child(black())
      .child(text(zoomW, figure, C.white))
      .child(black())
      .child(this.foot("popup", 14, pop(zooms)))
      .child(black())
      .child(gap(2))
      .child(black())
      .child(this.foot("first", 14, () => run("sosumi.ar-first"), state.off.includes("first")))
      .child(black())
      .child(this.foot("prev", 14, () => run("sosumi.ar-prev"), state.off.includes("prev")))
      .child(black())
      .child(text(countW, count, C.white))
      .child(black())
      .child(this.foot("next", 14, () => run("sosumi.ar-next"), state.off.includes("next")))
      .child(black())
      .child(this.foot("last", 14, () => run("sosumi.ar-last"), state.off.includes("last")))
      .child(black())
      .child(gap(2))
      .child(black())
      .child(text(sizeW, sizeText, FACE))
      .child(black())
      .child(this.foot("layout", 22, pop(layouts)))
      .child(black())
      .child(gap(2))
      .child(black())
      .child(across.render())
      .child(black())
      .child(floatGrowHandle(growCorner(`${name}-grow`), name, LEAST, 7, true));

    const body = followBars(
      v_flex()
        .id(`${name}-body`)
        .child(tools)
        .child(div().h(1).flex_none().bg(C.black))
        .child(
          h_flex()
            .flex_none()
            .children(side ? [this.pane(p, room.h)] : [])
            .child(paper)
            .child(div().w(1).h(room.h).flex_none().bg(C.black))
            .child(bar.render()),
        )
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
      ...(side ? [p.side] : []),
    )
      .on_mouse_move((e) => {
        const pan = this.pan;
        if (!pan) return;
        // (A move that says no button is down: the letting go was not heard.)
        if (e.pressed_button !== "left") return void (this.pan = null);
        const wasTop = bar.top;
        const wasLeft = across.top;
        bar.scrollTo(pan.top - (e.position.y - pan.y) / z);
        across.scrollTo(pan.left - (e.position.x - pan.x) / z);
        if (bar.top !== wasTop || across.top !== wasLeft) told();
      })
      .on_mouse_up("left", () => {
        this.pan = null;
      });
    const top = {
      id: name,
      title: win?.title ?? p?.title ?? "",
      active,
      shaded: collapsed,
      onClose: () => run("sosumi.ar-close"),
      onZoom: () => {
        // The zoom box: as large as the screen has room for, and back (ours: the real one's was not measured).
        const was = shared(`sosumi.${name}.unzoomed`);
        if (was) {
          setShared(`sosumi.${name}.size`, was.size);
          setShared(`sosumi.${name}.at`, was.at);
          setShared(`sosumi.${name}.unzoomed`, null);
        } else {
          setShared(`sosumi.${name}.unzoomed`, { size: whole, at: docSpot(name, FIRST) });
          setShared(`sosumi.${name}.size`, { w: Math.round(view.width / z) - 4, h: Math.round(view.height / z) - 22 - 4 });
          setShared(`sosumi.${name}.at`, { x: 2 * z, y: 22 * z });
        }
        run(`sosumi.move-${name}`);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, name),
    };
    let el = framedGrow(top, body)
      .w(whole.w)
      .on_size_change((s) => noteFloat(name, s))
      // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.handle?.focus();
      })
      .on_key_down((e, cx) => {
        const k = keyOf(e);
        if (k === "down" || k === "up" || k === "space" || k === "shift-space") {
          const by = k === "down" ? WHEEL : k === "up" ? -WHEEL : (k === "space" ? 1 : -1) * Math.max(WHEEL, room.h - WHEEL);
          const was = bar.top;
          bar.scrollTo(bar.top + by);
          // Space at a page's foot turns the page.
          if (bar.top === was && k.endsWith("space")) run(`sosumi.ar-${by > 0 ? "next" : "prev"}`);
          else told();
          cx.stop_propagation();
          return;
        }
        const c = KEYS[k];
        if (!c) return;
        run(c === "print" ? "sosumi.print-acrobat" : `sosumi.ar-${c}`);
        cx.stop_propagation();
      });
    if (this.handle) el = el.track_focus(this.handle);
    return el;
  }
}

/** About Acrobat Reader: its splash, in the middle of the screen, put away by a click (or Return, or Escape). */
export class AcrobatAbout {
  init(_p, cx) {
    this.id = props()?.overlay;
    if (!cx || checking()) return;
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(250, () => this.handle.focus());
  }

  render() {
    let el = div()
      .id("ar-about")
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
      .child(image(`${ASSETS}/icons/acrobat-about.png`).absolute().left(0).top(0).w(ABOUT.w).h(ABOUT.h));
    if (this.handle) el = el.track_focus(this.handle);
    return el;
  }
}

/** Document > Go To Page…: "Page: [ ] of 3", Cancel and OK, after the real box (reference/acrobat/go-to-page.png). */
export class AcrobatGoTo {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.text = String(p.page ?? 1);
    if (!cx || checking()) return;
    this.input = InputState.new({ value: this.text });
    this.input.set_selected_range({ start: 0, end: this.text.length });
    this.input.on("change", () => (this.text = this.input.value()));
    this.input.on("submit", () => this.go());
    const again = () => {
      this.input.focus();
      if (this.input.value() === String(p.page ?? 1)) this.input.set_selected_range({ start: 0, end: this.text.length });
    };
    again();
    cx.timer.after(150, again);
    cx.timer.after(600, again);
  }

  go() {
    const n = Math.round(Number(this.text));
    closeOverlay(this.id);
    if (n >= 1) run(`sosumi.ar-page-${n}`);
    run("sosumi.ar-focus");
  }

  render() {
    const p = props() ?? {};
    const cancel = () => {
      closeOverlay(this.id);
      run("sosumi.ar-focus");
    };
    let field = div().absolute().left(48).top(16).w(86).h(22).border(1).border_color(C.black).bg(C.white).overflow_hidden();
    if (this.input)
      field = field.child(
        Input.new(this.input).absolute().left(3).top(2).w(76).h(16).bg("#00000000").font_family(largeFamily()).text_size(12).line_height("16px").text_color(C.black),
      );
    const body = div()
      .relative()
      .w(GOTO.w)
      .h(GOTO.h)
      .child(charcoal(div()).absolute().left(10).top(19).whitespace_nowrap().child("Page:"))
      .child(field)
      .child(charcoal(div()).absolute().left(141).top(19).whitespace_nowrap().child(`of ${p.pages ?? 1}`))
      .child(div().absolute().left(86).top(56).child(pushButton("ar-goto-cancel", "Cancel", { width: 62, onClick: cancel })))
      .child(div().absolute().left(158 - RING).top(56 - RING).child(defaultButton("ar-goto-ok", "OK", { width: 62, onClick: () => this.go() })));
    return dialog({ id: "ar-goto", title: "Go To Page" }, body)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (e.key !== "escape") return;
        cancel();
        cx.stop_propagation();
      });
  }
}

/** Edit > Find…: "Find What:", three check boxes, Cancel and Find, after the real box (reference/acrobat/find.png). */
export class AcrobatFind {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.text = String(p.q ?? "");
    this.whole = p.whole === true;
    this.mcase = p.mcase === true;
    this.back = p.back === true;
    if (!cx || checking()) return;
    this.input = InputState.new({ value: this.text });
    if (this.text) this.input.set_selected_range({ start: 0, end: this.text.length });
    this.input.on("change", () => {
      this.text = this.input.value();
      cx.notify();
    });
    this.input.on("submit", () => this.go());
    const again = () => this.input.focus();
    again();
    cx.timer.after(150, again);
    cx.timer.after(600, again);
  }

  go() {
    if (!this.text.trim()) return;
    closeOverlay(this.id);
    findFor({ q: this.text, whole: this.whole, mcase: this.mcase, back: this.back });
    run("sosumi.ar-focus");
  }

  render() {
    const cancel = () => {
      closeOverlay(this.id);
      run("sosumi.ar-focus");
    };
    const box = (id, label, y, key) =>
      div()
        .absolute()
        .left(15)
        .top(y)
        .child(
          checkbox(id, "", {
            on: this[key],
            onClick: (_e, cx) => {
              this[key] = !this[key];
              cx?.notify();
            },
          }),
        );
    const name = (label, y) => charcoal(div()).absolute().left(32).top(y - 2).whitespace_nowrap().child(label);
    let field = div().absolute().left(97).top(9).w(240).h(22).border(1).border_color(C.black).bg(C.white).overflow_hidden();
    if (this.input)
      field = field.child(
        Input.new(this.input).absolute().left(3).top(2).w(230).h(16).bg("#00000000").font_family(largeFamily()).text_size(12).line_height("16px").text_color(C.black),
      );
    const body = div()
      .relative()
      .w(FIND.w)
      .h(FIND.h)
      .child(charcoal(div()).absolute().left(15).top(12).whitespace_nowrap().child("Find What:"))
      .child(field)
      .child(box("ar-find-whole", "", 40, "whole"))
      .child(name("Match Whole Word Only", 40))
      .child(box("ar-find-case", "", 61, "mcase"))
      .child(name("Match Case", 61))
      .child(box("ar-find-back", "", 82, "back"))
      .child(name("Find Backwards", 82))
      .child(div().absolute().left(163).top(78).child(pushButton("ar-find-cancel", "Cancel", { width: 70, onClick: cancel })))
      .child(div().absolute().left(253 - RING).top(78 - RING).child(defaultButton("ar-find-go", "Find", { width: 82, disabled: !this.text.trim(), onClick: () => this.go() })));
    return dialog({ id: "ar-find", title: "Find" }, body)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (e.key !== "escape") return;
        cancel();
        cx.stop_propagation();
      });
  }
}
