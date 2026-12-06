// BBEdit: what a double-click on a file of code opens it in (files.js), and what `bin/bbedit FILE` opens
// from a terminal. A program of its own with one window, after BBEdit 5.1.1 for Mac OS 9: while its window
// is in front the menu bar is BBEdit's (File, Edit, Text, Search, Tools: menubar.js) and the application
// menu says BBEdit. It is SimpleText's way with a file (simpletext.js) and BBEdit's way with text.
//
// Of BBEdit, what is here: the window with its status bar; a file's text in Monaco 9, coloured by its
// language, wrapped at the window's edge or not, with line numbers if asked; the kind of line ends a file has, shown and changed; and
// the commands that wrangle text (bbtext.js), from the Text, Tools and Search menus, with their dialogs
// (bbdialog.js). Left out for good: the Markup menu and the HTML Tools palette, FTP, the Glossary,
// scripts, Find Differences, searching many files, and Preferences.
//
// Measured, from BBEdit 5.1.1 in Mac OS 9.0 (reference/bbedit/bbedit-html.png, one px for one):
// - Under the title bar, the status bar: 35 px, a white line along its top and down its left, 33 of
//   #dddddd, a line of #aaaaaa, then a black line. It runs the whole width, over the scroll bar too.
// - In it, 3 px down: the diamond that says there are changes unsaved (9 px in, 8 down); the pencil (27 in,
//   4 down: the file can be written); six buttons 16 px square, 53 px in and 25 apart; the info button
//   202 in; then what is known of the file, in two lines. At the right end, past a line of #777777 38 px
//   from the edge, the key. A click on the key puts the status bar away, and the text has its room: the
//   key is then in a box of its own at the head of the scroll bar, above the split bar, where a click
//   brings the status bar back (Andrew's two captures, 24 Nov; the box is measured from his, 14 px).
//   The buttons' own pictures are transcribed from the capture, plain and pressed.
// - The text, white, Monaco 9 on lines of 11 px. Past a black line at its right the scroll bar, which
//   starts 6 px lower than the text: the black box above it is the split bar. Along the foot, past a
//   black line, the scroll bar that goes across, and the grow box.
//
// What each button brought up is in reference/bbedit/bbedit-bar-*.png. Here, in their order:
// - functions: the headings of a Markdown file, the functions of a script, the headings and ids of an
//   HTML file; choosing one goes to it. (BBEdit 5 listed functions for the languages it knew, and a
//   file's markers in the next button.)
// - options: of what the window can show, Soft Wrap Text, Show Line Numbers and Syntax Coloring; the
//   rest are dimmed.
// - marks: dimmed here (markers were kept in the file's resource fork, which there is none of now).
// - file: Save, Save As…, and the line ends the file is kept with: Macintosh, Unix or DOS.
// - insert: Page Break; the rest dimmed.
// - the info button: how many characters, words and lines, in the selection and in all.
//
// The two lines of words in the status bar are as BBEdit wrote them (bbedit-colors-js.png: "Last Saved:
// 11/24/26 at 9:11:12 PM", and under it where the file is, with colons, as a Mac's paths were written),
// in Geneva 9 where BBEdit's were a bold face of its own. Ours, not captured: the Get Info box.
//
// The text is in Herdr's own code editor, which is what colours it and numbers its lines; its typing,
// selecting, clipboard keys and undo are the Mac's of today. The scroll bars are ours, as in SimpleText:
// the editor is made as tall as all its lines and as wide as its longest, so that it never scrolls by
// itself, and is shown through the text's room, moved by as much as the bars say. The editor does not say
// how big its text is or where its caret is, so both are counted here (11 px a line, 6 px a character in
// Monaco 9), wrapped lines too (rowsOf), and the bars are moved to keep the caret in view.
//
// Started from the Apple menu with no file, or by New in the File menu, it has an untitled window, as
// BBEdit did: text can be typed or pasted into it and wrangled, and copied out again. Save As… (the File
// menu, and the status bar's file button) gives it a file: the Save box (savebox.js) asks where and under
// what name, and the document is then that file's. Save on a document with no file is Save As. An untitled
// document with something typed in it has changes unsaved, as any other: closing it asks first, and Save
// there brings up the Save box, the window closing once the file is written. Closed without saving, it
// is empty the next time. Save As on a document that has a file writes it under the new name and leaves
// the old file as it was last saved.
//
// One document at a time, as SimpleText: opening another shows it in the same window, asking first if
// there are changes. Nothing is written until Save, and only if the file is still as it was read. A file on
// another machine, or over 256 K, is shown to be read and not changed.
//
// What the window shows is kept here, in the module, not in the window, for the reason files.js gives;
// "sosumi.bbedit.tick" tells every copy of the window that it has changed.

import { div } from "gpui-kit";
import { h_flex, v_flex, EditorState, Editor } from "gpui-base";
import { props, run, exec, readTextFile, writeTextFile, checking, nextCommand, openOverlay, settings, window as appWindow } from "herdr";
import { alertSound, C, framedGrow, growCorner, alert, zoom, shared, setShared, icon, popMenu, menuUp, geneva9, keyOf } from "./kit.js";
import { ScrollBar, SCROLL_BAR, followBars } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { ALERT_WIDTH } from "./alert.js";
import * as T from "./bbtext.js";
import { answers, SEARCH, NOW, SAVERS } from "./bbstate.js";
import { openBBDialog } from "./bbdialog.js";
import { openSaveBox } from "./savebox.js";
import { DOCS } from "./pagesetup.js";

const NAME = "bbedit";
const key = (what) => `sosumi.${NAME}.${what}`;

