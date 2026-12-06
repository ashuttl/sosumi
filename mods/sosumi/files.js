// A disk's window, or a folder's: a Finder window, as a list. It is Herdr's
// Files panel as Mac OS 9 would have had it: a disk on the desktop for each
// machine (desk.js), which opens to show what is on it.
//
// Every disk has a window of its own, and so has every folder, as in the
// Finder: as many are open as have been opened, and one opened again comes
// forward (finderwin.js keeps which are open, and names them). A disk's
// window bears the disk's name. Macintosh HD's shows this computer's disk
// from the top, and another machine's its home folder there: always the
// same. A folder's window bears the folder's name and
// shows that folder. The strip under the title says how many items, and
// where.
//
// A folder's triangle shows what is in it, set in under it. A double-click
// on a folder opens it in a window of its own, the zoom rectangles growing
// from its icon in the list; closed, they shrink back to that icon if a
// window still shows it (a disk's window shrinks to its disk: desk.js). A
// double-click on a file opens it in SimpleText (simpletext.js), or for a
// sound file on this computer plays it in Audion (audion.js). A row dragged
// to a terminal types its path there. A click on a column's heading sorts by
// it: names from A to Z, dates newest first, sizes largest first. Each
// window has its own order, its own open triangles and its own chosen row.
// The button over the scroll bar turns the order round. A column's right
// edge, dragged, makes it wider or narrower, the columns following the
// pointer as it goes; each window keeps its own widths. A name too long for
// its column is shortened in the middle (reference/infinite-mac/col-*.png,
// sort-*.png). Not done: the one-way pointer at a column's narrowest, the
// closer letters of a shortened name, shorter forms of a date in a narrow
// column (the date is cut off).
//
// What the Finder did with what it showed, from a recording of Mac OS 9's
// (reference/video/finder-and-startup.mp4; stills in reference/finder-recording/):
// - A row dragged onto a folder's row, onto a window (its own folder), or onto
//   a folder or a disk on the desktop is moved there when let go, as the
//   Finder moved it. What it is over is shown as the Finder showed it: a
//   folder's row as a chosen one, a window by a frame inside its list. Only
//   on its own disk: the Finder copied to another, and nothing here copies.
//   Nothing is replaced: where something of that name is already, an alert
//   says so and nothing moves. The drag is Herdr's own (drag_paths), which
//   types the path into a terminal it is let go on; the Finder only watches
//   where the pointer goes meanwhile (on_window_mouse_move) and where the
//   button is let go.
// - Spring-loaded folders: held over a folder for a moment, the dragged thing
//   makes it blink twice and spring open in a window under the pointer; moved
//   out of that window, the window shuts again; let go in it, the thing is
//   moved there and the window stays open where it sprang (Mac OS 9.0 in
//   Infinite Mac did so, twice). A folder whose window was open already
//   only comes forward, and stays. (The delay is Finder Preferences' to set,
//   from Short to Long; ours is about the middle: SPRING. Space, which sprang
//   one open at once, is not heard.)
// - A click on the name of the one row that is chosen, and a moment's wait,
//   puts the name in a box to be changed, all of it selected; Return renames,
//   Esc leaves it, and a click anywhere else renames too, as it did. A second
//   click in that moment is a double-click, and opens. Return, with one row
//   chosen, puts its name in the box too, as it did.
//   (Ours, for Andrew, 27 Nov 2026: Mac OS 9.0.4 gave the box to a name clicked
//   whether its row was chosen before or not, tried that day in list and icon
//   views, reference/mac-os-9/list-keys-and-rename.png; here the first click
//   only chooses, as in the Finders since, so a click meant to choose is never
//   the start of a new name for a real file.)
// - The keys, once the list has been clicked (or its window is in front):
//   Up and Down choose the row above or below, and the list follows; with
//   nothing chosen, the last or the first. Command-Down opens what is chosen,
//   Command-Right and Command-Left open and shut a folder's triangle, as they
//   did. With Shift, Up and Down choose every row from the one begun at to
//   the one arrived at, and a click with Shift adds a row or takes it away
//   (the click as it did; the arrows ours, for Andrew, 27 Nov 2026: in Mac OS
//   9.0.4 Shift and an arrow moved to the next row alone, same picture).
//   Open and Label are for every chosen row; Get Info, and the name's box,
//   for one. A drag takes the row pressed, alone. Not heard: letters, which
//   chose by name, and Tab.
// - Labels (File > Label, and the contextual menu): a label tints the icon
//   with its colour. It is kept where Mac OS kept it, in the file's Finder
//   info (its tenth byte), which macOS still reads: its own Finder shows a
//   labelled file with a coloured tag, and a file tagged there shows its
//   label here. So only on a Mac's disk. tools/label_icons.py draws the
//   tinted icons, and says how the tint was worked out.
//
// Measured from a Finder window in list view in Mac OS 9
// (reference/finder-list-view-2x.png):
// - Under the title bar, the strip that counts the items: a white line, 19 px
//   of #dddddd, a line of #aaaaaa.
// - The headings: bevel buttons 21 px tall (the Application Switcher's very
//   bevels, raised, and pressed for the column the list is sorted by). Name
//   is 262 px, Date Modified 178, Size 66; "Name" starts 43 px in, "Date
//   Modified" 8 px into its column, and "Size" ends 5 px from its right.
// - Rows 18 px tall with a white line under each. The column sorted by is
//   #dddddd, the others #eeeeee. A triangle stands 8 px in when shut and 4 px
//   when open (at every depth: they do not move in with their folders); the
//   16 px icon 22 px in and one down, and 24 px further for each folder it
//   is inside; the name, in Geneva 10, 4 px after the icon; a date 6 px into
//   its column; a size ending 5 px from its column's right.
// - Down the right, past a black line, the scroll bar; along the foot, under
//   a black line, another, both arrows at its right end; and in the corner
//   between them the grow box, which is part of the window's border (kit.js).
//   Both thumbs are as long as the share of the list that shows (controls.js).
//
// The window is sized from its grow box, as every Platinum window was: an
// outline follows, and the window takes the size on release (drag.js). Its
// size is kept ("sosumi.<its name>.size", with its column and row of shadow).
// Narrower than its columns, it scrolls sideways; wider, the rows run on
// plain to its edge. Not measured, ours: how small it may be made, and that
// the headings' strip runs on as one plain raised heading past the last
// column (FROM MEMORY).
//
// Left out, each for want of something to do or to measure it by: the Kind
// column (every file here would be a "document"). A selected row is the Finder's: the icon
// darkened, the name white on black. The Finder dragged a gray copy of the
// row; what follows the pointer here is Herdr's. The box a name is changed in
// is Herdr's field: its caret and its selection are not Mac OS 9's.
//
// What a window shows is kept here, in the module, by the window's name, not
// in the window: the window manager opens a window again whenever it moves
// or another comes in front of it, and as pieces while it is behind, and
// each of those is a new copy of this role (props { win }: the window's
// name). A change is told to all of them by a shared value that counts
// ("sosumi.files.tick"). What has been read of a folder is kept once, for
// every window that shows it.

import { div } from "gpui-kit";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { props, spaces, panes, exec, home, checking, run, window as appWindow } from "herdr";
import { C, GENEVA, geneva, geneva10Width, views, viewsWidth, icon, iconAndName, framedGrow, growCorner, bevelButton, tildePath, closeOverlay, shared, setShared, perform, zoom, alert, popMenu, TOP_HIDDEN, effect, keyOf } from "./kit.js";
import { ScrollBar, SCROLL_BAR, followBars } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { zoomBack, windowRect, deskIconAt, openIcon, AIMED } from "./desk.js";
import { windowAt } from "./wm.js";
import { zoomRects } from "./zoomrects.js";
import { finderWindows, finderWindow, finderName, closeFinderWindow, isFinderWindow, moveFinderWindows, finderPlaced, placeFinderWindow } from "./finderwin.js";
import { when } from "./noteinfo.js";
import { openDocument } from "./simpletext.js";
import { openInBBEdit, opensInBBEdit } from "./bbedit.js";
import { playsIn } from "./audion.js";
import { showsIn, pictureIcon, openPicture } from "./pictureviewer.js";
import { readsIn, openPdf } from "./acrobat.js";

const TICK = "sosumi.files.tick";
const key = (name, what) => `sosumi.${name}.${what}`;

// least: how narrow a column can be dragged. Name's is Mac OS 9.0's (reference/infinite-mac/
// col-drag-narrowest.png: 112 px); the others' and `MOST` are ours, unmeasured.
const COLUMNS = [
  { key: "name", label: "Name", w: 262, least: 112 },
  { key: "date", label: "Date Modified", w: 178, least: 48 },
  { key: "size", label: "Size", w: 66, least: 36 },
];
const MOST = 800;
const LIST_WIDTH = COLUMNS.reduce((n, c) => n + c.w, 0);
const EDGE = 3; // px each side of a column's right edge that take hold of it (ours)
const ROW = 19; // 18 px and the white line under it
const ROWS = 14; // how many show until the window is sized (ours)
const HEAD = 21;
const FRAME = 13; // the window's left edge, and its right edge with the shadow
const LEFT = 6; // of which the left edge
// What of the window is not the list: across, its edges, the line and the scroll bar; down, the title bar
// (22), the strip that counts the items (21), the headings, the line and the scroll bar along the foot, and
// the bottom edge (7).
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + 21 + HEAD + 1 + SCROLL_BAR + 7 };
/** The whole window as it first opens, with its column and row of shadow. */
export const FILES_SIZE = { w: LIST_WIDTH + AROUND.w, h: ROWS * ROW + AROUND.h };
const LEAST = { w: AROUND.w + 180, h: AROUND.h + 3 * ROW }; // the smallest it can be made (ours)
const STEP = 16; // px: how far an arrow of the bar along the foot goes (ours)
const CHILD = 16; // px right and down of its parent's window that a folder's window first opens (measured)
const PER_FOLDER = 500;
const RELOAD = 10000; // a folder showing is read again this often, for what changed outside Herdr

// Lists a folder: its own path on a line, then how much room is left on its disk (in K, or an empty line
// where df does not say), then a line for each thing in it (when it was changed, in
// seconds; its size; what it is; its name), tabs between. A link is read as what it points to, or, if
// that is gone, as itself. On a Mac, after a line that is a tab alone, the Finder info of each thing that
// has any, as xattr prints it (the name and a colon, then the bytes in hex): its label is in the tenth.
// $1: the folder, or nothing for the home folder.
const LIST = `
cd -- "\${1:-$HOME}" 2>/dev/null || exit 3
pwd
df -Pk . 2>/dev/null | awk 'END { print $4 }'
set --
for f in * .[!.]* ..?*; do if [ -e "$f" ] || [ -L "$f" ]; then set -- "$@" "$f"; fi; done
[ $# -eq 0 ] && exit 0
case "$(uname)" in
  Darwin)
    stat -L -f '%m%t%z%t%HT%t%N' -- "$@" 2>/dev/null || stat -f '%m%t%z%t%HT%t%N' -- "$@"
    printf '\\t\\n'
    xattr -px com.apple.FinderInfo -- "$@" 2>/dev/null ;;
  *BSD) stat -L -f '%m%t%z%t%HT%t%N' -- "$@" 2>/dev/null || stat -f '%m%t%z%t%HT%t%N' -- "$@" ;;
  *)
    stat -L -c '%Y	%s	%F	%n' -- "$@" 2>/dev/null || stat -c '%Y	%s	%F	%n' -- "$@"
    if command -v getfattr >/dev/null 2>&1; then
      printf '\\t\\n'
      getfattr -n user.com.apple.FinderInfo -e hex -- "$@" 2>/dev/null |
        sed -n -e 's/^# file: \\(.*\\)$/\\1: /p' -e 's/^user\\.com\\.apple\\.FinderInfo=0x\\(.*\\)$/\\1/p' |
        sed -e '/^[0-9A-Fa-f]*$/ s/../& /g'
    fi ;;
esac
exit 0
`;

