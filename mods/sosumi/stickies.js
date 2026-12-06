// Stickies, the program: what its notes are, where they are kept, and how
// it is started and quit. A note's own window is sticky.js.
//
// It is a program in its own right, as it was in Mac OS 9, and works as a
// program did. Choosing Stickies in the Apple menu starts it: its notes come
// up, or a first empty one if there are none. (This file keeps what is so;
// the window manager, wm.js, shows the notes that should be showing, in
// front of Herdr's windows or behind them.) While one of its notes is the
// front window, the menu bar is Stickies' own (File, Edit, Note, Color) and
// the application menu says Stickies, and all its notes are in front of
// Herdr's windows; click anything of Herdr's and the menus are Herdr's
// again, and the notes are behind Herdr's windows, showing only where they
// reach past them. Quit, in
// its File menu, puts the notes away until it is started again.
//
// Everything is kept in Herdr's shared values, so it is all there next time:
//   sosumi.stickies.running   true while Stickies is running
//   sosumi.stickies.notes     the notes' ids, oldest first
//   sosumi.stickies.front     the id of the note that is the front window, or null
//   sosumi.stickies.asking    true while Stickies shows a box of its own (the alert, Note Info)
//   sosumi.sticky-<id>.note   { color, collapsed }
//   sosumi.sticky-<id>.size   { w, h }, in the units Herdr's zoom multiplies
//   sosumi.sticky-<id>.back   { w, h, fit }: the size its zoom box goes back to, and the one it gave
//   sosumi.sticky-<id>.text   what is written on it
//   sosumi.sticky-<id>.modified  when that was last changed (ms since 1970)
//   sosumi.sticky-<id>.at     where its top left is, in real pixels (as a palette's)
//   sosumi.sticky-<id>.open   its overlay's id while it is showing

import { shared, setShared, exec, appHome, readTextFile, writeTextFile, window as appWindow } from "herdr";
import { zoom, alert } from "./kit.js";
import { openSaveBox } from "./savebox.js";
import { SAVERS } from "./bbstate.js";
import { NOTE_FONT_WIDTHS } from "./metrics.js";
import { linesOf } from "./sticky.js";

// The colours of the Color menu, in its order: the paper, the darker shade
// of a note's edge and title bar. Measured from Mac OS 9 screenshots of a
// note of each colour (reference/stickies-2x.png, stickies-colours-2x.png).
// The notes' art is drawn in make_assets.py, in the same colours and with
// the colour of each one's marks (STICKY_COLOURS there).
export const STICKY_COLORS = [
  { key: "yellow", label: "Yellow", paper: "#ffff99", edge: "#ffcc00" },
  { key: "blue", label: "Blue", paper: "#99ffff", edge: "#00ccff" },
  { key: "green", label: "Green", paper: "#ccffcc", edge: "#66ff66" },
  { key: "pink", label: "Pink", paper: "#ffcccc", edge: "#ff9999" },
  { key: "purple", label: "Purple", paper: "#ccccff", edge: "#9999ff" },
  { key: "gray", label: "Gray", paper: "#eeeeee", edge: "#bbbbbb" },
  { key: "bw", label: "Black & White", paper: "#ffffff", edge: "#000000" },
];

/** A new note: yellow, in Geneva 9, and the size Stickies made one. */
const NEW = { color: "yellow", collapsed: false, font: "Geneva", size: 9 };

// What a note can be written in (Text Style: textstyle.js): the fonts and sizes there are pixel fonts for,
// in the order of Mac OS 9's menu, each size with its line's height in px. Mac OS 9 offered every font
// installed, in any size; these are the sizes its suitcases had bitmaps for (Monaco 10 and 14 aside,
// which it drew from the outline, and ours are today's bitmaps). The line is the bitmap font's own
// ascent + descent + leading, and is what Stickies in Mac OS 9.0 set them on, measured in Infinite Mac
// for every size here but 20 (NOTES.md, "The fonts an old Mac had").
export const NOTE_FONTS = {
  Capitals: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Charcoal: { 12: 16 },
  Chicago: { 12: 16 },
  Courier: { 9: 11, 10: 12, 12: 12, 14: 15, 18: 18, 24: 23 },
  Gadget: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Geneva: { 9: 12, 10: 13, 12: 16, 14: 19, 18: 23, 20: 24, 24: 29 },
  Helvetica: { 9: 11, 10: 12, 12: 14, 14: 15, 18: 18, 24: 25 },
  // Mac OS 9 had Hoefler Text as outlines only, and Skia, and the large system fonts (Capitals, Gadget, Sand,
  // Techno, Textile). These are their letters as Mac OS 9 itself drew them at each
  // size, read from the Mac OS 9 that runs out of sight (tools/capture_font.py; Andrew, 2026-11-25: "it
  // would be the hinted/pixel versions we'd include"), and its line is as tall as its size, as measured.
  "Hoefler Text": { 9: 9, 10: 10, 12: 12, 14: 14, 18: 18, 24: 24 },
  Monaco: { 9: 11, 10: 13, 12: 16, 14: 18 },
  "New York": { 9: 12, 10: 12, 12: 16, 14: 19, 18: 23, 20: 24, 24: 29 },
  Palatino: { 10: 12, 12: 14, 14: 16, 18: 20, 24: 25 },
  Sand: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Skia: { 9: 9, 10: 10, 12: 12, 14: 14, 18: 18, 24: 24 },
  Symbol: { 9: 13, 10: 11, 12: 17, 14: 15, 18: 24, 24: 31 },
  Techno: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Textile: { 9: 12, 10: 13, 12: 16, 14: 18, 18: 24, 24: 32 },
  Times: { 9: 11, 10: 12, 12: 12, 14: 15, 18: 19, 24: 24 },
};