const FRAME = 13;
const STATUS = 35;
const SPLIT = 6; // the split bar's black box, above the scroll bar
const KEY = 14; // the key's box above the split bar, while the status bar is put away
const KEY_ROOM = 38; // the key's end of the status bar, past a line of #777777
const LINE = 11; // Monaco 9's line
const CHAR = 6; // and its character
const FONT = "Monaco Pixel 9";
const TAB = 4;
// The text's room as the first window had it at 640 by 480 (517 by 352), made wider and taller: ours.
const TEXT = { w: 560, h: 418 };
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + STATUS + 1 + 1 + SCROLL_BAR + 7 };
const SIZE = { w: TEXT.w + AROUND.w, h: TEXT.h + AROUND.h };
const LEAST = { w: AROUND.w + 300, h: AROUND.h + 60 };
function sizeNow() {
  const kept = shared(key("size"));
  return { w: Math.max(LEAST.w, Math.round(kept?.w ?? SIZE.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? SIZE.h)) };
}
const room = { w: TEXT.w, h: TEXT.h };
const LIMIT = 256 * 1024;
const PAD = { right: 24, foot: 8 }; // past the longest line, and under the last

// A file's language, by the end of its name: what Herdr's editor is asked to colour it as.
const LANGUAGES = {
  html: "html", htm: "html", xml: "xml", svg: "xml", css: "css", js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript",
  ts: "typescript", tsx: "typescript", json: "json", md: "markdown", markdown: "markdown", py: "python", rb: "ruby", rs: "rust", go: "go",
  sh: "bash", zsh: "bash", bash: "bash", c: "c", h: "c", cpp: "cpp", cc: "cpp", hpp: "cpp", swift: "swift", lua: "lua", toml: "toml",
  yaml: "yaml", yml: "yaml", sql: "sql", php: "php", java: "java", pl: "perl",
};
const suffixOf = (name) => (/\.([A-Za-z0-9]+)$/.exec(name ?? "")?.[1] ?? "").toLowerCase();
/** Is this a file BBEdit opens, where SimpleText would otherwise? One whose name ends as code's does. */
export const opensInBBEdit = (name) => LANGUAGES[suffixOf(name)] !== undefined;

// The colours a language is drawn in: BBEdit 5.1.1's own for a script (reference/bbedit/bbedit-colors-js.png):
// comments #555555, the language's words #0000aa (true and false among them), strings #ff3399, and the
// rest black, numbers and the names of functions too. Markdown, which it never coloured, has its headings
// and list marks as words, its code as strings and its quotations as comments. (BBEdit coloured HTML by
// the tag: #555555, anchors #aa0000, images #007777, bbedit-colors-html.png. Herdr's editor gives tags no
// colour of their own, so here an HTML file has only its comments, its strings and its scripts coloured.)
const SYNTAX = {
  keyword: "#0000aa", boolean: "#0000aa", comment: "#555555", string: "#ff3399", "string.escape": "#ff3399",
  function: "#000000", type: "#000000", number: "#000000", constant: "#000000", variable: "#000000", operator: "#000000", punctuation: "#000000",
  heading: "#0000aa", list: "#0000aa", link: "#0000aa", code: "#ff3399", quote: "#555555", strong: "#000000", emphasis: "#000000",
};
const PLAIN = Object.fromEntries(Object.keys(SYNTAX).map((k) => [k, "#000000"]));

// The document (as SimpleText's). breaks: the line ends the file is kept with, "mac" (CR), "unix" (LF)
// or "dos" (CRLF). saved: when the file was last written, ms, if known.
const D = { path: null, on: "", name: "untitled", raw: null, text: "", clean: null, breaks: "unix", was: "unix", editable: true, can: true, locked: false, dirty: false, pending: null, held: null, tick: 0, gen: 0, stamp: 0, language: "", saved: null, wide: 0, lines: 1 };
// Soft Wrap Text: lines are wrapped at the window's edge, and are coloured and numbered as any others.
// Unless it has been chosen either way, Markdown and plain text are wrapped and code is not.
const PROSE = ["markdown", ""];
const wrapped = () => shared(key("wrap")) ?? PROSE.includes(D.language);
// Herdr's editor cannot say how tall its text is once it is wrapped, so the rows are counted here, as the
// editor breaks them (measured 6 Dec 2026, in Herdr 0.1.20, against some 800 rows of this repo's own
// Markdown and every pair of the kinds below: all but one pair, an em dash before a hyphen, agreed). A row
// holds as many characters as fit between where the text starts (gutter) and 10 px short of the edge. A row may end
// after a space, or between two characters where Unicode's line breaking (UAX #14) lets it: after a
// hyphen, a slash, ! or ?, a dash or a closing brace before a letter, between ] and (, and so on, but never
// just before closing punctuation or just after an opening bracket. A word too long for a row is cut where
// the row is full. Rows after a line's first are indented as far as the line itself is.
const KIND = {};
for (const [kind, of] of Object.entries({ OP: "([{", CL: "}", CP: ")]", QU: "\"'‘’“”«»", EX: "!?", IS: ",.:;", SY: "/", HY: "-", BA: "|\t–", B2: "—", IN: "…", PR: "$+\\£€", PO: "%°", GL: "\u00a0" })) for (const ch of of) KIND[ch] = kind;
const kindOf = (ch) => KIND[ch] ?? (ch >= "0" && ch <= "9" ? "NU" : "AL");
// The kinds that are kept on the row of the kind before them, with no space between.
const KEPT = { AL: "AL NU PR PO OP", NU: "AL NU PO PR OP", PR: "AL OP NU", PO: "AL OP NU", CL: "PO PR", CP: "PO PR AL NU", HY: "NU", IS: "NU AL", SY: "NU" };
function kept(a, b, spaced) {
  if ("CL CP EX IS SY".includes(b) || a === "OP") return true;
  if (spaced) return false;
  if (a === "GL" || b === "GL" || a === "QU" || b === "QU" || "BA HY IN".includes(b) || (a === "B2" && b === "B2")) return true;
  return (KEPT[a] ?? "").includes(b);
}
/** How many rows a line takes, wrapped to rows of `cap` characters. */
export function rowsOf(line, cap) {
  if (line.length <= cap) return 1;
  const indent = Math.min(/^ */.exec(line)[0].length, Math.max(0, cap - 8));
  let rows = 1;
  let start = 0; // where the row now being filled starts, and how far in it is set
  let dent = 0;
  let can = -1; // the last place in it where a row may start
  let last = "";
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch !== " ") {
      const kind = kindOf(ch);
      if (last && i > start && !kept(last, kind, line[i - 1] === " ")) can = i;
      last = kind;
    }
    if (dent + i - start + 1 > cap && i > start) {
      start = can > start ? can : i;
      can = -1;
      dent = indent;
      rows++;
    }
  }
  return rows;
}
const wrapRows = (text, cap) => text.split("\n").reduce((n, l) => n + rowsOf(l, cap), 0);
const bar = new ScrollBar("bbedit-bar", { proportional: true, step: LINE });
const across = new ScrollBar("bbedit-across", { across: true, proportional: true, step: CHAR * 4 });
bar.onScroll = () => told();
across.onScroll = () => told();