// What has been read, for every window and every copy of one.
const S = {
  lists: new Map(), // "machine\0folder" -> { at: when read, path: the folder's real path, entries: [...], error }
  loading: new Map(), // "machine\0folder" -> when its reading began
  tick: 0,
};
// What each window shows, by its name, for every copy of it.
const WIN = new Map();
function stateOf(name) {
  let w = WIN.get(name);
  if (w) return w;
  // What the Finder kept with a folder besides its window's place and size: how its list is sorted, which
  // triangles are open and how far it is scrolled ("sosumi.<its name>.view"). Until 25 Nov these were
  // forgotten when Herdr quit.
  const kept = shared(key(name, "view"));
  w = {
    open: new Set(Array.isArray(kept?.open) ? kept.open.filter((id) => typeof id === "string") : []), // folders whose triangles are open, "machine\0path"
    chosen: null, // the row picked: "machine\0path"; of several, the one picked last (Get Info is about it)
    picked: new Set(), // every row picked: `chosen` is always one of them
    anchor: null, // the row Shift and the arrows count from
    sort: COLUMNS.some((c) => c.key === kept?.sort) ? kept.sort : "name",
    reversed: kept?.reversed === true, // the order turned round, by the button over the scroll bar
    as: kept?.as === "icons" ? "icons" : "list", // how the folder is shown: View > as Icons, as List
    // A window of icons scrolls by px, down and across.
    down: new ScrollBar(`${name}-down`, { proportional: true, step: STEP }),
    over: new ScrollBar(`${name}-over`, { across: true, proportional: true, step: STEP }),
    // How far it was scrolled when last seen, to be gone back to once its list is read (render): { top, left }.
    scrolled: kept && (kept.top || kept.left) ? { top: Number(kept.top) || 0, left: Number(kept.left) || 0 } : null,
    cols: null, // each column's width, by its key, once any has been sized (colsOf)
    bar: new ScrollBar(`${name}-bar`, { proportional: true }),
    // The bar along the foot counts px: how far the list is moved to the left.
    across: new ScrollBar(`${name}-across`, { across: true, proportional: true, step: STEP }),
  };
  // (A window behind is in pieces, each a copy: all of them follow the bar.)
  const scrolled = () => {
    w.scrolled = null;
    keepView(name);
    told();
  };
  w.bar.onScroll = scrolled;
  w.across.onScroll = scrolled;
  w.down.onScroll = () => told();
  w.over.onScroll = () => told();
  WIN.set(name, w);
  return w;
}

/** Keeps how the window `name` shows its folder (stateOf), if that has changed. */
function keepView(name) {
  const w = WIN.get(name);
  if (!w) return;
  const view = { as: w.as, sort: w.sort, reversed: w.reversed, open: [...w.open], top: w.scrolled?.top ?? w.bar.top, left: w.scrolled?.left ?? w.across.top };
  const text = JSON.stringify(view);
  if (text === w.keptView) return;
  w.keptView = text;
  setShared(key(name, "view"), view);
}

/** A window's size now: as it was last sized, or as it first opens. */
function sizeNow(name) {
  const kept = shared(key(name, "size"));
  return { w: Math.max(LEAST.w, Math.round(kept?.w ?? FILES_SIZE.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? FILES_SIZE.h)) };
}

/**
 * The columns of the window `name` as wide as they are now: as they were last dragged
 * ("sosumi.<its name>.cols", by key), or as the Finder first had them.
 */
function colsOf(name) {
  const w = stateOf(name);
  const kept = w.cols ?? shared(key(name, "cols")) ?? {};
  return COLUMNS.map((c) => ({ ...c, w: Math.max(c.least, Math.min(MOST, Math.round(Number(kept[c.key]) || c.w))) }));
}

// A column's edge being dragged, for every copy of the mod: { win, col, x: where the pointer was pressed
// (real pixels), w: how wide the column was then }. The columns follow the pointer as it goes, with no
// outline, as in Mac OS 9.0 (reference/infinite-mac/col-drag.png); the widths are kept when it is let go.
let sizing = null;

function colMoved(e) {
  const g = sizing;
  if (!g) return;
  if (e.pressed_button !== "left") return colEnded();
  if (!e.position) return;
  const c = COLUMNS.find((c) => c.key === g.col);
  const w = stateOf(g.win);
  const wide = Math.max(c.least, Math.min(MOST, Math.round(g.w + (e.position.x - g.x) / zoom())));
  if (w.cols?.[g.col] === wide) return;
  w.cols = { ...Object.fromEntries(colsOf(g.win).map((c) => [c.key, c.w])), [g.col]: wide };
  told();
}

function colEnded() {
  const g = sizing;
  if (!g) return;
  sizing = null;
  const w = stateOf(g.win);
  if (w.cols) setShared(key(g.win, "cols"), w.cols);
  told();
}

// The picture on the button that turns the order round, as rows of [x, colour] runs from the button's
// top left (reference/infinite-mac/sorted-by-date.png and sorted-by-date-reversed.png): four bars, each
// two px longer than the one above, a paler line under each but the last; turned round, the longest is
// on top. Pressed, every colour is halved (sort-button-pressed.png, where the pointer hides part).
const SORT_BARS = [
  [[7, "#444444"], [8, "#555555"]],
  [[7, "#bbbbbb"], [8, "#bbbbbb"]],
  [[6, "#444444"], [7, "#222222"], [8, "#222222"], [9, "#000000"]],
  [[6, "#bbbbbb"], [7, "#bbbbbb"], [8, "#bbbbbb"], [9, "#bbbbbb"]],
  [[5, "#444444"], [6, "#222222"], [7, "#111111"], [8, "#111111"], [9, "#111111"], [10, "#000000"]],
  [[5, "#bbbbbb"], [6, "#bbbbbb"], [7, "#bbbbbb"], [8, "#bbbbbb"], [9, "#bbbbbb"], [10, "#bbbbbb"]],
  [[4, "#444444"], [5, "#222222"], [6, "#111111"], [7, "#111111"], [8, "#111111"], [9, "#111111"], [10, "#111111"], [11, "#000000"]],
];
const halved = (c) => `#${[1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) >> 1).toString(16).padStart(2, "0")).join("")}`;
export function sortBars(reversed, down) {
  // Turned round, the bars change places and the pale lines stay between them.
  const bars = [0, 2, 4, 6].map((i) => SORT_BARS[i]);
  const order = reversed ? [bars[3], SORT_BARS[5], bars[2], SORT_BARS[3], bars[1], SORT_BARS[1], bars[0]] : SORT_BARS;
  return order.flatMap((runs, y) => runs.map(([x, c]) => div().absolute().left(x).top(6 + y).w(1).h(1).bg(down ? halved(c) : c)));
}
let cornerDown = null; // the window whose sort button is held down

/**
 * The folder a disk's window shows for the machine `on`, always the same one: Macintosh HD is this computer's
 * disk itself, from the top ("/"), and another machine's disk is its home folder there (""), as a server's
 * volume was what its owner shared. (Until 24 Nov a disk showed the folder of the shown space, and so changed
 * with the tab: Andrew asked for something stable. The folders being worked in stand on the desktop
 * themselves: desk.js.)
 */
const diskRoot = (on) => (on ? "" : "/");
/** The folder the window `win` ({ on, path }) shows: its own, or for a disk's that disk's. */
const rootOf = (win) => win.path ?? diskRoot(win.on);

const k = (on, path) => `${on}\u0000${path}`;
const base = (path) => path.replace(/\/+$/, "").split("/").pop() || "/";

function told() {
  S.tick += 1;
  setShared(TICK, S.tick);
}

// For the Finder's menus (menubar.js), which are about its front window (`name`): Sort List in View, and
// Open and Close Window in File.
/** What a list can be sorted by, as the Finder's View menu named each. */
export const SORTS = COLUMNS.map((c) => ({ key: c.key, label: `by ${c.label}` }));
/** What the window `name` is sorted by now. */
export const sortNow = (name) => stateOf(name).sort;
/** Sorts it by the column `by`, as a click on that column's heading does. */
export function sortBy(name, by) {
  const w = stateOf(name);
  if (!COLUMNS.some((c) => c.key === by) || w.sort === by) return;
  w.sort = by;
  keepView(name);
  told();
}
/** How the window `name` shows its folder: "list" or "icons" (View > as List, as Icons). */
export const viewNow = (name) => stateOf(name).as;
/** Shows it that way. */
export function viewAs(name, as) {
  const w = stateOf(name);
  if ((as !== "icons" && as !== "list") || w.as === as) return;
  endEdit(name, true);
  w.as = as;
  keepView(name);
  told();
}

// ---- As icons ----
//
// View > as Icons: what is in the folder as 32 px icons, each with its name under it, on the Finder's grid
// (128 px across, 64 down: folder.js, measured), in rows as wide as the window, in the order the list is
// sorted by: as a Finder window "kept arranged". Ours, and less than the Finder's: an icon cannot be put
// anywhere else, there are no labels' tints at this size, a name is not changed here, and a thing dragged
// only types its path into a terminal. A folder is Mac OS 9's (hatched while its window is open); a file
// wears the System file's plain document (icl8 -4000, reference/system-icl8-icons-2x.png).
const GRID = { w: 128, h: 64, top: 9 }; // top: from a cell's top to its icon (ours, as folder.js)
const ICON = 32;
// What of a window of icons is not its contents: a list's, less the headings.
const AROUND_ICONS = { w: AROUND.w, h: AROUND.h - HEAD };

/** The icons of the window `name`: { items: [{ ...entry, path, x, y }] (each icon's square, in what the window holds), across, room, holds }. */
function iconsOf(name) {
  const win = finderWindow(name);
  const w = stateOf(name);
  const whole = sizeNow(name);
  const room = { w: whole.w - AROUND_ICONS.w, h: whole.h - AROUND_ICONS.h };
  const across = Math.max(1, Math.floor(room.w / GRID.w));
  const list = win ? S.lists.get(k(win.on, rootOf(win))) : null;
  const by = ORDER[w.sort] ?? ORDER.name;
  const items = [...(list?.entries ?? [])]
    .sort(w.reversed ? (a, b) => by(b, a) : by)
    .map((e, i) => ({ ...e, path: `${list.path.replace(/\/+$/, "")}/${e.name}`, x: (i % across) * GRID.w + (GRID.w - ICON) / 2, y: Math.floor(i / across) * GRID.h + GRID.top }));
  const n = items.length;
  return { items, across, room, holds: { w: Math.max(1, Math.min(n, across)) * GRID.w, h: Math.max(1, Math.ceil(n / across)) * GRID.h } };
}