/** A note's type: { font, size, line: its line's height, family: the pixel font's name, wide: (ch) => a character's width in px }. */
export function typeOf(note) {
  const font = NOTE_FONTS[note.font] ? note.font : NEW.font;
  const size = NOTE_FONTS[font][note.size] ? Number(note.size) : Number(Object.keys(NOTE_FONTS[font])[0]);
  const widths = NOTE_FONT_WIDTHS[`${font} ${size}`];
  const wide = typeof widths === "number" ? () => widths : (ch) => widths?.[ch] ?? Math.round(size * 0.66);
  return { font, size, line: NOTE_FONTS[font][size], family: `${font} Pixel ${size}`, wide };
}
const NEW_SIZE = { w: 188, h: 96 };
export const LEAST = { w: 60, h: 36 };

const K = "sosumi.stickies";
const key = (id, what) => `sosumi.sticky-${id}.${what}`;

/** What a note's window is called where windows are told apart by name (drag.js). */
export const stickyName = (id) => `sticky-${id}`;

export const running = () => shared(`${K}.running`) === true;
export const noteIds = () => (Array.isArray(shared(`${K}.notes`)) ? shared(`${K}.notes`) : []);
/** The note that is the front window, or null when the front window is Herdr's. */
export const front = () => (running() ? (shared(`${K}.front`) ?? null) : null);
// Set whether or not it seems to be so already: where this is called (a press, a command), a shared value
// read back can be an old one, and "it has not changed" then leaves undone a change that was wanted.
export const setFront = (id) => setShared(`${K}.front`, id);

export function noteOf(id) {
  const size = shared(key(id, "size")) ?? {};
  return { ...NEW, ...(shared(key(id, "note")) ?? {}), w: Math.max(LEAST.w, size.w ?? NEW_SIZE.w), h: Math.max(LEAST.h, size.h ?? NEW_SIZE.h) };
}

export function setNote(id, change) {
  const { color, collapsed, font, size } = { ...noteOf(id), ...change };
  setShared(key(id, "note"), { color, collapsed, font, size });
}

/** Gives a note a size, as its grow mark does. */
export const setSize = (id, size) => setShared(key(id, "size"), { w: Math.max(LEAST.w, Math.round(size.w)), h: Math.max(LEAST.h, Math.round(size.h)) });
/** What the zoom box remembers: the size the note had before it was zoomed, and the size zooming gave it. */
export const backOf = (id) => shared(key(id, "back")) ?? null;
export const setBack = (id, back) => setShared(key(id, "back"), back);

export const colorOf = (note) => STICKY_COLORS.find((c) => c.key === note.color) ?? STICKY_COLORS[0];
export const textOf = (id) => String(shared(key(id, "text")) ?? "");
export const saveText = (id, text) => {
  setShared(key(id, "text"), text);
  setShared(key(id, "modified"), Date.now());
};

/** When a note was made: its id is the time, written in base 36. Null for an id that is not one. */
export function createdOf(id) {
  const t = parseInt(String(id), 36);
  return t > 1e12 && t < 1e14 ? t : null;
}
/** When a note's writing was last changed: when it was made, if it never has been. */
export const modifiedOf = (id) => shared(key(id, "modified")) ?? createdOf(id);

/** Where a note's top left is, in real pixels: where it was left, or a place of its own if it has not been moved. */
export function spotOf(id) {
  const z = zoom();
  const n = Math.max(0, noteIds().indexOf(id));
  return shared(key(id, "at")) ?? { x: (96 + (n % 8) * 20) * z, y: (72 + (n % 8) * 20) * z };
}

