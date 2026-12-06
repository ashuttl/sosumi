// The Finder's list windows: which are open, and what each is a window of.
//
// In Mac OS 9 everything that could be opened had a window of its own: each
// disk, and each folder. Open one that is open already and its window came
// forward; open another and another window opened. So here. A window is of a
// disk (a machine: "" this computer) or of a folder on one, and is named for
// what it shows: "files-" and eight hex digits worked out from the machine
// and the folder. The same disk or folder is therefore always the same
// window, and since a window's place and size are kept under its name
// ("sosumi.<name>.at", ".size"), each opens again where it was left and as
// big, as the Finder kept them for every folder.
//
// The window manager (wm.js) takes these for its own windows beside its fixed
// ones (WINDOWS); files.js draws them; desk.js and files.js open them.
//
// Which are open is kept in "sosumi.finder.windows": [{ name, on, path,
// title }], in the order they were opened (which is in front is the window
// manager's business). path is null for the disk itself, which shows the
// folder the shown space is in (files.js). The list is kept here in the
// module as well, which every copy of the mod shares: a shared value read
// back outside the drawing can be an old one.
//
// A window that has never been open is given a place when it first opens:
// down and right of where the last one was given its, by a title bar's
// height, so that every title shows (ours: where Mac OS 9 put a folder's
// first window is not measured).

import { shared, setShared, settings } from "herdr";

const KEY = "sosumi.finder.windows";
const FIRST = { x: 64, y: 64 }; // where the first one opens, in the units Herdr's zoom multiplies
const STEP = 22; // from one to the next: a title bar
const AROUND = 8; // after this many they start from the first place again

let wins = null;

const zoom = () => Number(settings()?.zoom) || 1;

// FNV-1a, 32 bits, as eight hex digits: short, and fit to stand in a command's name.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

const tidy = (path) => (path === null || path === undefined ? null : path.replace(/\/+$/, "") || "/");

/** Is `name` one of the Finder's list windows? */
export const isFinderWindow = (name) => typeof name === "string" && /^files-[0-9a-f]{8}$/.test(name);

/** The name of the window of the folder `path` on the machine `on` ("" this computer); with no path, of that machine's disk. */
export const finderName = (on, path = null) => `files-${hash(`${on ?? ""}\u0000${tidy(path) ?? ""}`)}`;

/** The windows that are open: [{ name, on, path, title }]. In the drawing, it is drawn again when they change. */
export function finderWindows() {
  const kept = shared(KEY);
  if (wins === null) wins = Array.isArray(kept) ? kept.filter((w) => isFinderWindow(w?.name) && typeof w.on === "string") : [];
  return wins;
}

/** The open window `name`: { name, on, path, title }, or nothing. */
export const finderWindow = (name) => finderWindows().find((w) => w.name === name) ?? null;

// Places given in a press, by name: a shared value set in a press can read back as the old one.
const placed = new Map();
/** Has the window `name` a place already: one it was left at, or one it was given? */
export const finderPlaced = (name) => placed.has(name) || typeof shared(`sosumi.${name}.at`)?.x === "number";
/** Gives the window `name`, never yet opened, the place it will open at (real pixels). */
export function placeFinderWindow(name, at) {
  placed.set(name, at);
  setShared(`sosumi.${name}.at`, at);
}

/** Where the window `name` is, or would open, in real pixels: where it was left, or the next free place down from the first. */
export function finderSpot(name) {
  const kept = placed.get(name) ?? shared(`sosumi.${name}.at`);
  if (kept && typeof kept.x === "number") return kept;
  const z = zoom();
  const n = finderWindows().length % AROUND;
  return { x: (FIRST.x + n * STEP) * z, y: (FIRST.y + n * STEP) * z };
}

/**
 * Opens the window of a disk or a folder, { on, path, title }, if it is not open, and gives its name. (To
 * have it shown, and in front, the window manager is then told: "sosumi.open-<name>". perform does both,
 * in kit.js, for an act of { finder: { on, path, title } }.)
 */
export function openFinderWindow(spec) {
  const on = spec.on ?? "";
  const path = tidy(spec.path);
  const name = finderName(on, path);
  const list = finderWindows();
  if (list.some((w) => w.name === name)) return name;
  // Its place is settled now, so that it does not move when another is opened or closed.
  if (!finderPlaced(name)) setShared(`sosumi.${name}.at`, finderSpot(name));
  wins = [...list, { name, on, path, title: spec.title ?? null }];
  setShared(KEY, wins);
  return name;
}

/** Closes the window `name`. Its place and size are kept for when it is opened again. */
export function closeFinderWindow(name) {
  const list = finderWindows();
  if (!list.some((w) => w.name === name)) return;
  wins = list.filter((w) => w.name !== name);
  setShared(KEY, wins);
}

/**
 * The folder `from` on the machine `on` is now `to` (renamed, or moved): the windows of it, and of every
 * folder inside it, become windows of where each now is, as the Finder's windows followed their folders.
 * A window's name is worked out from its folder, so each gets a new one, and its place and size go with it.
 * Gives [[old name, new name]] for what else is kept by a window's name (files.js).
 */
export function moveFinderWindows(on, from, to) {
  const list = finderWindows();
  const renamed = [];
  const next = list.map((w) => {
    if (w.on !== on || w.path === null || (w.path !== from && !w.path.startsWith(`${from}/`))) return w;
    const path = to + w.path.slice(from.length);
    const name = finderName(on, path);
    for (const what of ["at", "size", "collapsed", "cols", "view", "back"]) {
      const kept = shared(`sosumi.${w.name}.${what}`);
      if (kept !== undefined && kept !== null) setShared(`sosumi.${name}.${what}`, kept);
    }
    renamed.push([w.name, name]);
    return { name, on, path, title: path.split("/").pop() || "/" };
  });
  if (!renamed.length) return renamed;
  wins = next;
  setShared(KEY, wins);
  return renamed;
}