// A name as long as fits under an icon without running into its neighbours', shortened in the middle.
function shortName(name) {
  const room = GRID.w - 10;
  if (geneva10Width(name) <= room) return name;
  for (let n = name.length - 1; n > 2; n--) {
    const head = Math.ceil(n / 2);
    const short = `${name.slice(0, head)}…${name.slice(name.length - (n - head))}`;
    if (geneva10Width(short) <= room) return short;
  }
  return `${name.slice(0, 2)}…`;
}

// A path as the hex of its UTF-8 bytes: a command to the mod carries only its name, and the path goes in it.
const hexOf = (path) => encodeURIComponent(path).replace(/%([0-9A-F]{2})|([^%])/g, (_m, h, c) => (h ? h.toLowerCase() : c.charCodeAt(0).toString(16).padStart(2, "0")));

// A file opened: a sound on this computer goes to Audion, which plays it; a picture to PictureViewer, as
// Mac OS 9 sent it (pictureviewer.js); code (by the end of its name: bbedit.js) to BBEdit; anything else
// to SimpleText. A PDF goes to Acrobat Reader (acrobat.js).
function openFile(path, on, name) {
  if (!on && playsIn(name)) run(`sosumi.audion-open-${hexOf(path)}`);
  else if (showsIn(name)) void openPicture(path, on, name).catch((e) => console.log(`sosumi pictureviewer: ${e}`));
  else if (readsIn(name)) void openPdf(path, on, name).catch((e) => console.log(`sosumi acrobat: ${e}`));
  else if (opensInBBEdit(name)) openInBBEdit(path, on, name);
  else openDocument(path, on, name);
}

/**
 * Where the 16 px icon of the row for `path` is on the screen, in the window `name`, in the units Herdr's
 * zoom multiplies: where the zoom rectangles of that folder's window start from and go back to. Nothing if
 * the window is rolled up or the row does not show.
 */
function iconRect(name, path) {
  const win = finderWindow(name);
  const at = shared(key(name, "at"));
  if (!win || !at || shared(key(name, "collapsed")) === true) return null;
  const w = stateOf(name);
  if (w.as === "icons") {
    const { items, room } = iconsOf(name);
    const it = items.find((it) => it.path === path);
    if (!it) return null;
    const x = it.x - w.over.top;
    const y = it.y - w.down.top;
    if (x < 0 || x + ICON > room.w || y < 0 || y + ICON > room.h) return null;
    const z = zoom();
    return { x: at.x / z + LEFT + x, y: at.y / z + 22 + 21 + y, w: ICON, h: ICON };
  }
  const rows = rowsOf(win.on, rootOf(win), 0, w);
  const i = rows.findIndex((r) => r.path === path);
  if (i < 0) return null;
  const whole = sizeNow(name);
  const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
  const x = 22 + 24 * rows[i].depth - w.across.top;
  const y = (i - w.bar.top) * ROW + 1;
  if (x < 0 || x + 16 > room.w || y < 0 || y + 16 > room.h) return null;
  const z = zoom();
  return { x: at.x / z + LEFT + x, y: at.y / z + 22 + 21 + HEAD + y, w: 16, h: 16 };
}

/**
 * Opens the folder `path` on the machine `on` in a window of its own, as a double-click on it does; one
 * open already comes forward. from: the window it is opened from, whose row the outlines grow from.
 */
function openFolder(on, path, title, from) {
  const act = { finder: { on, path, title } };
  const name = finderName(on, path);
  // Never opened before, its window stands a little right and down of the one it is opened from, as in Mac
  // OS 9.0 (25 Nov: Developer and Games, neither ever moved, both opened 16 px off Infinite HD's corner, one
  // exactly over the other), if that leaves it on the screen.
  const parent = from ? shared(key(from, "at")) : null;
  if (!finderWindow(name) && !finderPlaced(name) && parent) {
    const z = zoom();
    const view = window.viewport_size();
    const at = { x: parent.x + CHILD * z, y: parent.y + CHILD * z };
    if (at.x < view.width - 120 * z && at.y < view.height - 120 * z) placeFinderWindow(name, at);
  }
  const rect = finderWindow(name) ? null : iconRect(from, path);
  if (!rect) return perform(act);
  zoomRects(rect, windowRect(name, FILES_SIZE), act);
}

/**
 * Closes the window `name`, as its close box does. A disk's shrinks back to its disk on the desktop, and
 * so does a folder's whose icon stands there; any other folder's to its icon in a window that shows it, if
 * one does.
 */
export function closeWindow(name) {
  const win = finderWindow(name);
  if (!win) return;
  // (A folder that stands on the desktop, being worked in, shrinks back to its icon there too.)
  if (zoomBack(name) || win.path === null) {
  } else {
    for (const other of finderWindows()) {
      const rect = other.name !== name && other.on === win.on ? iconRect(other.name, win.path) : null;
      if (!rect) continue;
      zoomRects(windowRect(name, FILES_SIZE), rect, null, true);
      break;
    }
  }
  closeFinderWindow(name);
}

// The rows `ids` are what is chosen in the window's state `w`, and no others; `lead` (the last, if not given) is the one picked last.
function pick(w, ids, lead = ids[ids.length - 1] ?? null) {
  w.picked = new Set(ids);
  w.chosen = lead;
}

/** Is a row chosen in the window `name`? */
export const hasChosen = (name) => stateOf(name).chosen !== null;
/** Opens the rows chosen there, as a double-click on each does: a folder in its own window, a file in SimpleText. */
export function openChosen(name) {
  for (const chosen of stateOf(name).picked) {
    const [on, path] = chosen.split("\u0000");
    for (const [id, list] of S.lists) {
      if (!id.startsWith(`${on}\u0000`)) continue;
      const e = list.entries?.find((e) => `${list.path.replace(/\/+$/, "")}/${e.name}` === path);
      if (!e) continue;
      if (e.dir) openFolder(on, path, e.name, name);
      else openFile(path, on, e.name);
      break;
    }
  }
}

/**
 * The pop-up menu of a window's title, Command-clicked: the folder it shows, then each folder that one is
 * in, up to the disk; choosing one opens its window (seen in Mac OS 9.0, 25 Nov: "Games", "Infinite HD",
 * each with its small icon, which ours have not). It is the way up from a folder.
 * win: { on, path }; real: the folder's real path as its list gave it, if read.
 */
function pathMenu(win, real, e) {
  const on = win.on;
  const path = (real ?? win.path ?? diskRoot(on) ?? "").replace(/\/+$/, "") || "/";
  if (!path.startsWith("/")) return;
  const disk = (p) => (on ? { label: p, act: { finder: { on, path: p, title: p } } } : { label: "Macintosh HD", act: { finder: { on, path: null, title: "Macintosh HD" } } });
  const items = [];
  for (let p = path; ; p = parentOf(p)) {
    items.push(p === "/" ? { ...disk(p), shortcut: null } : { label: base(p), shortcut: null, act: { finder: { on, path: p, title: base(p) } } });
    if (p === "/") break;
  }
  popMenu(items, e);
}

/**
 * A press on the window `name` while it was behind (main.js), which has brought it forward: what is under
 * the pointer is chosen by the same press, as in Mac OS 9.0 (25 Nov: one click on Publishing in Infinite
 * HD, behind Developer, and the window was in front with Publishing chosen). On the bare list, nothing is.
 */
export function pressedBehind(name, e) {
  const g = placeOf(name);
  if (!g || !e?.position || !finderWindow(name)) return;
  const z = zoom();
  const q = { x: e.position.x / z, y: e.position.y / z };
  const w = stateOf(name);
  let r = null;
  if (w.as === "icons") {
    // Its contents begin where a list's headings would: the icon whose square, or whose name's line, is under the pointer.
    const { items, room } = iconsOf(name);
    const x = q.x - g.list.x + w.over.top;
    const y = q.y - (g.list.y - HEAD) + w.down.top;
    if (x - w.over.top < 0 || x - w.over.top >= room.w || y - w.down.top < 0 || y - w.down.top >= room.h) return;
    r = items.find((it) => (x >= it.x && x < it.x + ICON && y >= it.y && y < it.y + ICON) || (Math.abs(x - (it.x + ICON / 2)) < GRID.w / 2 - 4 && y >= it.y + ICON && y < it.y + ICON + 13)) ?? null;
  } else {
    const l = g.list;
    if (q.x < l.x || q.x >= l.x + l.w || q.y < l.y || q.y >= l.y + l.h) return;
    r = rowAt(name, q);
  }
  const id = r ? k(finderWindow(name).on, r.path) : null;
  // (One of several chosen rows pressed: they all stay chosen, as by a click on it.)
  if (id === null ? w.chosen === null : w.picked.has(id)) return;
  endEdit(name, true);
  pick(w, id === null ? [] : [id]);
  w.anchor = id;
  told();
}

// Folders the drawing found it had no list of: read a moment later, outside the drawing (filesTurn).
const wanted = new Set();
const want = (on, folder) => wanted.add(k(on, folder));

/** A folder's real path, as its list gave it: what a disk's window shows is kept as it was asked for ("" is a machine's home). */
const realOf = (on, folder) => S.lists.get(k(on, folder))?.path ?? folder;
const parentOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";

/** Every list that is of the folder `path` on `on` is read again. */
function refresh(on, path) {
  for (const [id, list] of S.lists) {
    const [where, folder] = id.split("\u0000");
    if (where === on && (list.path === path || folder === path)) wanted.add(id);
  }
}

// What is to be done to files, asked for where nothing can wait for it (a press, a key): done a moment
// later by the menu bar's copy of the mod, which is always there (filesTurn).
const jobs = [];

const say = (message) => alert({ sign: "stop", message, ok: "OK", cancel: false });

// ---- Labels ----

/**
 * Mac OS 9's labels, in its menu's order. n: what the Finder kept for each in a file's Finder info, and
 * macOS still does (so 7 comes first). The names are Mac OS 9's defaults and the colours the classic ones
 * FROM MEMORY, which agree with the recording's Labels preferences (tools/label_icons.py tints by them).
 */
export const LABELS = [
  { n: 0, name: "None", color: null },
  { n: 7, name: "Essential", color: "#ff6402" },
  { n: 6, name: "Hot", color: "#dd0806" },
  { n: 5, name: "In Progress", color: "#f20884" },
  { n: 4, name: "Cool", color: "#02abea" },
  { n: 3, name: "Personal", color: "#0000d4" },
  { n: 2, name: "Project 1", color: "#006411" },
  { n: 1, name: "Project 2", color: "#562c05" },
];

// The labels in a listing (LIST): after the line that is a tab alone, a name and a colon, then its Finder
// info as hex bytes, of which the tenth holds the label in bits 1 to 3.
function labelsIn(lines) {
  const out = new Map();
  const from = lines.indexOf("\t");
  if (from < 0) return out;
  let name = null;
  for (const line of lines.slice(from + 1)) {
    if (/^([0-9A-Fa-f]{2} )+$/.test(line)) {
      if (name !== null) out.set(name, (parseInt(line.split(" ")[9] ?? "0", 16) >> 1) & 7);
      name = null;
    } else if (line.endsWith(": ")) name = line.slice(0, -2);
  }
  return out;
}