function told() {
  D.tick += 1;
  setShared(key("tick"), D.tick);
}

export const bbDirty = () => (D.editable || D.locked) && D.dirty; // (locked with the pencil, its changes are still unsaved)
export const bbEditable = () => D.editable;
/** What the menus want to know: { editable, dirty, titled: it has a file, numbers, colors, language, breaks }. */
export const bbState = () => ({ editable: D.editable, dirty: bbDirty(), titled: D.path !== null, wrap: wrapped(), numbers: shared(key("numbers")) === true, colors: shared(key("colors")) !== false, language: D.language, breaks: D.breaks });

/** Opens a file in BBEdit: read a moment later by whichever window of ours is showing (bbPending). */
export function openInBBEdit(path, on, name, fresh = false) {
  D.pending = { path, on: on ?? "", name, fresh };
}

function ask(message, save, dont) {
  setShared("sosumi.stickies.asking", true);
  openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ALERT_WIDTH, props: { role: "alert", message, ok: "Save", command: save, alt: "Don’t Save", altWidth: 85, altCommand: dont, cancelCommand: "sosumi.bb-focus" } });
}

// How wide the longest line is, in characters, a tab going to the next stop; and how many lines there are.
function measure(text) {
  let wide = 0;
  let n = 1;
  let col = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 10) {
      if (col > wide) wide = col;
      col = 0;
      n++;
    } else col = c === 9 ? col + TAB - (col % TAB) : col + 1;
  }
  D.wide = Math.max(wide, col);
  D.lines = n;
  NOW.size = text.length; // for About BBEdit's bar (bbabout.js)
}

/** Reads the file that was asked for, if one was: call from a timer. */
export function bbPending(cx) {
  const p = D.pending;
  if (!p || checking()) return;
  D.pending = null;
  if (bbDirty() && !p.force) {
    D.held = p;
    ask(`Save changes to the document “${D.name}” before opening “${p.name}”?`, "sosumi.bb-save-open", "sosumi.bb-dont-open");
    return;
  }
  cx.spawn(async () => {
    let text = p.fresh ? "" : null;
    try {
      if (!p.fresh) text = await readTextFile(p.path, { on: p.on || null });
    } catch {}
    if (text === null) {
      alert({ sign: "stop", message: `The document “${p.name}” could not be opened, because it is not text, or is larger than BBEdit can read here.`, ok: "OK", cancel: false });
      return;
    }
    let saved = null;
    if (!p.fresh && !p.on) {
      try {
        // When it was last changed, in seconds: BSD's stat (a Mac's) and GNU's ask for it in different words.
        const r = await exec("sh", ["-c", 'case "$(uname)" in Darwin|*BSD) stat -f %m -- "$1" ;; *) stat -c %Y -- "$1" ;; esac', "sh", p.path], { timeout: 5000 });
        if (r.code === 0) saved = Number(r.stdout.trim()) * 1000 || null;
      } catch {}
    }
    D.path = p.path;
    D.on = p.on;
    D.name = p.name;
    D.raw = p.fresh ? null : text;
    D.breaks = text.includes("\r\n") ? "dos" : text.includes("\r") ? "mac" : "unix";
    D.was = D.breaks;
    D.text = text.replace(/\r\n?/g, "\n");
    D.clean = null;
    D.dirty = false;
    D.can = !p.on && text.length <= LIMIT;
    D.locked = false;
    D.editable = D.can;
    D.language = LANGUAGES[suffixOf(p.name)] ?? "";
    D.saved = saved;
    measure(D.text);
    D.gen += 1;
    D.stamp += 1;
    bar.scrollTo(0);
    across.scrollTo(0);
    told();
    run("sosumi.open-bbedit");
  });
}

const ENDS = { mac: "\r", unix: "\n", dos: "\r\n" };
async function save() {
  if (!bbEditable() || !D.path) return false;
  const text = D.text;
  const out = D.breaks === "unix" ? text : text.replace(/\n/g, ENDS[D.breaks]);
  try {
    await writeTextFile(D.path, out, D.raw);
  } catch (e) {
    console.log(`sosumi bbedit: ${D.path} not saved: ${e}`);
    alert({ sign: "stop", message: `The document “${D.name}” could not be saved. It may have been changed by another program since it was opened: Revert, in the File menu, reads it again, without the changes made here.`, ok: "OK", cancel: false });
    return false;
  }
  D.raw = out;
  D.clean = text;
  D.was = D.breaks;
  D.saved = Date.now();
  D.dirty = D.text !== text;
  told();
  return true;
}

