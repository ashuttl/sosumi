// Document windows: a program's windows, one for each document it has open.
//
// In Mac OS 9 a program had a window for every document: open a second
// picture in PictureViewer and a second window came up beside the first. The
// Finder's windows have been so here from the start (finderwin.js); this is
// the same for any other program (Andrew, 2026-11-25: "SimpleText should have
// multiple windows if it wants it, certainly BBEdit"). PictureViewer is the
// first to be built on it (pictureviewer.js).
//
// A window is of a document, which is a file on a machine ("" this computer),
// and is named for its program and what it shows: "doc-<program>-" and eight
// hex digits worked out from the machine and the path. The same file is
// therefore always the same window: opened again, its window comes forward,
// as it did. The window manager (wm.js) takes these for its own beside its
// fixed ones (WINDOWS) and the Finder's; the program is the mod's role that
// draws them (main.js: ROLES), given `win`, the window's name.
//
// Which are open is kept in "sosumi.doc.windows": [{ name, program, on,
// path, title }], in the order they were opened (which is in front is the
// window manager's business), and here in the module as well, which every
// copy of the mod shares: a shared value read back outside the drawing can be
// an old one. They are kept when Herdr is shut, so a program's documents come
// back with it; what each window holds is the program's to read again.
//
// A window's place is kept under its name ("sosumi.<name>.at"). One that has
// never been open is given a place when it opens: where the program's first
// window opens (`first`, the program's to say), and each one after down and
// right of the last by a title bar's height, so that every title shows (ours).

import { shared, setShared, settings } from "herdr";

const KEY = "sosumi.doc.windows";
const STEP = 22; // from one to the next: a title bar
const AROUND = 8; // after this many they start from the first place again

let wins = null;

const zoom = () => Number(settings()?.zoom) || 1;

// FNV-1a, 32 bits, as eight hex digits (as finderwin.js names its windows).
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

const NAME = /^doc-([a-z]+)-[0-9a-f]{8}$/;

/** Is `name` a program's document window? */
export const isDocWindow = (name) => typeof name === "string" && NAME.test(name);

/** The program whose document window `name` is, or null. */
export const docProgram = (name) => (typeof name === "string" ? (NAME.exec(name)?.[1] ?? null) : null);

/** The name of `program`'s window of the file `path` on the machine `on` ("" this computer). */
export const docName = (program, on, path) => `doc-${program}-${hash(`${on ?? ""}\u0000${path}`)}`;

/** The document windows that are open: [{ name, program, on, path, title }]. In the drawing, it is drawn again when they change. */
export function docWindows() {
  const kept = shared(KEY);
  if (wins === null) wins = Array.isArray(kept) ? kept.filter((w) => isDocWindow(w?.name) && typeof w.path === "string") : [];
  return wins;
}

/** The open window `name`, or nothing. */
export const docWindow = (name) => docWindows().find((w) => w.name === name) ?? null;

/** The open windows of `program`. */
export const docsOf = (program) => docWindows().filter((w) => w.program === program);

// The next free place for a window of `name`'s program.
function nextSpot(name, first) {
  const z = zoom();
  const n = docsOf(docProgram(name)).filter((w) => w.name !== name).length % AROUND;
  return { x: (first.x + n * STEP) * z, y: (first.y + n * STEP) * z };
}

/** Where the window `name` is, or would open, in real pixels. first: where its program's first window opens, in the units Herdr's zoom multiplies. */
export function docSpot(name, first = { x: 64, y: 64 }) {
  const kept = shared(`sosumi.${name}.at`);
  return kept && typeof kept.x === "number" ? kept : nextSpot(name, first);
}

/**
 * Opens `program`'s window of a document, { program, on, path, title }, if it is not open, and gives its
 * name. `first` as docSpot. (To have it shown, and in front, the window manager is then told:
 * "sosumi.open-<name>".) A document opened afresh opens where the next window goes, not where a window
 * of the same file was once left: `fresh`.
 */
export function openDocWindow(spec, first, fresh = true) {
  const on = spec.on ?? "";
  const name = docName(spec.program, on, spec.path);
  const list = docWindows();
  if (list.some((w) => w.name === name)) return name;
  setShared(`sosumi.${name}.collapsed`, false);
  // Its place is settled now, so that it does not move when another is opened or closed.
  setShared(`sosumi.${name}.at`, fresh ? nextSpot(name, first ?? { x: 64, y: 64 }) : docSpot(name, first));
  wins = [...list, { name, program: spec.program, on, path: spec.path, title: spec.title ?? spec.path.split("/").pop() }];
  setShared(KEY, wins);
  return name;
}

/** Closes the window `name`. */
export function closeDocWindow(name) {
  const list = docWindows();
  if (!list.some((w) => w.name === name)) return;
  wins = list.filter((w) => w.name !== name);
  setShared(KEY, wins);
}