// Gives $1 the label $2 (0: none), leaving the rest of its Finder info as it is; info that is then all
// noughts is taken off. Leaves with 5 where there is nothing to keep it with.
//
// On a Mac the Finder info is the file's own (com.apple.FinderInfo), and the real Finder shows the label.
// Linux has no Finder info, but its disks keep attributes of a person's own: the same 32 bytes go in
// "user.com.apple.FinderInfo" (by getfattr and setfattr, of the attr package), which is the name a Mac's
// attribute has when rsync -X brings a file across. Ours: nothing else on Linux reads it.
const LABEL = `
mac=no
[ "$(uname)" = Darwin ] && mac=yes
if [ $mac = yes ]; then
  command -v xattr >/dev/null 2>&1 || exit 5
  h=$(xattr -px com.apple.FinderInfo -- "$1" 2>/dev/null | tr -d ' \\n')
else
  command -v setfattr >/dev/null 2>&1 && command -v getfattr >/dev/null 2>&1 || exit 5
  h=$(getfattr -n user.com.apple.FinderInfo -e hex -- "$1" 2>/dev/null | sed -n 's/^user\\.com\\.apple\\.FinderInfo=0x//p')
fi
[ \${#h} -eq 64 ] || h=0000000000000000000000000000000000000000000000000000000000000000
b=$(( 0x$(printf %s "$h" | cut -c19-20) ))
b=$(( (b & 241) | ($2 << 1) ))
n=$(printf '%s%02X%s' "$(printf %s "$h" | cut -c1-18)" "$b" "$(printf %s "$h" | cut -c21-64)")
if [ "$n" = 0000000000000000000000000000000000000000000000000000000000000000 ]; then
  if [ $mac = yes ]; then xattr -d com.apple.FinderInfo -- "$1" 2>/dev/null; else setfattr -x user.com.apple.FinderInfo -- "$1" 2>/dev/null; fi
  exit 0
fi
if [ $mac = yes ]; then xattr -wx com.apple.FinderInfo "$n" -- "$1"; else setfattr -n user.com.apple.FinderInfo -v "0x$n" -- "$1"; fi
`;

// The row chosen in the window `name`, as rowsOf gives it, or nothing.
function chosenRow(name) {
  const win = finderWindow(name);
  const w = stateOf(name);
  if (!win || w.chosen === null) return null;
  return rowsOf(win.on, rootOf(win), 0, w).find((r) => k(win.on, r.path) === w.chosen) ?? null;
}

/** What is chosen in the window `name`, for Get Info: { on, path, name, dir, label, kept: it may not be moved or renamed }, or null. */
export function chosenFile(name) {
  const win = finderWindow(name);
  const r = chosenRow(name);
  return win && r ? { on: win.on ?? "", path: r.path, name: r.name, dir: r.dir === true, label: r.label ?? 0, kept: Boolean(keptWhere(win.on, r.path)) } : null;
}

/** Gives the thing at `path` on the machine `on` the label `n` (Get Info's pop-up): as labelChosen, for what need not be chosen. `then(n)` hears that it was done. */
export function labelPath(on, path, name, n, then) {
  if (!LABELS.some((l) => l.n === n)) return;
  jobs.push(async () => {
    let code = -1;
    try {
      code = (await exec("sh", ["-c", LABEL, "sh", path, String(n)], { on: on || null, timeout: 15000 })).code;
    } catch (e) {}
    if (code === 5) return say("Labels are kept with the file, as its Finder information, and this computer has nothing to write that with (on Linux, setfattr and getfattr: the attr package).");
    if (code !== 0) return say(`The label of “${name}” could not be changed.`);
    for (const list of S.lists.values()) for (const e of list.entries) if (`${list.path.replace(/\/+$/, "")}/${e.name}` === path) e.label = n;
    refresh(on, parentOf(path));
    then?.(n);
    told();
  });
}

/** The label of what is chosen in the window `name` (0: none), or null with nothing chosen. */
export const chosenLabel = (name) => chosenRow(name)?.label ?? null;

/** Gives every row chosen in the window `name` the label `n`, as File > Label does. */
export function labelChosen(name, n) {
  const win = finderWindow(name);
  const w = stateOf(name);
  if (!win) return;
  for (const r of rowsOf(win.on, rootOf(win), 0, w)) if (w.picked.has(k(win.on, r.path)) && r.label !== n) labelPath(win.on, r.path, r.name, n);
}

/** The Label menu, as File and the contextual menu have it: None, a line, the seven; the one `now` checked. */
export const labelItems = (now) => LABELS.flatMap((l) => [{ label: l.name, checked: l.n === now, shortcut: null, ...(l.color ? { swatch: l.color } : {}), act: { run: [`sosumi.files-label-${l.n}`] } }, ...(l.n === 0 ? [{ sep: true }] : [])]);

// ---- Moving and renaming ----

// Moves $1 to $2, unless something is at $2 already (leaves with 4), which is never replaced (mv is told
// so too, for something that comes to be there between the looking and the moving). $3 "same": $2 is $1 in
// other capitals, which on a Mac's disk is the same file, and is not looked for. Leaves with 6 where $2
// would be on another volume than $1: there mv copies and then deletes, which half done leaves two halves,
// and nothing here copies.
const MOVE = `
if [ "$3" != same ]; then { [ -e "$2" ] || [ -L "$2" ]; } && exit 4; fi
a=$(df -P -- "$1" 2>/dev/null | awk 'END { print $1 }')
b=$(df -P -- "$(dirname -- "$2")" 2>/dev/null | awk 'END { print $1 }')
[ -n "$a" ] && [ "$a" = "$b" ] || exit 6
mv -n -- "$1" "$2"
`;

// ---- What is left where it is ----
//
// The Finder here works on real files, so what would hurt to move or rename by a slip is not moved or
// renamed at all (Andrew, 24 Nov: "real and useful but not a minefield"). Nothing in this file deletes,
// copies or replaces anything; the one thing it does to a disk besides a label is the mv above. Left where
// they are, and under the names they have:
// - the disk's own top level, and what the system keeps: all that is in "/", and all of /System and /Library;
//   the programs in /Applications;
//   on Linux, all of /usr, /etc, /boot, /var, /opt and /nix;
// - the home folder, and every folder it is inside (/Users, /home);
// - in the home folder, the folders macOS and its programs look for by name (HOME_KEPT), everything whose
//   name begins with a dot (.ssh, .config, .zshrc), and all of its Library;
// - a folder a terminal is in now, and every folder that one is inside: its shell or its agent would be
//   left standing on nothing. (Mac OS 9 too refused to move what was in use.)
// What is inside any of these, and not itself one, can be moved and renamed as anything else can.
const HOME_KEPT = new Set(["Applications", "Desktop", "Documents", "Downloads", "Library", "Movies", "Music", "Pictures", "Public"]);
let inUse = []; // [{ on, cwd }]: where every terminal is, as last drawn (what Herdr says of them is current only in the drawing)
function noteInUse() {
  const where = new Map(); // tab -> its machine
  for (const sp of spaces()) for (const t of sp.tabs ?? []) where.set(t.id, sp.machine ?? "");
  inUse = panes()
    .filter((p) => p.cwd)
    .map((p) => ({ on: where.get(p.tab) ?? "", cwd: p.cwd.replace(/\/+$/, "") || "/" }));
}
/** The home folder on the machine `on`, if it is known: this computer's, or another's as its disk's window read it. */
const homeOf = (on) => ((on ? S.lists.get(k(on, ""))?.path : home()) ?? "").replace(/\/+$/, "") || null;
const within = (path, folder) => path === folder || path.startsWith(folder === "/" ? "/" : `${folder}/`);

/**
 * Why `path` on the machine `on` is not to be moved or renamed, as words for an alert; null if it may be.
 * what: "moved" or "renamed".
 */
function keptWhere(on, path, what = "moved") {
  const p = path.replace(/\/+$/, "") || "/";
  const name = base(p);
  const h = homeOf(on);
  if (h && p === h) return `“${name}” cannot be ${what}, because it is your home folder: everything on this ${on ? "machine" : "Mac"} that is yours is found by its name.`;
  if (h && within(h, p)) return `“${name}” cannot be ${what}, because your home folder is inside it.`;
  if (p === "/" || parentOf(p) === "/" || within(p, "/System") || within(p, "/Library") || parentOf(p) === "/Applications" || ["/usr", "/etc", "/boot", "/var", "/opt", "/nix"].some((d) => within(p, d))) return `“${name}” cannot be ${what}, because the system needs it where it is, under that name.`;
  if (h && parentOf(p) === h && (HOME_KEPT.has(name) || name.startsWith("."))) return `“${name}” cannot be ${what}, because ${name.startsWith(".") ? "programs keep their settings in it and" : "macOS and your programs"} look for it in your home folder under that name.`;
  if (h && within(p, `${h}/Library`)) return `“${name}” cannot be ${what}, because it is in your Library, where programs keep what they need.`;
  if (inUse.some((t) => t.on === on && within(t.cwd, p))) return `“${name}” cannot be ${what}, because it is in use: a terminal is working in it. Close that terminal, or move it to another folder, and try again.`;
  return null;
}

// `from` on `on` is now `to`: what is kept by its path follows it. A folder's window, and the windows of
// what is in it, become windows of where they now are (finderwin.js), each with what it showed; open
// triangles and chosen rows are of the new paths; what was read of the old ones is let go.
function followed(on, from, to) {
  for (const [was, now] of moveFinderWindows(on, from, to)) {
    const w = WIN.get(was);
    if (!w) continue;
    WIN.delete(was);
    WIN.set(now, w);
  }
  const moved = (id) => {
    const [where, path] = id.split("\u0000");
    if (where !== on || (path !== from && !path.startsWith(`${from}/`))) return id;
    return k(on, to + path.slice(from.length));
  };
  for (const w of WIN.values()) {
    w.open = new Set([...w.open].map(moved));
    if (w.chosen !== null) w.chosen = moved(w.chosen);
    w.picked = new Set([...w.picked].map(moved));
    if (w.anchor !== null) w.anchor = moved(w.anchor);
  }
  for (const name of WIN.keys()) keepView(name);
  for (const id of [...S.lists.keys()]) if (moved(id) !== id) S.lists.delete(id);
}

// The last move or rename that was done, to be undone: { on, from, to, what }. Mac OS 9's Finder had no
// Undo for these; ours has (Andrew, 24 Nov: "an anachronistic Undo is a good idea"), because a file let go
// on the folder in the next row is moved into it with no question. One step, and no redo: undone, or
// overtaken by the next move, it is forgotten. It is not kept when Herdr quits.
let last = null;
/** What Edit > Undo would undo in the Finder: "Move" or "Rename", and the thing's name now; null with nothing to undo. */
export const undoable = () => (last ? { what: last.what === "rename" ? "Rename" : "Move", name: base(last.to) } : null);
/** Undoes the last move or rename: the thing goes back where it was, under the name it had, by the same rules as any move. */
export function undoLast() {
  const u = last;
  if (!u) return;
  moveItem(u.on, u.to, parentOf(u.from), base(u.from), u.what, true);
}