// Save As: the Save box asks for a folder and a name (savebox.js), and writes through `saveAs`. then: what
// waits on the file being written, "close" (the window) or "open" (the document that was asked for).
let after = null;
function askSaveAs(then = null) {
  after = then;
  openSaveBox("bbedit", D.name, D.path && !D.on ? D.path.replace(/\/[^/]*$/, "") || "/" : null);
}
const reopen = () => {
  if (D.held) D.pending = { ...D.held, force: true };
  D.held = null;
};
// Writes the document to `path`, which becomes its file. replace: there is a file of that name, and the
// Save box has been told to write over it: Herdr does so only if it is still what is read here a moment
// before, and only if it is text. Says whether it was written; if not, an alert has said why.
async function saveAs(path, replace) {
  const text = D.text;
  const out = D.breaks === "unix" ? text : text.replace(/\n/g, ENDS[D.breaks]);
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
    if (expected === null) return failed(", because what is there under that name is not text, or is larger than BBEdit can read here. It has been left as it was.");
  }
  try {
    await writeTextFile(path, out, expected);
  } catch (e) {
    console.log(`sosumi bbedit: ${path} not saved: ${e}`);
    return failed(replace ? ". The file of that name may have been changed by another program a moment ago. It has been left as it was." : ". Nothing was written.");
  }
  D.path = path;
  D.on = "";
  D.name = name;
  D.raw = out;
  D.clean = text;
  D.was = D.breaks;
  D.saved = Date.now();
  D.can = text.length <= LIMIT;
  D.locked = false;
  D.editable = D.can;
  D.language = LANGUAGES[suffixOf(name)] ?? ""; // (another language: the window makes its field again)
  D.dirty = D.text !== text;
  told();
  const then = after;
  after = null;
  if (then === "close") hide();
  else if (then === "open") reopen();
  return true;
}
SAVERS.bbedit = { save: saveAs, cancel: () => (after = null) };
DOCS.bbedit = () => ({ name: D.name, text: D.text }); // for Print… (pagesetup.js)

// An untitled document put away without being saved: the next is empty, as a new one.
function empty() {
  Object.assign(D, { path: null, on: "", name: "untitled", raw: null, text: "", clean: null, breaks: "unix", was: "unix", editable: true, dirty: false, language: "", saved: null });
  measure("");
  D.gen += 1;
  D.stamp += 1;
  bar.scrollTo(0);
  across.scrollTo(0);
  told();
}

const hide = () => setShared(key("hidden"), true);
function requestClose() {
  if (!bbDirty()) return hide();
  ask(`Save changes to the document “${D.name}” before closing?`, "sosumi.bb-save-close", "sosumi.bb-dont-close");
}

// What the menus, the keys and the alert ask of the document itself. Every copy of the window hears a
// command; the first to come is the one that counts.
const last = { c: null, at: 0 };
function command(c) {
  if (!["save", "save-as", "new", "revert", "close", "save-close", "dont-close", "save-open", "dont-open", "numbers", "colors", "wrap", "breaks-mac", "breaks-unix", "breaks-dos"].includes(c)) return;
  if (last.c === c && Date.now() - last.at < 300) return;
  last.c = c;
  last.at = Date.now();
  // (A document with no file is saved by Save As, and what was to follow waits for the Save box.)
  if (c === "save") D.path ? void save() : askSaveAs();
  else if (c === "save-as") askSaveAs();
  else if (c === "new") D.pending = { path: null, on: "", name: "untitled", fresh: true };
  else if (c === "revert") {
    if (D.path) D.pending = { path: D.path, on: D.on, name: D.name, force: true };
  } else if (c === "close") requestClose();
  else if (c === "save-close") D.path ? void save().then((ok) => ok && hide()) : askSaveAs("close");
  else if (c === "dont-close") {
    D.dirty = false;
    hide();
    if (!D.path) empty();
  } else if (c === "save-open") D.path ? void save().then((ok) => ok && reopen()) : askSaveAs("open");
  else if (c === "dont-open") {
    D.dirty = false;
    reopen();
  } else if (c === "numbers") setShared(key("numbers"), shared(key("numbers")) !== true);
  else if (c === "colors") setShared(key("colors"), shared(key("colors")) === false);
  else if (c === "wrap") setShared(key("wrap"), !wrapped());
  else if (c.startsWith("breaks-") && D.editable) {
    D.breaks = c.slice(7);
    D.dirty = D.text !== D.clean || (D.path !== null && D.breaks !== D.was);
    told();
  }
}

let asked = 0; // when a dialog was last brought up
const count = (s) => ({ chars: s.length, words: (s.match(/\S+/g) ?? []).length, lines: s === "" ? 0 : s.split("\n").length - (s.endsWith("\n") ? 1 : 0) });

// The file's place as a Mac wrote it: the disk, then each folder, with colons.
const macPath = (path) => `Macintosh HD${path.replace(/\//g, ":")}`;
function when(ms) {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, "0");
  const h = d.getHours();
  return `${d.getMonth() + 1}/${d.getDate()}/${two(d.getFullYear() % 100)} at ${h % 12 || 12}:${two(d.getMinutes())}:${two(d.getSeconds())} ${h < 12 ? "AM" : "PM"}`;
}

// The alert sound, where a command has nothing to do (kit.js).
const sosumi = alertSound;