/** A new, empty note, in front. */
export function newSticky() {
  const id = Date.now().toString(36);
  setShared(`${K}.notes`, [...noteIds(), id]);
  setShared(key(id, "note"), { ...NEW });
  setShared(`${K}.running`, true);
  setFront(id);
  return id;
}

// The notes a new person finds, the first time the layout comes up (Andrew, 2026-11-25: Stickies as the
// first run, to say what can be done here, what the desktop's icons are and how the Trash works). Mac OS's
// own Stickies came with notes of its own the first time it was started, saying what it was; these say
// what Sosumi is, each standing by the thing it is about, in a colour and a type of its own so that they
// show what a note can be as well. The words are ours. Each: its colour, font and size, how wide it is,
// what it says, and where its top left goes on a screen `v` ({ w, h }, in the units Herdr's zoom
// multiplies) with the window and the palettes where Arrange Windows and Palettes stands them: 212 px
// of desktop down the right, the Control Strip along the foot. Oldest first; the last is the front note.
// On a screen of 800 by 600 none covers another's writing (tried); smaller than that, they pile up.
const DESK = 212;
const WELCOME = [
  {
    color: "gray", font: "Charcoal", size: 12, w: 178,
    at: () => ({ x: 14, y: 34 }),
    text: "The programs are in the Apple menu: Audion, BBEdit, SimpleText, the Puzzle and more. For themes, open Control Panels > Appearance.",
  },
  {
    color: "blue", font: "Helvetica", size: 12, w: 176,
    at: (v) => ({ x: v.w - DESK - 136, y: 60 }),
    text: "The icons on the desktop are your folders: one for each space, plus Macintosh HD. Double-click one to open it in the Finder. Drag a file from there onto a terminal to paste its path.",
  },
  {
    color: "green", font: "Geneva", size: 9, w: 150,
    at: (v) => ({ x: v.w - DESK - 96, y: Math.round(v.h * 0.42) }),
    text: "When you click the terminal, the Spaces and Agents palettes appear over here. You can drag them anywhere. To put everything back, choose Arrange Windows and Palettes from the Window menu.",
  },
  {
    color: "purple", font: "Monaco", size: 9, w: 190,
    at: (v) => ({ x: v.w - 282, y: v.h - 172 }),
    text: "If you close a tab while something is running in it, it goes to the Trash and keeps running. To get it back, open the Trash, select it and choose File > Put Away.",
  },
  {
    color: "bw", font: "Palatino", size: 12, w: 180,
    at: (v) => ({ x: 16, y: v.h - 162 }),
    text: "This is the Control Strip. It has quick settings for terminal colors, zoom, sound and more. If everything looks too small, the second button zooms in. Click the tab at its end to collapse it.",
  },
  {
    color: "pink", font: "Geneva", size: 10, w: 196,
    at: (v) => ({ x: Math.max(290, Math.round((v.w - DESK) / 2) - 60), y: 236 }),
    text: "These notes are Stickies. They go behind the terminal when you click it. To bring them back, choose Stickies from the menu at the top right. Click a note’s close box to delete it. Quit Stickies to hide them all without deleting them.",
  },
  {
    color: "yellow", font: "New York", size: 14, w: 250, // (New York again, where it was Hoefler Text 18: Andrew, 5 Dec 2026)
    at: (v) => ({ x: Math.max(200, Math.round((v.w - DESK) / 2) - 150), y: 84 }), // clear of the note under the Apple
    text: "Welcome to Sosumi.\n\nThis is Herdr, dressed up as Mac OS 9. Your terminals are in the window behind these notes. Everything else is here to play with.",
  },
];

/**
 * Puts the welcome notes up, the first time the layout comes up on a screen `view` ({ w, h }, in the
 * units Herdr's zoom multiplies): once only ("sosumi.stickies.welcomed"), and not for someone who has
 * notes of their own already. `again` (Help > Sosumi’s Welcome Notes) puts them up whenever asked, beside
 * whatever notes there are, leaving out any whose words are on a note already. True if any were put up.
 */
export function welcome(view, again = false) {
  if (!again) {
    if (shared(`${K}.welcomed`) === true) return false;
    setShared(`${K}.welcomed`, true);
    if (noteIds().length) return false;
  }
  const z = zoom();
  const have = new Set(noteIds().map(textOf));
  const ids = [...noteIds()];
  let id = Date.now();
  let last = null;
  for (const n of WELCOME) {
    if (have.has(n.text)) continue;
    last = (id++).toString(36);
    const type = typeOf(n);
    const lines = n.text.split("\n").reduce((sum, p) => sum + linesOf(p, n.w - 2 - 8, type.wide), 0);
    const at = n.at(view);
    ids.push(last);
    setShared(key(last, "note"), { color: n.color, collapsed: false, font: type.font, size: type.size });
    // As tall as its writing: an edge, the title bar and two px over the first line, two under the last.
    setShared(key(last, "size"), { w: n.w, h: 15 + lines * type.line });
    setShared(key(last, "text"), n.text);
    setShared(key(last, "at"), { x: Math.round(Math.max(0, at.x) * z), y: Math.round(Math.max(24, at.y) * z) });
  }
  if (!last) return false;
  setShared(`${K}.notes`, ids);
  setShared(`${K}.running`, true);
  setFront(last);
  return true;
}