// Moves or renames: `from` on the machine `on` becomes `name` in `folder`. what: "move" or "rename", for the
// words of what goes wrong. undo: it is the last one being undone, and is not itself to be undone.
function moveItem(on, from, folder, name, what, undo = false) {
  const to = `${folder.replace(/\/+$/, "")}/${name}`;
  if (to === from) return;
  const why = keptWhere(on, from, what === "rename" ? "renamed" : "moved");
  if (why) return void say(why);
  jobs.push(async () => {
    let r = { code: -1, stderr: "" };
    try {
      r = await exec("sh", ["-c", MOVE, "sh", from, to, to.toLowerCase() === from.toLowerCase() ? "same" : ""], { on: on || null, timeout: 15000 });
    } catch (e) {}
    // (That a name was "already taken" is Mac OS 9's wording FROM MEMORY. The other's first sentence is Mac OS 9's
    // (reference/infinite-mac/alert-name-exists.png); it went on "Do you want to replace it with the one you’re
    // moving?", with Cancel and OK, where this never replaces.)
    if (r.code === 6) return say(`“${base(from)}” cannot be moved to another disk from here: nothing here copies, and a move between disks is a copy.`);
    if (r.code === 4) return say(what === "rename" ? `The name “${name}” is already taken. Please use a different name.` : `An item named “${name}” already exists in this location. “${base(from)}” was not moved.`);
    if (r.code !== 0) return say(`“${base(from)}” could not be ${what === "rename" ? "renamed" : "moved"}${r.stderr?.trim() ? `: ${r.stderr.trim().split("\n")[0].slice(0, 200)}` : "."}`);
    if (what !== "rename") effect("dtdr");
    last = undo ? null : { on, from, to, what };
    followed(on, from, to);
    refresh(on, parentOf(from));
    refresh(on, folder.replace(/\/+$/, "") || "/");
    told();
  });
}

// ---- A name in its box ----

// ms from a click on a name to its box: a second click sooner is a double-click. Mac OS 9.0.4 at its
// middle Double-Click Speed: no box 0.7 s after the click, the box at 1.05 s (reference/mac-os-9/list-keys-and-rename.png).
const NAME_WAIT = 900;

/** Puts away the box a name is being changed in, in the window `name`; keep: the thing takes the name in it, as Return gives it. */
function endEdit(name, keep) {
  const w = stateOf(name);
  w.due = null;
  const ed = w.edit;
  if (!ed) return;
  w.edit = null;
  w.ended = Date.now(); // the Return that ended it is not then heard as one that begins it (keyed)
  const text = ed.text.trim();
  if (keep && text && text !== ed.name) {
    if (text.includes("/")) say(`The name “${text}” cannot be used: a name cannot have a slash in it.`);
    else moveItem(ed.on, ed.path, parentOf(ed.path), text, "rename");
  }
  told();
}

// ---- A row dragged ----

// Timed in Mac OS 9.0 in Infinite Mac at the default delay, to about 40 ms (reference/infinite-mac/spring-*.png):
// the folder went off about 1.25 s after the pointer came over it, on, off and on again some 70, 100 and 100 ms
// apart, and the window began to open then.
const SPRING = 1500; // ms held over a folder before it springs open
const BLINK = 90; // ms: it blinks off twice, this long each time and between, just before it does
const SLOP = 4; // px the pointer moves before a press is a drag

// The drag, for every copy of the mod: press: a row pressed, which may become one; drag: the row being
// dragged, { on, path, name, dir }; over: what it is over that it could be let go on (targetAt), with
// `since` it came over it; at: where the pointer last was, in real pixels; sprung: the windows that have
// sprung open under it, the last one last: { name, was: its place before, rect: where it is, real pixels }.
const D = { press: null, drag: null, over: null, at: null, sprung: [] };

/** Is the row `id` what a dragged thing is over, drawn as a chosen one (and not while it blinks off)? */
const aimedRow = (name, id) => D.over?.win === name && D.over.row === id && !D.over.off;
/** Is the window `name` itself, and not a row in it, what a dragged thing is over? */
const aimedWindow = (name) => D.over?.win === name && D.over.whole === true;

// Where the window `name` and its list are on the screen, in the units Herdr's zoom multiplies.
function placeOf(name) {
  const at = shared(key(name, "at"));
  if (!at) return null;
  const z = zoom();
  const whole = sizeNow(name);
  return { x: at.x / z, y: at.y / z, w: whole.w, h: whole.h, list: { x: at.x / z + LEFT, y: at.y / z + 22 + 21 + HEAD, w: whole.w - AROUND.w, h: whole.h - AROUND.h } };
}

// The row at `q` (those units) in the window `name`, or nothing.
function rowAt(name, q) {
  const win = finderWindow(name);
  const g = placeOf(name);
  if (!win || !g || shared(key(name, "collapsed")) === true || stateOf(name).as === "icons") return null;
  const l = g.list;
  if (q.x < l.x || q.x >= l.x + l.w || q.y < l.y || q.y >= l.y + l.h) return null;
  const w = stateOf(name);
  return rowsOf(win.on, rootOf(win), 0, w)[Math.floor((q.y - l.y) / ROW) + w.bar.top] ?? null;
}

/**
 * What the dragged thing `d` would be put in if let go at `p` (real pixels): a folder's row in a Finder
 * window; else that window's own folder; else a folder or a disk on the desktop (a disk being the folder
 * its window shows). { on, folder, key, and: win and row or whole (in a window), desk (an icon's key);
 * springs: it can spring open, as the window `opens`; bad: true if it is on another disk }. Nothing where
 * there is nowhere to put it, or where it is already: its own folder, itself, or something inside it.
 */
function targetAt(p, d) {
  const z = zoom();
  const name = windowAt(p);
  let t = null;
  if (name === null) {
    const it = deskIconAt(p);
    const f = it?.act?.finder;
    if (f) t = { on: f.on, folder: f.path ?? realOf(f.on, diskRoot(f.on)), desk: it.key, springs: true, opens: it.window, key: `desk:${it.key}` };
  } else if (isFinderWindow(name)) {
    const win = finderWindow(name);
    if (!win) return null;
    const r = rowAt(name, { x: p.x / z, y: p.y / z });
    if (r?.dir && r.path !== d.path) t = { on: win.on, folder: r.path, title: r.name, win: name, row: k(win.on, r.path), springs: true, opens: finderName(win.on, r.path), key: `row:${name}:${r.path}` };
    else t = { on: win.on, folder: realOf(win.on, rootOf(win)), win: name, whole: true, key: `win:${name}` };
  }
  if (!t || !t.folder) return null;
  if (t.on !== d.on) return { ...t, bad: true };
  if (t.folder === parentOf(d.path) || t.folder === d.path || t.folder.startsWith(`${d.path}/`)) return null;
  return t;
}

// A window that sprang open shuts again, and its place is as it was before it sprang open under the pointer.
function unspring(s) {
  closeWindow(s.name);
  setShared(key(s.name, "at"), s.was);
}

// The pointer is at `p`, with a row dragged: what it is over is found, and a window that sprang open and
// has been left shuts.
function aim(p) {
  D.at = p;
  while (D.sprung.length) {
    const s = D.sprung[D.sprung.length - 1];
    const r = s.rect;
    if (p.x >= r.x - 4 && p.x < r.x + r.w + 4 && p.y >= r.y - 4 && p.y < r.y + r.h + 4) break;
    D.sprung.pop();
    unspring(s);
  }
  const t = targetAt(p, D.drag);
  const over = t && !t.bad ? t : null;
  if ((over?.key ?? null) === (D.over?.key ?? null)) return;
  D.over = over ? { ...over, since: Date.now(), off: false, sprung: false } : null;
  setShared(AIMED, over?.desk ?? null);
  told();
}

// The drag is over, wherever it ended: nothing is aimed at, and what sprang open shuts (dragEnded has taken
// out the window the thing was let go in).
function dragOver() {
  D.press = null;
  if (!D.drag) return;
  D.drag = null;
  D.over = null;
  while (D.sprung.length) unspring(D.sprung.pop());
  setShared(AIMED, null);
  told();
}

/** The pointer has moved, anywhere in Herdr's window (`e`): a pressed row becomes a dragged one, and a dragged one aims. */
function dragMoved(e) {
  if (!D.press && !D.drag) return;
  // The button was let go where it could not be heard.
  if (e.pressed_button !== "left") return dragOver();
  const p = e.position;
  if (!p) return;
  if (!D.drag) {
    const z = zoom();
    if (Math.hypot(p.x - D.press.x, p.y - D.press.y) < SLOP * z) return;
    D.drag = D.press;
    D.press = null;
    // A name that was clicked is not then put in its box.
    for (const w of WIN.values()) w.due = null;
  }
  aim(p);
}

/** The button has been let go, anywhere in Herdr's window: a dragged row is moved to what it was let go on. */
function dragEnded(e) {
  const d = D.drag;
  const t = d && e.position ? targetAt(e.position, d) : null;
  // Let go in a window that sprang open, the thing goes there and that window stays, where it sprang.
  if (t && !t.bad) D.sprung = D.sprung.filter((s) => s.name !== t.win);
  dragOver();
  if (!t) return;
  if (t.bad) return void say(`“${d.name}” cannot be moved to another disk from here: nothing here copies from one machine to another.`);
  moveItem(d.on, d.path, t.folder, d.name, "move");
}

// Spring-loaded folders, a few times a second (filesTurn): a folder the dragged thing has been held over
// blinks, and then springs open in a window under the pointer, growing from its row or its icon.
function springTurn() {
  const o = D.over;
  if (!D.drag || !o?.springs || o.sprung || !D.at) return;
  const held = Date.now() - o.since;
  const left = SPRING - held;
  const off = left <= 4 * BLINK && left > 0 && Math.floor(left / BLINK) % 2 === 1;
  if (off !== o.off) {
    o.off = off;
    if (o.desk) setShared(AIMED, off ? null : o.desk);
    told();
  }
  if (left > 0) return;
  o.sprung = true;
  const name = o.opens;
  // One that is open already only comes forward, and is left open afterwards.
  if (finderWindow(name)) return void run(`sosumi.open-${name}`);
  const z = zoom();
  const size = sizeNow(name);
  const view = window.viewport_size();
  const bar = (shared("sosumi.desk.bar") ?? 24) * z;
  const at = {
    x: Math.round(Math.max(0, Math.min(D.at.x - (size.w * z) / 2, view.width - size.w * z))),
    y: Math.round(Math.max(bar, Math.min(D.at.y - (size.h * z) / 2, view.height - size.h * z))),
  };
  D.sprung.push({ name, was: shared(key(name, "at")) ?? null, rect: { x: at.x, y: at.y, w: size.w * z, h: size.h * z } });
  setShared(key(name, "at"), at);
  if (o.desk) openIcon(o.desk);
  else openFolder(o.on, o.folder, o.title, o.win);
}