// What the functions button lists: [{ label, at: where in the text }].
function landmarks(text, language) {
  const out = [];
  const add = (re, label) => {
    for (const m of text.matchAll(re)) {
      const l = label(m);
      if (l) out.push({ label: l.length > 48 ? `${l.slice(0, 47)}…` : l, at: m.index });
      if (out.length >= 60) return;
    }
  };
  if (language === "markdown") add(/^(#{1,6})[ \t]+(.+?)[ \t#]*$/gm, (m) => `${"  ".repeat(m[1].length - 1)}${m[2]}`);
  else if (language === "html") add(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>|<[a-z][^>]*\sid="([^"]+)"/gi, (m) => (m[2] !== undefined ? `${"  ".repeat(Number(m[1]) - 1)}${m[2].replace(/<[^>]+>/g, "").trim()}` : `#${m[3]}`));
  else if (language === "css") add(/^([^\s@{}][^{}\n]*)\{/gm, (m) => m[1].trim());
  else if (language === "python") add(/^[ \t]*(?:def|class)[ \t]+([A-Za-z_][\w]*)/gm, (m) => m[1]);
  else if (language === "bash") add(/^[ \t]*(?:function[ \t]+)?([A-Za-z_][\w-]*)[ \t]*\(\)/gm, (m) => m[1]);
  else if (language) add(/^[ \t]*(?:export[ \t]+)?(?:default[ \t]+)?(?:async[ \t]+)?(?:function\*?|class|fn|func|def)[ \t]+([A-Za-z_$][\w$]*)/gm, (m) => m[1]);
  return out.sort((a, b) => a.at - b.at);
}

export default class BBEdit {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.top = props()?.wm?.top === true;
    if (!cx || checking()) return;
    this.make();
    if (this.top && D.editable) cx.timer.after(250, () => this.field?.focus());
    cx.timer.every(120, (cx) => {
      bbPending(cx);
      const look = `${wrapped()}/${shared(key("numbers")) === true}/${shared(key("colors")) !== false}/${D.language}/${D.editable}`;
      // Another document, or another way of showing it: a field made for it.
      if (this.gen !== D.gen || this.look !== look) {
        const opened = this.gen !== D.gen;
        // (The same document shown another way, as after Save As under a name of another language: the
        // selection is kept.)
        const sel = opened ? null : this.field?.selected_range();
        this.make();
        if (sel) this.field.set_selected_range(sel);
        if (this.top && D.editable) this.field.focus();
        if (opened) this.caret = null;
        cx.notify();
      } else if (this.stamp !== D.stamp) {
        // Text written in another copy of the window: taken up here.
        this.field.set_value(D.text);
        this.took();
        cx.notify();
      }
      // A button's menu has been put away: the button is plain again.
      if (this.menu && !menuUp() && Date.now() - this.menuAt > 400) {
        this.menu = null;
        cx.notify();
      }
      if (!this.top) return;
      while (answers.length) {
        const a = answers.shift();
        try {
          this.apply(a.what, a.values ?? {}, cx);
        } catch (e) {
          console.log(`sosumi bbedit: ${a.what} failed: ${e}`);
        }
        cx.notify();
      }
      if (D.editable && this.follow()) cx.notify();
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!c.startsWith("bb-")) continue;
        try {
          command(c.slice(3));
          if (this.top) this.apply(c.slice(3), {}, cx);
        } catch (e) {
          console.log(`sosumi bbedit: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
  }

  // The field, made for the document and for how it is to be shown: a language, numbers and colours are
  // a field's from its making, so another is made when any of them changes.
  make() {
    const numbers = shared(key("numbers")) === true;
    const colors = shared(key("colors")) !== false;
    const old = this.field;
    const wrap = wrapped();
    this.wrap = wrap;
    this.field = EditorState.new({
      language: D.language || undefined,
      value: D.text,
      font_family: FONT,
      font_size: 9,
      line_numbers: numbers,
      folding: false,
      readonly: !D.editable,
      soft_wrap: wrap,
      tab_size: TAB,
      hard_tabs: true,
      syntax: colors ? SYNTAX : PLAIN,
    });
    this.look = `${wrap}/${numbers}/${colors}/${D.language}/${D.editable}`;
    this.gen = D.gen;
    this.took();
    this.field.on("change", () => {
      const v = this.field.value();
      if (v === this.given) return;
      this.given = v;
      if (!D.editable) return;
      D.text = v;
      // (An untitled document has changes unsaved once something is typed in it: Save As gives it a file.)
      D.dirty = v !== D.clean || (D.path !== null && D.breaks !== D.was);
      D.stamp += 1;
      this.stamp = D.stamp;
      measure(v);
      told();
    });
    try {
      old?.release();
    } catch {}
  }

  took() {
    this.given = this.field.value();
    this.stamp = D.stamp;
    if (D.clean === null) D.clean = this.given;
  }

  // The range `r` of the text becomes `text`, as one thing to undo, and is left selected (or the caret after it).
  put(r, text, select = true) {
    const f = this.field;
    f.set_selected_range(r);
    f.replace(text);
    f.set_selected_range(select ? { start: r.start, end: r.start + text.length } : { start: r.start + text.length, end: r.start + text.length });
  }

  // What a command works on: the selection if there is one (whole lines of it, for a command that works
  // by lines), or else all of the text. `all`: all of it whatever is selected (a dialog's Selection Only, off).
  scope(byLines, all = false) {
    const f = this.field;
    const text = f.value();
    const sel = f.selected_range();
    if (all || sel.start === sel.end) return { start: 0, end: text.length };
    return byLines ? T.wholeLines(text, sel) : sel;
  }

  change(byLines, all, fn) {
    const text = this.field.value();
    const r = this.scope(byLines, all);
    const was = text.slice(r.start, r.end);
    const now = fn(was);
    if (now !== was) this.put(r, now);
  }

  // The commands: the Edit, Text, Tools and Search menus, the status bar's buttons, and a dialog's answer.
  apply(c, v, cx) {
    const f = this.field;
    if (!f) return;
    if (c === "focus") return f.focus();
    const text = f.value();
    const sel = f.selected_range();
    const picked = text.slice(sel.start, sel.end);
    const line = () => T.wholeLines(text, sel);
    const beep = () => sosumi();
    // A dialog, asked for from a menu: it comes up knowing whether there is a selection.
    if (c.startsWith("ask-")) {
      // (Once: a copy of the window that is on its way out may hear the command too.)
      if (Date.now() - asked < 400) return;
      asked = Date.now();
      Object.assign(NOW, { selected: sel.start !== sel.end, all: count(text), sel: count(picked), path: D.path ? macPath(D.path) : "", name: D.name, language: D.language, breaks: D.breaks });
      return openBBDialog(c.slice(4));
    }
    if (c === "copy") return void (picked && cx.write_to_clipboard(picked));
    if (c === "select-all") {
      f.focus();
      return f.set_selected_range({ start: 0, end: text.length });
    }
    if (c === "select-line") return f.set_selected_range(((r) => ({ start: r.start, end: Math.min(text.length, r.end + 1) }))(line()));
    if (c === "balance") {
      const r = T.balance(text, sel);
      return r ? f.set_selected_range(r) : beep();
    }
    if (c.startsWith("goto-at-")) {
      const at = Math.min(text.length, Number(c.slice(8)) || 0);
      f.focus();
      return f.set_selected_range(T.lineRange(text, T.lineAndColumn(text, at).line));
    }
    if (c === "go-to-line") {
      f.focus();
      return f.set_selected_range(T.lineRange(text, Math.max(1, Number(v.line) || 1)));
    }
    if (c === "find" || c === "find-again" || c === "find-selection" || c === "enter-search") {
      if (c === "find") Object.assign(SEARCH, v);
      if ((c === "find-selection" || c === "enter-search") && picked) SEARCH.find = picked;
      if (c === "enter-search") return;
      if (!SEARCH.find) return beep();
      const o = { ...SEARCH, within: SEARCH.selection && c === "find" && picked ? sel : undefined };
      const from = c === "find" && SEARCH.top ? (SEARCH.backwards ? text.length : 0) : SEARCH.backwards ? sel.start : sel.end;
      const r = T.find(text, from, SEARCH.find, o);
      f.focus();
      if (!r || r.bad) return beep();
      return f.set_selected_range(r);
    }
    // Don't Find: what was typed is kept, and nothing is looked for.
    if (c === "search-set") return void Object.assign(SEARCH, v);
    if (!D.editable) return;
    if (c === "cut") {
      if (!picked) return;
      cx.write_to_clipboard(picked);
      return f.replace("");
    }
    if (c === "clear") return void (picked && f.replace(""));
    if (c === "paste") {
      const clip = cx.read_from_clipboard();
      return void (clip && f.replace(clip));
    }
    if (c === "twiddle") {
      const r = T.twiddle(text, sel);
      if (!r) return beep();
      return this.put(r, r.text, sel.start !== sel.end);
    }
    if (c === "shift-left" || c === "shift-right") {
      const r = line();
      const now = T.shift(text.slice(r.start, r.end), c === "shift-right", TAB);
      return void (now !== text.slice(r.start, r.end) && this.put(r, now));
    }
    if (c === "remove-breaks") return this.change(false, false, T.removeLineBreaks);
    if (c === "educate") return this.change(false, false, T.educateQuotes);
    if (c === "reverse") return this.change(true, false, T.reverseLines);
    if (c === "uncomment") {
      const r = line();
      const now = T.unComment(text.slice(r.start, r.end), T.commentOf(D.language));
      return this.put(r, now);
    }
    if (c === "line-numbers") {
      return this.change(true, false, (s) => (s.split("\n").every((l) => l.trim() === "" || /^[ \t]*\d+ /.test(l)) ? T.removeLineNumbers(s) : T.addLineNumbers(s)));
    }
    if (c === "page-break") return f.replace("\f");
    if (c === "replace" || c === "replace-find") {
      if (v.find !== undefined) Object.assign(SEARCH, v);
      if (!SEARCH.find || !picked) return beep();
      this.put(sel, T.replaceOne(picked, SEARCH.find, SEARCH.with, SEARCH), c === "replace");
      return c === "replace-find" ? this.apply("find-again", {}, cx) : undefined;
    }
    if (c === "replace-all") {
      if (c === "replace-all" && v.find !== undefined) Object.assign(SEARCH, v);
      if (!SEARCH.find) return beep();
      const r = SEARCH.selection && picked ? sel : { start: 0, end: text.length };
      const out = T.replaceAll(text.slice(r.start, r.end), SEARCH.find, SEARCH.with, SEARCH);
      if (!out.count) return beep();
      return this.put(r, out.text, r.start !== 0 || r.end !== text.length);
    }
    // The dialogs' answers. only: Selection Only was ticked (and there is a selection).
    const all = v.only === false;
    if (c === "change-case") return this.change(false, all, (s) => T.changeCase(s, v.how));
    if (c === "hard-wrap") return this.change(true, all, (s) => T.hardWrap(s, v.at === "window" ? Math.max(20, Math.floor((room.w - 16) / CHAR)) : Math.max(8, Number(v.width) || 72), v.fill !== false));
    if (c === "zap-gremlins") return this.change(false, false, (s) => T.zapGremlins(s, v, v.how, v.ch || "•"));
    if (c === "entab") return this.change(true, all, (s) => T.entab(s, Math.max(1, Number(v.n) || TAB)));
    if (c === "detab") return this.change(true, all, (s) => T.detab(s, Math.max(1, Number(v.n) || TAB)));
    if (c === "prefix-suffix") return this.change(true, all, (s) => T.prefixSuffix(s, { text: v.text, insert: v.mode !== "delete", end: v.where === "end" }));
    if (c === "sort") return this.change(true, false, (s) => T.sortLines(s, v));
    if (c === "convert-ascii") {
      const r = this.scope(false, v.scope === "document");
      const now = T.convertToAscii(text.slice(r.start, r.end), v);
      if (v.to === "clipboard") return cx.write_to_clipboard(now);
      return void (now !== text.slice(r.start, r.end) && this.put(r, now));
    }
    if (c === "copy-lines" || c === "cut-lines") {
      const r = this.scope(true);
      const got = T.linesContaining(text.slice(r.start, r.end), v.find ?? "", v);
      if (!got || !got.found) return beep();
      cx.write_to_clipboard(`${got.found}\n`);
      if (c === "cut-lines") this.put(r, got.left);
    }
  }

  // The caret has moved: the bars are moved, if they must be, so that it shows. Says whether they were.
  follow() {
    const sel = this.field.selected_range();
    const was = this.caret;
    this.caret = { start: sel.start, end: sel.end, stamp: D.stamp };
    if (!was || (was.start === sel.start && was.end === sel.end && was.stamp === D.stamp)) return false;
    const at = sel.end !== was.end ? sel.end : sel.start;
    if (this.wrap) {
      // Wrapped: the rows above the caret's line, and the rows of that line as far as the caret.
      const from = D.text.lastIndexOf("\n", at - 1) + 1;
      const cap = this.cap();
      const y = ((from ? wrapRows(D.text.slice(0, from - 1), cap) : 0) + rowsOf(D.text.slice(from, at), cap) - 1) * LINE;
      const before = bar.top;
      if (y < bar.top) bar.scrollTo(y);
      else if (y + LINE + PAD.foot > bar.top + room.h) bar.scrollTo(y + LINE + PAD.foot - room.h);
      if (bar.top === before) return false;
      told();
      return true;
    }
    const { line, column } = T.lineAndColumn(D.text, at, TAB);
    const y = (line - 1) * LINE;
    const x = (column - 1) * CHAR + this.gutter();
    const before = `${bar.top}/${across.top}`;
    if (y < bar.top) bar.scrollTo(y);
    else if (y + LINE + PAD.foot > bar.top + room.h) bar.scrollTo(y + LINE + PAD.foot - room.h);
    if (x - this.gutter() - CHAR * 2 < across.top) across.scrollTo(Math.max(0, x - this.gutter() - CHAR * 4));
    else if (x + CHAR * 4 > across.top + room.w) across.scrollTo(x + CHAR * 8 - room.w);
    if (`${bar.top}/${across.top}` === before) return false;
    told();
    return true;
  }

  // Where the text starts in the editor: past its line numbers, when they show. The editor's own, by its
  // look (not told to us; measured 6 Dec 2026: the numbers' column has room for three digits at least).
  gutter() {
    return shared(key("numbers")) === true ? 12 + Math.max(3, String(D.lines).length) * CHAR : 6;
  }

  // Wrapped: how many characters a row holds, and how many rows there are in all.
  cap() {
    return Math.max(1, Math.floor((room.w - 10 - this.gutter()) / CHAR));
  }
  rows() {
    const cap = this.cap();
    if (!this.all || this.all.stamp !== D.stamp || this.all.cap !== cap) this.all = { stamp: D.stamp, cap, rows: wrapRows(D.text, cap) };
    return this.all.rows;
  }

  zoomBox() {
    const z = zoom();
    const view = window.viewport_size();
    const top = shared("sosumi.desk.bar") ?? 20;
    const now = sizeNow();
    const at = this.at;
    const y = Math.round((top + 4) * z);
    const h = Math.max(LEAST.h, Math.floor(view.height / z - top - 8));
    const x = Math.max(0, Math.min(at.x, Math.round(view.width - (SIZE.w + 4) * z)));
    const standard = now.w === SIZE.w && now.h === h && Math.abs(at.x - x) < 1 && Math.abs(at.y - y) < 1;
    const to = standard ? this.back : { w: SIZE.w, h, at: { x, y } };
    if (!to) return;
    if (!standard) setShared(key("back"), { ...now, at });
    setShared(key("size"), { w: to.w, h: to.h });
    setShared(key("at"), to.at);
    run(`sosumi.move-${NAME}`);
  }

  // One of the status bar's buttons: its picture, dark while its menu is up, and the menu it brings up
  // under it. off: dimmed, with nothing to bring up.
  button(art, x, items, off = false) {
    const up = this.menu === art && (menuUp() || Date.now() - this.menuAt < 400);
    let el = div()
      .id(`bbedit-${art}`)
      .absolute()
      .left(x)
      .top(3)
      .w(16)
      .h(16)
      .child(icon(off ? `${art}-off` : up ? `${art}-on` : art, 16).absolute().left(0).top(0));
    if (!off)
      el = el.on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        this.menu = art;
        cx.notify();
        this.menuAt = Date.now();
        cx.notify();
        popMenu(items(), e);
      });
    return el;
  }

  render() {
    shared(key("tick"));
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const whole = sizeNow();
    room.w = whole.w - AROUND.w;
    const barred = shared(key("bar")) !== false;
    const flip = () => setShared(key("bar"), !barred);
    room.h = whole.h - AROUND.h + (barred ? 0 : STATUS + 1);
    this.at = shared(key("at")) ?? { x: 40 * zoom(), y: 46 * zoom() };
    this.back = shared(key("back")) ?? null;
    const numbers = shared(key("numbers")) === true;
    const colors = shared(key("colors")) !== false;

    // All of the text, as px: the bars count px.
    const wrap = this.wrap === true;
    const all = wrap ? { w: room.w, h: Math.max(room.h, this.rows() * LINE + PAD.foot) } : { w: Math.max(room.w, this.gutter() + D.wide * CHAR + PAD.right), h: Math.max(room.h, D.lines * LINE + PAD.foot) };
    bar.set(all.h, room.h, room.h - SPLIT - (barred ? 0 : KEY));
    across.set(all.w, room.w, room.w);

    const run1 = (c) => ({ run: [`sosumi.bb-${c}`] });
    const marks = landmarks(D.text, D.language);
    const dim = (label) => ({ label, disabled: true, shortcut: null, act: {} });
    const status = div()
      .relative()
      .h(STATUS)
      .flex_none()
      .bg(C.g2)
      .child(div().absolute().left(0).top(0).right(0).h(1).bg(C.white))
      .child(div().absolute().left(0).top(0).bottom(1).w(1).bg(C.white))
      .child(div().absolute().left(0).right(0).bottom(0).h(1).bg("#aaaaaa"))
      .when(bbDirty(), (el) => el.child(icon("bb-diamond", 7).absolute().left(9).top(8)))
      // The pencil: a click locks the document against changes, and another lets it be changed again, as
      // BBEdit's did (reference/bbedit/bbedit-bar-pencil.png shows it pressed). Locked, it is struck
      // through (FROM MEMORY: the stroke's look). A document that cannot be changed at all (on another
      // machine, or too long) has it pale, and a click does nothing.
      .child(
        div()
          .id("bb-pencil")
          .absolute()
          .left(27)
          .top(4)
          .w(16)
          .h(16)
          .child(icon("bb-pencil", 16).absolute().left(0).top(0).when(!D.can, (i) => i.opacity(0.35)))
          .children(D.locked ? Array.from({ length: 14 }, (_, k) => div().absolute().left(1 + k).top(14 - k).w(2).h(1).bg(C.black)) : [])
          .on_click(() => {
            if (!D.can) return;
            D.locked = !D.locked;
            D.editable = !D.locked;
            told();
          }),
      )
      .child(this.button("bb-functions", 53, () => marks.map((m) => ({ label: m.label, shortcut: null, act: run1(`goto-at-${m.at}`) })), marks.length === 0))
      .child(
        this.button("bb-options", 78, () => [
          { label: "Soft Wrap Text", checked: wrap, shortcut: null, act: run1("wrap") },
          { sep: true },
          dim("Show Philip Bar"),
          dim("Show Tab Stops"),
          { sep: true },
          { label: "Show Line Numbers", checked: numbers, shortcut: null, act: run1("numbers") },
          dim("Show Cursor Position"),
          dim("Show Current Function"),
          { sep: true },
          dim("Show Invisibles"),
          dim("Show Spaces"),
          { sep: true },
          dim("Auto Indent"),
          dim("Balance While Typing"),
          dim("Smart Quotes"),
          { sep: true },
          { label: "Syntax Coloring", checked: colors && Boolean(D.language), disabled: !D.language, shortcut: null, act: run1("colors") },
        ]),
      )
      .child(this.button("bb-marks", 103, () => [dim("Set Marker…"), dim("Clear Markers…"), dim("Mark Functions"), dim("Find & Mark All…")]))
      .child(
        this.button("bb-includes", 128, () => [
          { label: "Save", disabled: !bbDirty(), shortcut: null, act: run1("save") },
          { label: "Save As…", shortcut: null, act: run1("save-as") },
          { sep: true },
          { label: "Macintosh", checked: D.breaks === "mac", disabled: !D.editable, shortcut: null, act: run1("breaks-mac") },
          { label: "Unix", checked: D.breaks === "unix", disabled: !D.editable, shortcut: null, act: run1("breaks-unix") },
          { label: "DOS", checked: D.breaks === "dos", disabled: !D.editable, shortcut: null, act: run1("breaks-dos") },
        ]),
      )
      .child(this.button("bb-breaks", 153, () => [dim("File…"), dim("Folder Listing…"), dim("Project Listing…"), dim("Toolbox Call Template"), { sep: true }, { label: "Page Break", disabled: !D.editable, shortcut: null, act: run1("page-break") }]))
      .child(icon("bb-counterpart-off", 16).absolute().left(178).top(3))
      .child(
        div()
          .id("bbedit-info")
          .absolute()
          .left(202)
          .top(3)
          .w(18)
          .h(16)
          .child(icon("bb-info", 18, 16).absolute().left(0).top(0))
          .on_click(() => run("sosumi.bb-ask-info")),
      )
      .child(
        geneva9(div())
          .absolute()
          .left(228)
          .top(2)
          .right(KEY_ROOM + 4)
          .overflow_hidden()
          .whitespace_nowrap()
          .text_color(C.black)
          .child(div().h(12).child(D.path ? (D.saved ? `Last Saved: ${when(D.saved)}` : "(New Document)") : "(New Document)"))
          .child(div().h(12).child(D.path ? macPath(D.path) : "")),
      )
      .child(div().absolute().right(0).top(0).bottom(0).w(1).bg("#aaaaaa"))
      .child(div().absolute().right(KEY_ROOM).top(1).bottom(1).w(1).bg("#777777"))
      .child(div().id("bbedit-key").absolute().right(1).top(1).bottom(1).w(KEY_ROOM - 1).child(icon("bb-key", 12, 17).absolute().right(0).top(1)).on_click(flip));

    const text = div()
      .id("bbedit-text")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.white)
      .on_scroll_wheel((e, cx) => {
        const down = bar.wheeled(e, LINE, 1);
        const over = across.wheeled(e, CHAR, 1);
        if (down || over) cx.notify();
      })
      .on_click(() => this.field?.focus())
      .on_key_down((e, cx) => {
        const k = keyOf(e);
        const map = { "cmd-s": "save", "cmd-n": "new", "cmd-w": "close", "cmd-f": "ask-find", "cmd-g": "find-again", "cmd-h": "find-selection", "cmd-e": "enter-search", "cmd-=": "replace", "cmd-t": "replace-find", "cmd-j": "ask-go-to-line", "cmd-b": "balance", "cmd-`": "twiddle", "cmd-[": "shift-left", "cmd-]": "shift-right", "cmd-l": "select-line" };
        if (!map[k]) return;
        run(`sosumi.bb-${map[k]}`);
        cx.stop_propagation();
      })
      .child(
        !this.field
          ? div()
          : div()
              .absolute()
              .left(-across.top)
              .top(-bar.top)
              .w(all.w)
              .h(all.h)
              .child(Editor.new(this.field).w(all.w).h(all.h).bg(C.white).text_color(C.black).line_height(`${LINE}px`)),
      );
    // Down the right: the split bar's black box, then the scroll bar.
    // With the status bar away, the key's box is at the head of it all.
    const keyBox = div().id("bbedit-key").relative().w(SCROLL_BAR).h(KEY).flex_none().bg(C.g2).child(icon("bb-key", 12, 17).absolute().left(0).top(-1)).on_click(flip);
    const side = v_flex()
      .flex_none()
      .when(!barred, (el) => el.child(keyBox))
      .child(div().w(SCROLL_BAR).h(SPLIT).flex_none().bg(C.black))
      .child(bar.render());
    const foot = h_flex().h(SCROLL_BAR).flex_none().child(across.render()).child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black)).child(floatGrowHandle(growCorner("bbedit-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("bbedit-body")
        .when(barred, (el) => el.child(status).child(div().h(1).flex_none().bg(C.black)))
        .child(h_flex().flex_none().child(text).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(side))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
    );
    const top = { id: "bbedit", title: D.name, active, shaded: collapsed, onClose: () => run("sosumi.bb-close"), onZoom: () => this.zoomBox(), onCollapse: roll, onDouble: roll, grab: (b) => floatHandle(b, NAME) };
    return framedGrow(top, body)
      .w(whole.w)
      .on_size_change((s) => noteFloat(NAME, s))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