/** Starts Stickies: its notes come up, or a first one if it has none. Running already, it comes to the front. */
export function launch() {
  const ids = noteIds();
  if (!ids.length) return void newSticky();
  if (!running()) setShared(`${K}.running`, true);
  setFront(shared(`${K}.last`) && ids.includes(shared(`${K}.last`)) ? shared(`${K}.last`) : ids[ids.length - 1]);
}

/** When the layout comes up: no note is in front, whatever was left so. (The notes themselves are shown by the window manager, wm.js, if Stickies was left running.) */
export function resume() {
  setShared(`${K}.front`, null);
  setShared(`${K}.asking`, null);
  for (const id of noteIds()) setShared(key(id, "open"), null);
}

/** Quits Stickies: the notes are put away, and kept. */
export function quit() {
  setShared(`${K}.front`, null);
  setShared(`${K}.asking`, null);
  setShared(`${K}.running`, false);
}

/** Throws a note away. */
export function removeSticky(id) {
  setShared(`${K}.notes`, noteIds().filter((n) => n !== id));
  for (const what of ["note", "size", "back", "text", "modified", "at", "open", "gen"]) setShared(key(id, what), null);
  // If it was the front note, "front" is left naming it: the window manager sees a front note that is no
  // longer a note, and makes the next one behind it the front note, or Herdr's windows if there is none
  // (wm.js). Stickies stays the program in front, as it did in Mac OS 9 when a note was closed.
}

/** True while Stickies shows a box of its own: a press in it is not a press away from Stickies. */
export const asking = () => shared(`${K}.asking`) === true;
export const setAsking = (on) => setShared(`${K}.asking`, on ? true : null);

/**
 * Saves what is written on a note as a text file, then throws the note away:
 * what Save does in the alert that closing a note brings up. On the Mac it
 * asks where with the system's own Save box; cancel that, and the note
 * stays. Elsewhere there is no such box to ask for, and the mod's own Save
 * box asks (savebox.js: Mac OS 9's, as BBEdit and SimpleText have it): the
 * note is written, and goes, when that box is answered (SAVERS.stickies).
 * The file is named for the note's first line until told otherwise.
 */
export async function saveAsText(id) {
  const text = textOf(id);
  const first = (text.split("\n").find((l) => l.trim()) ?? "").trim();
  const name = `${first.replace(/[\/:"\\]/g, "-").slice(0, 31).trim() || "Untitled Note"}.txt`;
  let path = "";
  if (appWindow()?.platform === "macos") {
    // "tell me to activate" brings the box in front of Herdr; without it, it can open behind.
    const script = `POSIX path of (choose file name with prompt "Save this note\u2019s text as:" default name "${name}")`;
    const r = await exec("osascript", ["-e", "tell me to activate", "-e", script], { timeout: 600000 });
    path = r.code === 0 ? r.stdout.trim() : "";
  } else {
    saving = id;
    openSaveBox("stickies", name, null);
    return false;
  }
  if (!path) return false;
  // Writing over a file needs what is in it now (the Save box has asked already whether to replace it).
  await writeTextFile(path, text, await readTextFile(path));
  removeSticky(id);
  return true;
}

// The note the Save box is asking about (off the Mac), and what the box calls to have it written: the
// text goes to the file, and the note is thrown away. A name that is taken was asked about by the box;
// Herdr writes over it only if it is text, and still what is read here a moment before.
let saving = null;
SAVERS.stickies = {
  async save(path, replace) {
    const id = saving;
    if (!id) return false;
    try {
      await writeTextFile(path, textOf(id), replace ? await readTextFile(path) : null);
    } catch (e) {
      console.log(`sosumi stickies: ${path} not saved: ${e}`);
      alert({ sign: "stop", message: `The note could not be saved as “${path.split("/").pop()}”. Nothing was written.`, ok: "OK", cancel: false });
      return false;
    }
    saving = null;
    removeSticky(id);
    return true;
  },
  cancel: () => (saving = null),
};

/** Remembers which note was in front last, so that Stickies comes back to it. */
export const noteLast = (id) => setShared(`${K}.last`, id);