/** Reads a folder, unless it is being read; every copy of the window is told when it is in. */
function load(on, folder, cx) {
  const id = k(on, folder);
  // (A reading is given 15 seconds; one not back a while after that is taken to be lost, and begun again.)
  if (Date.now() - (S.loading.get(id) ?? 0) < 20000 || checking()) return;
  S.loading.set(id, Date.now());
  cx.spawn(async () => {
    const was = S.lists.get(id);
    let now;
    try {
      const r = await exec("sh", ["-c", LIST, "sh", folder], { on: on || null, timeout: 15000 });
      if (r.code !== 0) now = { at: Date.now(), path: folder, entries: [], error: r.code === 3 ? "This folder could not be opened." : r.stderr.trim() || "This folder could not be read." };
      else {
        const lines = r.stdout.split("\n");
        const path = lines.shift() || folder;
        const free = Number(lines.shift()) || null; // K left on its disk
        const seen = new Set();
        const entries = [];
        const labels = labelsIn(lines);
        // At the top of this computer's disk, what the Mac's own Finder hides is hidden here too: names that
        // begin with a dot, and what macOS has marked hidden (bin, cores, dev, etc, private, usr and the
        // like), which leaves Applications, Library, System and Users, as a disk's window showed. Only
        // there: in a folder being worked in, a file with a dot to its name is wanted (.gitignore).
        // Off the Mac nothing is marked, and the same is done by rule (kit.js: TOP_HIDDEN), which on Linux
        // leaves etc, home, mnt, opt, usr and the like.
        const hidden = new Set();
        if (!on && path === "/") {
          const h = await exec("sh", ["-c", TOP_HIDDEN], { timeout: 15000 });
          for (const line of h.stdout.split("\n")) {
            const [flags, ...rest] = line.split("\t");
            if (parseInt(flags, 16) & 0x8000) hidden.add(rest.join("\t"));
          }
        }
        for (const line of lines) {
          const [m, z, kind, ...rest] = line.split("\t");
          const name = rest.join("\t");
          // (The Finder's own file about a folder was never in its list.)
          if (!name || seen.has(name) || name === ".DS_Store") continue;
          if (!on && path === "/" && (name.startsWith(".") || hidden.has(name))) continue;
          seen.add(name);
          entries.push({ name, dir: /directory/i.test(kind), size: Number(z) || 0, date: (Number(m) || 0) * 1000, label: labels.get(name) ?? 0 });
        }
        now = { at: Date.now(), path, free, entries: entries.slice(0, PER_FOLDER), more: entries.length > PER_FOLDER };
      }
    } catch (e) {
      now = { at: Date.now(), path: folder, entries: was?.entries ?? [], error: was ? null : "This disk could not be reached." };
    }
    S.loading.delete(id);
    const same = was && JSON.stringify([was.entries, was.error ?? null, was.path]) === JSON.stringify([now.entries, now.error ?? null, now.path]);
    S.lists.set(id, now);
    if (!same) told();
  });
}

let reread = 0; // when the folders showing were last looked over for reading again

/**
 * The reading's turn, taken by the menu bar's copy of the mod several times a second (menubar.js: pump).
 * Folders the drawing found it had no list of are read; and what changed outside Herdr is caught up with:
 * the folders showing in any window are read again every so often.
 *
 * Not by the windows' own copies, as it was while there was one window: a window behind is in pieces, each
 * a copy, and every copy goes whenever a window is opened, moved or brought forward. A reading begun by a
 * copy that then went never came back, and its folder stayed at "Reading\u2026".
 */
export function filesTurn(cx) {
  if (!cx || checking()) return;
  springTurn();
  // What was asked to be done to files: moves, new names, labels.
  while (jobs.length) {
    const job = jobs.shift();
    cx.spawn(async () => {
      try {
        await job();
      } catch (e) {
        console.log(`sosumi files: ${e}`);
      }
    });
  }
  for (const id of [...wanted]) {
    wanted.delete(id);
    const [on, folder] = id.split("\u0000");
    load(on, folder, cx);
  }
  const now = Date.now();
  if (now - reread < RELOAD) return;
  reread = now;
  const showing = new Set();
  for (const win of finderWindows()) {
    showing.add(k(win.on, rootOf(win)));
    for (const id of stateOf(win.name).open) showing.add(id);
  }
  for (const [id, list] of S.lists) {
    const [on, folder] = id.split("\u0000");
    if (showing.has(id) && now - list.at >= RELOAD - 500) load(on, folder, cx);
  }
}

const ORDER = {
  name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }),
  date: (a, b) => b.date - a.date || a.name.localeCompare(b.name),
  size: (a, b) => (b.dir ? -1 : b.size) - (a.dir ? -1 : a.size) || a.name.localeCompare(b.name),
};

/** A size as the Finder wrote it: "368 K", "1.2 MB"; a folder has a dash. */
function sizeOf(e) {
  if (e.dir) return "—";
  if (e.size < 1024 * 1024) return `${Math.max(1, Math.ceil(e.size / 1024))} K`;
  if (e.size < 1024 * 1024 * 1024) return `${(e.size / 1024 / 1024).toFixed(1)} MB`;
  return `${(e.size / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

/**
 * How much room is left on a disk, from K, as the strip under the title said it: "682 MB", "1.2 GB". (The
 * figures after the point are FROM MEMORY: one for GB, and for MB under a hundred.)
 */
function roomOf(k) {
  if (k < 1024) return `${Math.round(k)} K`;
  const mb = k / 1024;
  if (mb < 1024) return `${mb < 100 ? mb.toFixed(1) : Math.round(mb)} MB`;
  const gb = mb / 1024;
  return `${gb < 1024 ? gb.toFixed(1) : Math.round(gb)} GB`;
}

/** The rows of a window (`w`: stateOf), in order: what is in `folder`, and under each open folder what is in it. */
function rowsOf(on, folder, depth, w, out = []) {
  const list = S.lists.get(k(on, folder));
  if (!list) return out;
  const by = ORDER[w.sort] ?? ORDER.name;
  for (const e of [...list.entries].sort(w.reversed ? (a, b) => by(b, a) : by)) {
    const path = `${list.path.replace(/\/+$/, "")}/${e.name}`;
    const open = e.dir && w.open.has(k(on, path));
    out.push({ ...e, path, depth, open });
    if (open) {
      if (!S.lists.has(k(on, path))) want(on, path);
      rowsOf(on, path, depth + 1, w, out);
    }
  }
  return out;
}

export default class Files {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.name = props()?.win ?? null; // which window this is a copy of (finderwin.js)
    this.top = props()?.wm?.top === true; // the front window, whole and working: the one a name is changed in
    this.input = null; // the field a name is being changed in, and which change it is for
    this.editFor = null;
    // The keys are the list's while its window is in front, and whenever it is clicked (keyed).
    this.handle = cx?.focus_handle() ?? null;
    if (this.top && this.handle) {
      this.handle.focus();
      cx.timer.after(250, () => !this.input && !this.closing && this.handle.focus());
    }
    cx?.timer.every(100, (cx) => this.editTurn(cx));
  }

  // A key, with the list having the keys: true if it did something. `rows`: all the window's rows, in order.
  keyed(stroke, w, on, rows) {
    const NAME = this.name;
    if (w.edit || !rows.length) return false;
    const ids = rows.map((r) => k(on, r.path));
    const at = w.chosen === null ? -1 : ids.indexOf(w.chosen);
    const lead = at < 0 ? null : rows[at];
    const m = /^(shift-)?(up|down)$/.exec(stroke);
    if (m) {
      const down = m[2] === "down";
      const to = at < 0 ? (down ? 0 : ids.length - 1) : Math.max(0, Math.min(ids.length - 1, at + (down ? 1 : -1)));
      if (m[1] && at >= 0) {
        // With Shift: every row from the one this began at to the one arrived at.
        let from = w.anchor === null ? -1 : ids.indexOf(w.anchor);
        if (from < 0) from = at;
        w.anchor = ids[from];
        pick(w, ids.slice(Math.min(from, to), Math.max(from, to) + 1), ids[to]);
      } else {
        pick(w, [ids[to]]);
        w.anchor = ids[to];
      }
      if (to !== at) effect("fsel");
      w.due = null;
      // The list follows what is chosen.
      const fits = Math.max(1, w.bar.rows ?? 1);
      if (to < w.bar.top) w.bar.scrollTo(to);
      else if (to >= w.bar.top + fits) w.bar.scrollTo(to - fits + 1);
      told();
      return true;
    }
    if (stroke === "cmd-down" || stroke === "cmd-o") {
      if (!w.picked.size) return false;
      openChosen(NAME);
      return true;
    }
    if ((stroke === "cmd-right" || stroke === "cmd-left") && lead?.dir) {
      const open = stroke === "cmd-right";
      if (open === w.open.has(ids[at])) return true;
      effect("dscp");
      if (open) {
        w.open.add(ids[at]);
        want(on, lead.path);
      } else w.open.delete(ids[at]);
      told();
      return true;
    }
    // Return puts the one chosen name in its box, as it did (what is left where it is gets none: keptWhere).
    if (stroke === "enter" && lead && w.picked.size === 1 && Date.now() - (w.ended ?? 0) > 300 && !keptWhere(on, lead.path)) {
      w.due = null;
      w.edit = { id: ids[at], on, path: lead.path, name: lead.name, text: lead.name, stamp: Date.now() };
      told();
      return true;
    }
    return false;
  }

  // The box a name is changed in, looked to several times a second: a name clicked a moment ago gets its
  // box; the box gets its field, with the name selected, as the Finder had it; a box put away lets its
  // field go. Here and not in the drawing, where a field may not be made.
  editTurn(cx) {
    const w = this.name ? WIN.get(this.name) : null;
    if (!w) return;
    const NAME = this.name;
    if (this.top && w.due && !w.edit && Date.now() >= w.due.at) {
      const d = w.due;
      w.due = null;
      if (w.chosen === d.id && w.picked.size === 1 && !D.drag) w.edit = { id: d.id, on: d.on, path: d.path, name: d.name, text: d.name, stamp: Date.now() };
    }
    const ed = w.edit;
    if (ed && this.top && this.editFor !== ed.stamp) {
      this.dropInput();
      const input = InputState.new({ value: ed.text });
      input.set_selected_range({ start: 0, end: ed.text.length });
      input.on("change", () => {
        if (w.edit !== ed) return;
        ed.text = input.value();
        told();
      });
      input.on("submit", () => endEdit(NAME, true));
      // A click anywhere else takes the keys away, and the name is taken as it stands, as the Finder took it.
      input.on("blur", () => {
        if (w.edit === ed && !this.closing && Date.now() - ed.stamp > 400) endEdit(NAME, true);
      });
      input.focus();
      this.input = input;
      this.editFor = ed.stamp;
      told();
      cx.notify();
    } else if (!ed && this.input) {
      this.dropInput();
      // The keys go back to the list, for the arrows.
      if (this.top && !this.closing) this.handle?.focus();
      cx.notify();
    }
  }

  dropInput() {
    const input = this.input;
    this.input = null;
    this.editFor = null;
    if (!input) return;
    try {
      input.blur();
      input.release();
    } catch (e) {}
  }

  // The strip under the title bar, which counts the items: "9 items, 682 MB available", as the Finder's said
  // (seen in Mac OS 9.0, 25 Nov). Where the folder is was here until then; it is in the title's pop-up menu
  // now, where the Finder had it (pathMenu).
  stripOf(root) {
    const n = root?.entries.length ?? 0;
    const says = !root ? "Reading…" : root.error ? root.error : `${n}${root.more ? "+" : ""} item${n === 1 ? "" : "s"}${root.free ? `, ${roomOf(root.free)} available` : ""}`;
    return v_flex()
      .flex_none()
      .child(div().h(1).flex_none().bg(C.white))
      .child(geneva(div()).h(19).flex_none().flex().justify_center().pt(4).px(8).bg(C.g2).text_color(C.black).child(div().truncate().child(says)))
      .child(div().h(1).flex_none().bg(C.g5));
  }

  // The window's title bar, as a list or as icons. fit: the size the zoom box gives it (zoomBox).
  topOf(NAME, win, root, active, collapsed, roll, fit) {
    const on = win.on;
    return {
      id: "files",
      // A disk's window bears the disk's name, as it did; a folder's the folder's.
      title: win.path === null ? win.title || on || "Macintosh HD" : root ? base(root.path) : win.title || base(win.path),
      // Its small icon, before the name: the disk's for this computer's disk, a folder's for the rest (a
      // server volume's small icon is not captured).
      icon: win.path === null && !on ? "save-disk" : "list-folder",
      active,
      shaded: collapsed,
      // Closed, it shrinks back to what it grew from (zoomrects.js).
      // With Option held, every one of the Finder's windows closes (FROM MEMORY; not tried in Mac OS 9.0).
      onClose: (e) => {
        if (e?.modifiers?.alt) for (const other of [...finderWindows()]) if (other.name !== NAME) closeFinderWindow(other.name);
        closeWindow(NAME);
        closeOverlay(this.id);
      },
      // Fits the window to what is in it, and back (zoomBox).
      onZoom: () => this.zoomBox(NAME, fit),
      // Command-click on the title: the folders this one is in (pathMenu).
      onTitle: (e) => pathMenu(win, root?.path ?? null, e),
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, NAME),
    };
  }

  // The window as icons (View > as Icons): see "As icons", above.
  renderIcons(NAME, win, w, root, active, collapsed, roll) {
    const on = win.on;
    const { down, over } = w;
    const { items, across, room, holds } = iconsOf(NAME);
    const whole = sizeNow(NAME);
    down.set(holds.h, Math.min(room.h, holds.h), room.h);
    over.set(holds.w, Math.min(room.w, holds.w), room.w);
    const item = (it) => {
      const id = k(on, it.path);
      const chosen = w.chosen === id;
      const open = it.dir && Boolean(finderWindow(finderName(on, it.path)));
      const thing = iconAndName({ name: shortName(it.name), icon: it.dir ? (open ? "desk-folder-open" : "desk-folder") : "desk-document" }, chosen)
        .id(`files-icon-${id}`)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((e) => {
          pick(w, [id]);
          w.anchor = id;
          w.iconAt = Date.now();
          if (e.click_count >= 2) {
            if (it.dir) openFolder(on, it.path, it.name, NAME);
            else openFile(it.path, on, it.name);
            // With Option held, the window it was opened from is closed behind it.
            if (it.dir && e.modifiers?.alt && finderName(on, it.path) !== NAME) {
              closeFinderWindow(NAME);
              closeOverlay(this.id);
            }
          }
          told();
        })
        // Dragged to a terminal, its path is typed there (Herdr's own drag).
        .drag_paths([it.path], { on: on || null });
      // Its name is centred under it, in a cell's width.
      return div()
        .absolute()
        .left(it.x - (GRID.w - ICON) / 2)
        .top(it.y)
        .w(GRID.w)
        .flex()
        .justify_center()
        .items_start()
        .child(thing);
    };
    // Only the icons that show are drawn: a folder can hold hundreds.
    const shown = items.filter((it) => it.y + GRID.h > down.top && it.y < down.top + room.h);
    const content = div()
      .id("files-icons")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.white)
      .on_scroll_wheel((e, cx) => {
        const a = down.wheeled(e, STEP, 1);
        const b = over.wheeled(e, STEP, 1);
        if (a || b) cx.notify();
      })
      // A click on the bare window lets go of the chosen icon (an icon's own click comes here too: skip that one).
      .on_click(() => {
        if (Date.now() - (w.iconAt ?? 0) < 100 || w.chosen === null) return;
        pick(w, []);
        w.anchor = null;
        told();
      })
      .child(div().absolute().left(-over.top).top(-down.top).w(holds.w).h(holds.h).children(shown.map(item)))
      // A dragged thing over the window would go into its folder: the frame inside it says so (as a list's).
      .when(aimedWindow(NAME), (el) => {
        const part = (i, by) => Math.round(parseInt(C.hilite.slice(1 + 2 * i, 3 + 2 * i), 16) * by).toString(16).padStart(2, "0");
        const ink = `#${part(0, 0.5)}${part(1, 0.5)}${part(2, 0.8)}`;
        const side = (x, y, wd, ht) => div().absolute().left(x).top(y).w(wd).h(ht).bg(ink).opacity(0.5);
        return el.children([side(0, 0, room.w, 3), side(0, room.h - 3, room.w, 3), side(0, 3, 3, room.h - 6), side(room.w - 3, 3, 3, room.h - 6)]);
      });
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(over.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("files-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("files-body")
        .child(this.stripOf(root))
        // (The black line under the strip is where a list has its headings' top edge.)
        .child(div().h(1).flex_none().bg(C.black))
        .child(h_flex().flex_none().child(content).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(down.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      down,
      over,
    );
    // The zoom box: as wide as its rows of icons are now (no wider than there are icons), as tall as they need.
    const fit = { w: Math.max(1, Math.min(items.length, across)) * GRID.w + AROUND_ICONS.w, h: holds.h + AROUND_ICONS.h };
    return framedGrow(this.topOf(NAME, win, root, active, collapsed, roll, fit), body)
      .w(whole.w)
      .on_size_change((s) => noteFloat(NAME, s))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }

  // The zoom box. In Mac OS 9.0 it made a Finder window just big enough for what was in it, moving it only
  // as far as that needed, and pressed again put it back as it was (seen 25 Nov: Developer, 27 icons, went
  // to the screen's top left, as wide as its icons and as tall as the screen). Here: as wide as the
  // columns, as tall as the rows (fit: that size; for a window of icons, its rows of icons), no taller than
  // the desktop under the menu bar.
  zoomBox(NAME, fit) {
    const z = zoom();
    const view = window.viewport_size();
    const menu = shared("sosumi.desk.bar") ?? 20;
    const now = sizeNow(NAME);
    const at = shared(key(NAME, "at"));
    if (!at) return;
    const w = Math.max(LEAST.w, Math.min(fit.w, Math.floor(view.width / z - 8)));
    const h = Math.max(LEAST.h, Math.min(fit.h, Math.floor(view.height / z - menu - 8)));
    const x = Math.max(0, Math.min(at.x, Math.round(view.width - (w + 4) * z)));
    const y = Math.max(Math.round((menu + 4) * z), Math.min(at.y, Math.round(view.height - (h + 4) * z)));
    const standard = now.w === w && now.h === h && Math.abs(at.x - x) < 1 && Math.abs(at.y - y) < 1;
    const to = standard ? shared(key(NAME, "back")) : { w, h, at: { x, y } };
    if (!to) return;
    if (!standard) setShared(key(NAME, "back"), { ...now, at });
    setShared(key(NAME, "size"), { w: to.w, h: to.h });
    setShared(key(NAME, "at"), to.at);
    run(`sosumi.move-${NAME}`);
  }

  // This copy of the window goes (the window manager opens another whenever the window moves): the field with it.
  close() {
    this.closing = true;
    this.dropInput();
  }

  heading(c, w) {
    const on = w.sort === c.key;
    const words = geneva(div()).text_color(C.black).whitespace_nowrap().child(c.label);
    // Inside its two lines of bevel: "Name" 43 px into its column, "Date Modified" 8, and "Size" ending 5 px from its right.
    const content = c.key === "size" ? h_flex().flex_1().justify_end().pr(3).child(words) : h_flex().flex_1().pl(c.key === "name" ? 41 : 6).child(words);
    return bevelButton(`files-head-${c.key}`, content.overflow_hidden(), on)
      .w(c.w)
      .h(HEAD)
      .flex_none()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(() => {
        if (w.sort === c.key) return;
        w.sort = c.key;
        keepView(this.name);
        told();
      });
  }

  row(r, on, w, cols) {
    const [NAME_W, DATE_W, SIZE_W] = cols.map((c) => c.w);
    const id = k(on, r.path);
    const NAME = this.name;
    // What a dragged thing is over is drawn as a chosen row is, as the Finder drew the folder it would go into.
    const chosen = w.picked.has(id) || aimedRow(NAME, id);
    const editing = w.edit?.id === id && this.input !== null && this.editFor === w.edit.stamp;
    const ground = (c) => (w.sort === c ? C.g2 : C.g1);
    const toggle = () => {
      effect("dscp");
      if (w.open.has(id)) w.open.delete(id);
      else {
        w.open.add(id);
        want(on, r.path);
      }
      keepView(NAME);
      told();
    };
    const left = 22 + 24 * r.depth;
    let name = div().relative().w(NAME_W).h_full().flex_none().overflow_hidden().bg(ground("name"));
    if (r.dir)
      name = name.child(
        div()
          .id(`files-tri-${id}`)
          .absolute()
          .left(4)
          .top(0)
          .w(16)
          .h(18)
          .child(r.open ? icon("triangle-down", 12, 7).absolute().left(0).top(7) : icon("triangle-right", 7, 12).absolute().left(4).top(3))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => {
            cx.stop_propagation();
            toggle();
          }),
      );
    // A label tints the icon with its colour (tools/label_icons.py drew one for each).
    // A folder whose window is open is hatched, as the Finder drew it: black dots on the folder's pale blue,
    // or on its dark blue when chosen (reference/infinite-mac/open-folders-list.png, 25 Nov).
    // A picture has the icon PictureViewer gave its kind.
    const art = `${r.dir ? (finderWindow(finderName(on, r.path)) ? "list-folder-open" : "list-folder") : (pictureIcon(r.name) ?? (readsIn(r.name) ? "list-pdf" : "list-document"))}${r.label ? `-l${r.label}` : ""}`;
    name = name.child(icon(chosen ? `${art}-on` : art, 16).absolute().left(left).top(1));
    if (editing) {
      // The name in its box: a black line round white, as wide as the name and a little more, growing as it is
      // typed; from the row's top, 17 px tall, one px right of the icon (reference/infinite-mac/rename-box.png).
      const wide = Math.max(24, Math.min(NAME_W - (left + 17) - 2, viewsWidth(w.edit.text) + 14));
      name = name.child(
        div()
          .id(`files-edit-${id}`)
          .absolute()
          .left(left + 17)
          .top(0)
          .w(wide)
          .h(17)
          .border(1)
          .border_color(C.black)
          .bg(C.white)
          .overflow_hidden()
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => cx.stop_propagation())
          .on_key_down((e, cx) => {
            if (e.key === "escape") endEdit(NAME, false);
            else if (e.key === "enter") endEdit(NAME, true);
            else return;
            cx.stop_propagation();
          })
          .child(
            Input.new(this.input)
              .absolute()
              .left(2)
              .top(0)
              .w(wide - 6)
              .h(15)
              .bg("#00000000")
              .font_family(GENEVA)
              .text_size(10)
              .line_height("13px")
              .text_color(C.black),
          ),
      );
    } else
      name = name.child(
        views(div())
          .id(`files-name-${id}`)
          .absolute()
          .left(left + 16 + 2)
          .top(2)
          .px(2)
          // A name too long for its column is shortened in the middle, as the Finder shortened it
          // (col-drag-narrowest.png: "Control...ensions"; it also drew the letters closer, which is not done).
          .max_w(Math.max(0, NAME_W - (left + 18)))
          .overflow_hidden()
          .whitespace_nowrap()
          .text_ellipsis_middle()
          .text_color(chosen ? C.white : C.black)
          .when(chosen, (el) => el.bg(C.black))
          .child(r.name)
          // A click on the name itself, which the row hears next (below), may be to change it.
          .on_click(() => {
            w.nameAt = Date.now();
          }),
      );
    const date = views(div()).w(DATE_W).h_full().flex_none().overflow_hidden().whitespace_nowrap().pl(6).pt(2).bg(ground("date")).text_color(C.black).child(r.date ? when(r.date) : "—");
    const size = views(h_flex()).w(SIZE_W).h_full().flex_none().overflow_hidden().justify_end().pr(5).pt(2).items_start().bg(ground("size")).text_color(C.black).child(sizeOf(r));
    return v_flex()
      .id(`files-row-${id}`)
      .h(ROW)
      .w_full()
      .flex_none()
      // Past the last column, in a window wider than its columns, the row runs on plain.
      .child(h_flex().h(18).w_full().flex_none().child(name).child(date).child(size).child(div().flex_1().min_w(0).h(18).bg(C.g1)))
      .child(div().h(1).flex_none().bg(C.white))
      // A press may become a drag: Herdr's own (drag_paths, below), which the Finder watches (dragMoved).
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        if (!editing) this.handle?.focus();
        if (e.position && !editing) D.press = { on, path: r.path, name: r.name, dir: r.dir, x: e.position.x, y: e.position.y };
      })
      .on_click((e) => {
        const onName = Date.now() - (w.nameAt ?? 0) < 80;
        w.nameAt = 0;
        if (w.edit && w.edit.id !== id) endEdit(NAME, true);
        // Was this the one row chosen before the click? Only then may the click be to change its name.
        const alone = w.picked.size === 1 && w.chosen === id;
        w.due = null;
        if (e.modifiers?.shift) {
          // With Shift the row joins what is chosen, or leaves it, as in the Finder.
          const rest = [...w.picked].filter((p) => p !== id);
          if (w.picked.has(id)) pick(w, rest);
          else {
            effect("fsel");
            pick(w, [...rest, id]);
          }
          w.anchor = id;
          return told();
        }
        if (!w.picked.has(id)) effect("fsel");
        // A click on one of several chosen rows leaves them all chosen, as on the desktop (desk.js).
        if (w.picked.has(id) && e.click_count < 2) w.chosen = id;
        else pick(w, [id]);
        w.anchor = id;
        if (e.click_count >= 2) {
          // A folder opens in a window of its own, as in the Finder (its triangle shows it here instead).
          if (r.dir) openFolder(on, r.path, r.name, this.name);
          else openFile(r.path, on, r.name);
          // With Option held, the window it was opened from is closed behind it (seen in Mac OS 9.0, 25 Nov).
          if (r.dir && e.modifiers?.alt && finderName(on, r.path) !== NAME) {
            closeFinderWindow(NAME);
            closeOverlay(this.id);
          }
        }
        // A click on the name of the one chosen row: left alone for a moment, the name is put in its box to be
        // changed (editTurn). (What is left where it is gets no box, as a locked thing got none in the Finder: keptWhere.)
        else if (onName && alone && !w.edit && !keptWhere(on, r.path)) w.due = { id, at: Date.now() + NAME_WAIT, on, path: r.path, name: r.name };
        told();
      })
      // The Finder's contextual menu for what is in a window, of which these do something here
      // (reference/icon-context-menu-label-2x.png): the row is chosen, and the menu is about it.
      .on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        endEdit(NAME, true);
        // One of several chosen rows: the menu is about them all. Another: about it alone.
        if (w.picked.has(id)) w.chosen = id;
        else {
          effect("fsel");
          pick(w, [id]);
          w.anchor = id;
        }
        told();
        popMenu([{ label: "Help", shortcut: null, act: { run: ["app.help"] } }, { sep: true }, { label: "Open", shortcut: null, act: { run: ["sosumi.finder-open"] } }, { sep: true }, { label: "Get Info", shortcut: null, act: { run: ["sosumi.get-info"] } }, { label: "Label", sub: labelItems(r.label ?? 0) }], e);
      })
      .drag_paths([r.path], { on: on || null });
  }

  render() {
    shared(TICK); // drawn again when what a window shows changes
    noteInUse();
    const NAME = this.name ?? props()?.win;
    const win = NAME ? finderWindow(NAME) : null;
    // (A copy of a window that has just been closed: it goes when the window manager has seen that.)
    if (!win) return div();
    const w = stateOf(NAME);
    const { bar, across } = w;
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key(NAME, "collapsed")) === true;
    const roll = () => setShared(key(NAME, "collapsed"), !collapsed);
    const on = win.on;
    // A disk's window shows the disk (diskRoot); a folder's shows that folder.
    const folder = win.path ?? diskRoot(on);
    const root = S.lists.get(k(on, folder));
    if (!root) want(on, folder);
    if (w.as === "icons") return this.renderIcons(NAME, win, w, root, active, collapsed, roll);
    const rows = rowsOf(on, folder, 0, w);
    // The list's own room in the window, and how wide what is in it is laid out: its columns, or the room if that is more.
    const whole = sizeNow(NAME);
    const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
    const cols = colsOf(NAME);
    const listWidth = cols.reduce((n, c) => n + c.w, 0);
    const wide = Math.max(room.w, listWidth);
    bar.set(rows.length, Math.max(1, Math.floor(room.h / ROW)), room.h);
    across.set(listWidth, Math.min(room.w, listWidth), room.w);
    // Opened again, it is scrolled to where it was left, once enough of it is read to be scrolled so far
    // (the folders under open triangles come a moment after their own); given up after three seconds.
    if (w.scrolled && root && !root.error) {
      w.scrolledSince ??= Date.now();
      bar.scrollTo(w.scrolled.top);
      across.scrollTo(w.scrolled.left);
      if ((bar.top === w.scrolled.top && across.top === w.scrolled.left) || Date.now() - w.scrolledSince > 3000) w.scrolled = null;
    }
    // A last row that only partly fits shows as much of itself as there is room for.
    const shown = rows.slice(bar.top, bar.top + Math.ceil(room.h / ROW));
    const strip = this.stripOf(root);
    const heads = h_flex()
      .flex_none()
      .child(
        div()
          .relative()
          .w(room.w)
          .h(HEAD)
          .flex_none()
          .overflow_hidden()
          .child(
            h_flex()
              .absolute()
              .left(-across.top)
              .top(0)
              .w(wide)
              .h(HEAD)
              .children(cols.map((c) => this.heading(c, w)))
              // Past the last column the strip runs on as a plain raised heading (from memory).
              .when(wide > listWidth, (el) =>
                el.child(
                  bevelButton("files-head-rest", div(), false)
                    .w(wide - listWidth)
                    .h(HEAD)
                    .flex_none(),
                ),
              ),
          )
          // Each column's right edge takes hold of it: dragged, the column is made wider or narrower, and
          // those after it move along (colMoved). The pointer is the Mac's own for sizing a column.
          .children(
            cols.map((c, i) => {
              const edge = cols.slice(0, i + 1).reduce((n, c) => n + c.w, 0) - across.top;
              return div()
                .id(`files-edge-${c.key}`)
                .absolute()
                .left(edge - EDGE)
                .top(0)
                .w(2 * EDGE)
                .h(HEAD)
                .cursor_col_resize()
                .on_mouse_down("left", (e, cx) => {
                  cx.stop_propagation();
                  if (e.position) sizing = { win: NAME, col: c.key, x: e.position.x, w: c.w };
                })
                .on_click((_e, cx) => cx.stop_propagation());
            }),
          ),
      )
      // Over the scroll bar, the button that turns the order round (reference/infinite-mac/sorted-by-date.png,
      // sort-button-pressed.png): pressed in while held, and its bars turned over while the order is.
      .child(
        div()
          .id("files-head-corner")
          .relative()
          .w(1 + SCROLL_BAR)
          .h(HEAD)
          .flex_none()
          .child(bevelButton("files-head-corner-face", div(), cornerDown === NAME).size_full())
          .children(sortBars(w.reversed, cornerDown === NAME))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            cornerDown = NAME;
            told();
          })
          .on_click(() => {
            w.reversed = !w.reversed;
            keepView(NAME);
            told();
          }),
      );
    const list = div()
      .id("files-list")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.g1)
      .on_scroll_wheel((e, cx) => {
        const down = bar.wheeled(e, ROW);
        const over = across.wheeled(e, STEP, 1);
        if (down || over) cx.notify();
      })
      // A click on the bare list lets go of the chosen row, and a name in its box is taken as it stands.
      .on_click(() => {
        endEdit(NAME, true);
        this.handle?.focus();
        if (w.chosen === null) return;
        pick(w, []);
        w.anchor = null;
        told();
      })
      // A row dragged is followed wherever in Herdr's window it goes, and to where it is let go.
      .on_window_mouse_move((e) => {
        colMoved(e);
        dragMoved(e);
      })
      .on_window_mouse_up("left", (e) => {
        colEnded();
        if (cornerDown !== null) {
          cornerDown = null;
          told();
        }
        dragEnded(e);
      })
      .child(
        v_flex()
          .absolute()
          .left(-across.top)
          .top(0)
          .w(wide)
          .children(shown.map((r) => this.row(r, on, w, cols))),
      )
      // A dragged thing over the window, and not over a folder in it, would go into the window's own folder:
      // a frame inside the list says so, three px wide, through which the list shows. Measured in Mac OS 9.0
      // (reference/infinite-mac/drag-over-list-window.png) with the Lavender highlight, ccccff: b2b2e5 on
      // white and aaaadd on eeeeee, which is 6666cc at half strength. How 6666cc comes of ccccff is one
      // reading (half the red and green, four fifths of the blue), applied here to the other highlights unseen.
      .when(aimedWindow(NAME), (el) => {
        const part = (i, by) => Math.round(parseInt(C.hilite.slice(1 + 2 * i, 3 + 2 * i), 16) * by).toString(16).padStart(2, "0");
        const ink = `#${part(0, 0.5)}${part(1, 0.5)}${part(2, 0.8)}`;
        const side = (x, y, wd, ht) => div().absolute().left(x).top(y).w(wd).h(ht).bg(ink).opacity(0.5);
        return el.children([side(0, 0, room.w, 3), side(0, room.h - 3, room.w, 3), side(0, 3, 3, room.h - 6), side(room.w - 3, 3, 3, room.h - 6)]);
      });
    // Along the foot: the bar that scrolls sideways, a black line, and the grow box, which sizes the window.
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(across.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("files-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("files-body")
        .child(strip)
        .child(heads)
        .child(h_flex().flex_none().child(list).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(bar.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
    );
    const top = this.topOf(NAME, win, root, active, collapsed, roll, { w: listWidth + AROUND.w, h: Math.max(1, rows.length) * ROW + AROUND.h });
    let el = framedGrow(top, body)
      .w(whole.w)
      .on_size_change((s) => noteFloat(NAME, s))
      // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (this.keyed(keyOf(e), w, on, rows)) cx.stop_propagation();
      });
    // The keys are the whole window's, not the list's: Herdr takes Return on what has the keys for a click
    // on it, and a click on the bare list lets go of what is chosen.
    if (this.handle) el = el.track_focus(this.handle);
    return el;
  }
}
