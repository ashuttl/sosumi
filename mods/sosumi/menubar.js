// The menu bar across the top: the Apple menu, File / Edit / View / Window /
// Help, then the battery, the clock and the application menu on the right.
// The menus are those of the program in front, as they were: Herdr's, or the
// Finder's (File / View / Special / Help) while the Finder is in front, which
// is where Special belongs, with Sleep and Shut Down in it; Stickies', the
// Calculator's and SimpleText's while theirs is the front window.
// The Window menu lists the spaces (each space is a window; the shown one
// is checked) and shows or hides the Spaces and Agents palettes. The application menu
// names the program in front, as Mac OS 9's did: Herdr with Herdr's own icon,
// the Finder while one of its windows is the front one, Stickies, the
// Calculator, SimpleText. Its menu lists those programs, the front one
// checked, and under them, as a shortcut, what runs inside Herdr: every agent
// in every space; one that wants you has a diamond, and choosing one goes to it.
// On macOS the window's own buttons sit at the far left, so the Apple menu
// starts after them.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, layouts, updates, nextCommand, checking, run, exec, window as appWindow, openOverlay, appHome, pickFiles } from "herdr";
import { shaded, toggleShade, toggleZoom } from "./frame.js";
import { noteBar } from "./drag.js";
import { C, charcoal, icon, glyph, findDevice, openMenu, alert, closeOverlay, statusColor, shortcutFor, textWidth, shared, setShared, zoom, EXACT_SIZES, setZoom, setLook, TERMINAL_FONTS, SMOOTH_TYPE, terminalFont, TERMINAL_THEMES, terminalTheme, LAYOUT_NAMES, variation, highlight, variationOf, highlightOf, accentColors, closeTab, closePane, askCloseSpace, askRename, perform } from "./kit.js";
import { openPalette, togglePalette, paletteOpen, paletteHidden, PALETTE_WIDTH, zoomPalette } from "./palette.js";
import { sortItems, AGENT_SORT } from "./agents.js";
import { bbState, openInBBEdit, bbPending } from "./bbedit.js";
import { BB_ABOUT_WIDTH } from "./bbabout.js";
import { TEXT_FONTS, TEXT_SIZES, textFont, FONT_KEY, SIZE_KEY, textDirty, textEditable, openDocument, readPending } from "./simpletext.js";
import { STICKY_COLORS, running as stickiesRunning, front as stickiesFront, noteOf, launch, resume, quit, newSticky, removeSticky, saveAsText, asking as stickiesAsking, welcome } from "./stickies.js";
import { WindowManager, WINDOWS, programOf } from "./wm.js";
import { audionCommand, playing, muted, listen as audionListens } from "./audion.js";
import { guideCommand } from "./audionguide.js";
import { ABOUT_WIDTH } from "./about.js";
import { battery, readBattery, sameBattery, keepBattery } from "./battery.js";
import { items as deskItems, cleanUp, arrange, openIcon, ARRANGE } from "./desk.js";
import { undoable, undoLast, sortNow, sortBy, SORTS, viewNow, viewAs, hasChosen as fileChosen, openChosen as openFile, closeWindow as closeList, filesTurn, labelItems, chosenLabel, labelChosen, chosenFile } from "./files.js";
import { isFinderWindow } from "./finderwin.js";
import { isDocWindow, docsOf } from "./docwin.js";
import { PICTUREVIEWER, pictureCommand, openPicture, picturesTurn, picturesOpen } from "./pictureviewer.js";
import { ACROBAT, acrobatCommand, acrobatState, openPdf, pdfsTurn, pdfsOpen } from "./acrobat.js";
import { showInfo, infoCommand, infoTurn } from "./getinfo.js";
import { CONTROL_PANELS, hasChosen as panelChosen, openChosen as openPanel, cleanUpPanels, arrangePanels } from "./folder.js";
import { menuUp } from "./kit.js";
import { trashLook, trashTurn, trashed, putAway, emptyTrash } from "./trash.js";
import { trashChosen, trashChoose, askEmptyTrash } from "./trashwin.js";
import { clockPrefs, setClock, dateText, timeParts } from "./clock.js";
import { stripCommand, energyMode, setEnergy, stripChanged } from "./strip.js";
import { setPads, STANDARD } from "./drag.js";
import { THEMES } from "./themes.js";
import { themeParts, PATTERN, LARGE_FONTS, effect } from "./kit.js";
import { openPageSetup, askPrint, print as printDocument } from "./pagesetup.js";
import { gripHandle, GRIP } from "./drag.js";
import { isZoomed, ZOOMED_WIDTH } from "./palette.js";
import { setSounds, PANE_TITLES, paneTitles } from "./kit.js";

// The menu titles, left to right, and what each is called in a key binding
// ("sosumi.menu-file" in keys.json opens File).
const TITLES = [
  ["apple", null],
  ["file", "File"],
  ["edit", "Edit"],
  ["view", "View"],
  ["window", "Window"],
  ["help", "Help"],
];
// The Finder's, while it is the program in front: its five menus (File, Edit, View, Special, Help).
// Measured: their names and order (reference/finder-system-folder-2x.png). Edit has the one item that does
// something here, and that one is ours: Mac OS 9's Finder could not undo a move.
const FINDER_TITLES = [
  ["apple", null],
  ["f-file", "File"],
  ["f-edit", "Edit"],
  ["f-view", "View"],
  ["special", "Special"],
  ["help", "Help"],
];
// While one of Stickies' notes is the front window, the menu bar is Stickies'
// (stickies.js): only the menus of its that do something here.
// The Calculator's menus, while it is the front window. Not measured: what they held is from memory.
const CALCULATOR_TITLES = [
  ["apple", null],
  ["c-file", "File"],
  ["c-edit", "Edit"],
];
// SimpleText's, while its window is the front one: of its seven menus (File, Edit, Font, Size, Style,
// Sound, Help) the three that do something here. Measured: their names (reference/simpletext-2x.png).
// The Puzzle's, while it is the front window. Measured: reference/puzzle/puzzle-08-edit-menu.png, -09-file-menu.png.
const PUZZLE_TITLES = [
  ["apple", null],
  ["p-file", "File"],
  ["p-edit", "Edit"],
];
// PictureViewer's, while a picture's window is the front one: its own (reference/pictureviewer/03 to 06;
// its Help menu held Balloon Help alone, and is left out).
const PICTUREVIEWER_TITLES = [
  ["apple", null],
  ["pv-file", "File"],
  ["pv-edit", "Edit"],
  ["pv-image", "Image"],
];
// Acrobat Reader's, while a PDF's window is the front one: its own, as seen (reference/acrobat/menu-*.png).
// Its Help menu (balloons, the Reader Guide, Purchase Acrobat) is left out.
const ACROBAT_TITLES = [
  ["apple", null],
  ["ar-file", "File"],
  ["ar-edit", "Edit"],
  ["ar-document", "Document"],
  ["ar-view", "View"],
  ["ar-window", "Window"],
];
const SIMPLETEXT_TITLES = [
  ["apple", null],
  ["t-file", "File"],
  ["t-edit", "Edit"],
  ["t-font", "Font"],
  ["t-size", "Size"],
];
// BBEdit's, while its window is the front one: of its menus (File, Edit, Text, Search, Tools, Markup,
// Windows, two with pictures for names, Help) the five that do something here. Measured: their names,
// and every item's name and key (reference/bbedit/bbedit-menu-*.png).
const BBEDIT_TITLES = [
  ["apple", null],
  ["bb-file", "File"],
  ["bb-edit", "Edit"],
  ["bb-text", "Text"],
  ["bb-search", "Search"],
  ["bb-tools", "Tools"],
];
// The Appearance control panel's, while it is the front window: of its three menus (File, Edit, Help:
// reference/appearance-application-menu-2x.png) the two that do something here. What its File menu held
// is from memory.
const APPEARANCE_TITLES = [
  ["apple", null],
  ["a-file", "File"],
  ["help", "Help"],
];
// Date & Time's, while it is the front window: a program of its own, as every control panel was. Its
// menus as seen in Mac OS 9.0.4 (reference/sweep/date-time-*.png): File (Close, Quit), Edit (all dimmed),
// Help (left out, as elsewhere).
const DATETIME_TITLES = [
  ["apple", null],
  ["dt-file", "File"],
  ["dt-edit", "Edit"],
];
// Audion's, while its face is the front window: of its eight menus (File, Edit, Control, Playlist, Tools,
// Window, Purchase, Help) the four that have something in them that works here. Measured: their names
// and order, and every item's name and key (reference/audion/captures/menu-*.png).
const AUDION_TITLES = [
  ["apple", null],
  ["au-file", "File"],
  ["au-edit", "Edit"],
  ["au-control", "Control"],
  ["au-playlist", "Playlist"],
  ["au-window", "Window"],
];
const STICKIES_TITLES = [
  ["apple", null],
  ["s-file", "File"],
  ["s-edit", "Edit"],
  ["s-note", "Note"],
  ["s-color", "Color"],
];
// A title's padding, left and right: 13 px between one title and the next, as in Mac OS 9.
const PALETTES = ["spaces", "agents"];
// The programs, as the application menu names them (wm.js says whose each window is).
const PROGRAMS = {
  acrobat: { icon: "menu-acrobat", name: "Acrobat™ Reader 4.0", titles: ACROBAT_TITLES },
  herdr: { icon: "menu-herdr", name: "Herdr", titles: TITLES },
  finder: { icon: "menu-finder", name: "Finder", titles: FINDER_TITLES },
  appearance: { icon: "menu-appearance", name: "Appearance", titles: APPEARANCE_TITLES },
  datetime: { icon: "menu-date-time", name: "Date & Time", titles: DATETIME_TITLES },
  calculator: { icon: "menu-calculator", name: "Calculator", titles: CALCULATOR_TITLES },
  pictureviewer: { icon: "menu-pictureviewer", name: "PictureViewer", titles: PICTUREVIEWER_TITLES },
  puzzle: { icon: "menu-puzzle", name: "Puzzle", titles: PUZZLE_TITLES },
  simpletext: { icon: "menu-simpletext", name: "SimpleText", titles: SIMPLETEXT_TITLES },
  bbedit: { icon: "menu-bbedit", name: "BBEdit 5.1", titles: BBEDIT_TITLES },
  stickies: { icon: "menu-stickies", name: "Stickies", titles: STICKIES_TITLES },
  audion: { icon: "menu-audion", name: "Audion 3", titles: AUDION_TITLES },
};
const HELD = 500; // ms: a title pressed for longer than this and let go on itself puts its menu away
const UPDATE_WAIT = 60000; // ms: how long Software Update is given to look before it is said to have failed
// Windows of our own (WINDOWS, in wm.js): the Control Panels folder (folder.js) and the
// Appearance control panel (appearance.js). They start closed. Which of them, the main
// window and Stickies' notes is in front of which is the window manager's business.
const SPACE = textWidth(" "); // a space in the menu bar's Charcoal
const PAD = [7, 6];
const APPLE_PAD = [8, 7];
// The application menu's title, measured (reference/infinite-mac/appmenu-grip-*.png): it begins at the grip,
// six px, the icon, five, the name, seven; and eleven px of bar are left at the screen's edge.
const APPLICATION = { right: true, pad: [6, 7], minWidth: 160 };
const NAME_GAP = 5; // between the icon and the name
const ELLIPSIS = 8; // what an ellipsis takes at a shortened name's end: its three dots, without the px after them

// The front program's name in `room` px, as Mac OS 9 wrote it while the grip was dragged: whole if it
// fits; or as many of its letters as leave room for an ellipsis after them; or the ellipsis alone, which
// wants nine px; or nothing. Measured on two names, every px of the way: "Finder" is "Find…" with 39 to
// 34 px ("Finder" at 39 to 37 was not seen: the grip does not move so little), "Fin…" to 26, "Fi…" to 18,
// "F…" to 14, "…" to 9, and the twenty changes "Apple System Profiler" goes through fall where this puts
// them. A space before the ellipsis is kept ("Apple System …").
function nameIn(name, room) {
  if (textWidth(name) <= room) return name;
  for (let n = name.length - 1; n > 0; n--) {
    const some = name.slice(0, n);
    if (textWidth(some) + ELLIPSIS <= room) return `${some}…`;
  }
  return room > ELLIPSIS ? "…" : null;
}

// A palette's height in real pixels at zoom `z`, shadow and all, from when it was last measured (at
// whatever zoom that was); a guess before it has been.
function paletteTall(name, z) {
  const size = shared(`sosumi.wm.size.${name}`);
  return size ? (size.h * z) / (size.z || z) : 170 * z;
}

// A colour chosen with what the desktop has, starting from $1 ("#rrggbb"); leaves with 5 if it has nothing.
const PICK_COLOR = `
if command -v zenity >/dev/null 2>&1; then zenity --color-selection --color="$1"
elif command -v kdialog >/dev/null 2>&1; then kdialog --getcolor --default "$1"
elif command -v yad >/dev/null 2>&1; then yad --color --init-color="$1"
elif command -v hyprpicker >/dev/null 2>&1; then hyprpicker -f hex -q
else exit 5
fi
`;

/** What such a program said, as "#rrggbb": it may say "#rrggbb", "#rrrrggggbbbb" or "rgb(r,g,b)". Null if it said none of them. */
export function colorFrom(text) {
  const t = String(text ?? "").trim().split("\n").pop().trim();
  const hex = /^#([0-9a-f]{6}|[0-9a-f]{12})$/i.exec(t)?.[1];
  if (hex) return `#${(hex.length === 6 ? hex : [0, 4, 8].map((i) => hex.slice(i, i + 2)).join("")).toLowerCase()}`;
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(t);
  return rgb ? `#${rgb.slice(1, 4).map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0")).join("")}` : null;
}

export default class MenuBar {
  init(_p, cx) {
    this.now = new Date();
    this.showDate = false;
    const tick = (cx) => {
      this.now = new Date();
      cx.notify();
    };
    cx.timer.after(60000 - (Date.now() % 60000) + 50, (cx) => {
      tick(cx);
      cx.timer.every(60000, tick);
    });
    // The Control Strip's Energy module (strip.js): while this Mac is to be kept awake, always or because an
    // agent is working, `caffeinate` is asked for a minute and a half, every 45 seconds. Left alone it lapses.
    this.working = false; // is any agent working, as the last drawing found
    cx.timer.every(45000, () => this.keepAwake());
    // Audion (audion.js): while it runs, the player is asked what it is doing, about once a second.
    cx.timer.every(250, () => audionListens());
    // With its seconds showing, or its separators flashing, the clock is drawn every second (the Date &
    // Time control panel: clock.js). everySecond is what the last drawing found set.
    cx.timer.every(1000, (cx) => {
      if (this.everySecond) tick(cx);
    });
    // The battery (battery.js): asked of the system now, and four times a minute after, so that the adapter going
    // in or out shows soon. The bar is drawn again only when the answer is a new one. What system this
    // is asked at each reading, not here: as Herdr starts there is no window yet to say so, and asked once
    // here the battery was never read at all (25 Nov). Until a window says, it is asked again every second.
    this.battery = null;
    if (!checking()) {
      const ask = (cx) => {
        const platform = appWindow()?.platform;
        if (!platform) return void cx.timer.after(1000, ask);
        if (platform !== "macos" && platform !== "linux") return;
        cx.spawn(async (cx) => {
          const now = await readBattery(platform);
          if (sameBattery(now, this.battery)) return;
          this.battery = now;
          keepBattery(now); // for the Control Strip's Battery Monitor (strip.js)
          stripChanged();
          cx.notify();
        });
      };
      ask(cx);
      cx.timer.every(15000, (cx) => appWindow()?.platform && ask(cx));
    }
    // How many pixels of the display one of Herdr's is (kit.js: device), for the sums that keep lines whole.
    if (!checking()) cx.spawn(async () => findDevice());
    // A menu left open by the last run has no overlay any more.
    if (shared("sosumi.menu")) setShared("sosumi.menu", null);
    // The palettes come up with the layout, unless they were put away.
    if (!checking()) for (const name of PALETTES) if (!paletteHidden(name)) openPalette(name, this.paletteSpot(name));
    if (!checking()) resume();

    // Stickies' notes come back if it was left running, and a folder window if it was left open, as the
    // Finder's did: the window manager shows what should be showing (wm.js), a moment after each time this
    // bar is drawn.
    this.wm = new WindowManager();
    cx.timer.every(60, (cx) => this.pump(cx));
    // Software Update… (Special menu): while it is looking, the bar is drawn again to read how it is going
    // (updates() is current only in the drawing), and what it found is said in an alert.
    this.update = null; // { at: when asked, seen: was it seen looking }
    cx.timer.every(400, (cx) => {
      if (!this.update) return;
      this.updateFound();
      cx.notify();
    });
    // Keys: "sosumi.menu-file" (apple, file, edit, view, special, help,
    // application) opens that menu; "sosumi.about" opens About This
    // Computer, or closes it if it is open (it is one of WINDOWS); "sosumi.shade" rolls the
    // window up to its title bar, or down again; "sosumi.zoom" zooms it
    // to its standard size, or back; "sosumi.size-150" (100, 150, 200)
    // sets Herdr's zoom to exactly that; "sosumi.spaces" and
    // "sosumi.agents" show or hide those palettes;
    // "sosumi.control-panels" opens the Control Panels folder, or closes
    // it, and "sosumi.appearance" the Appearance control panel;
    // "sosumi.stickies" starts Stickies or brings it to the front,
    // "sosumi.stickies-new" makes a note, "sosumi.stickies-quit" puts
    // the notes away. ("sosumi.sticky-..." is heard by the front note.)
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        try {
          await this.command(c);
        } catch (e) {
          console.log(`sosumi menubar: ${c} failed: ${e}`);
        }
        cx.notify();
        // Most of these change what should be showing: the window manager follows once the bar has been drawn.
        cx.timer.after(20, (cx) => this.pump(cx));
      }
    });
  }

  // The window manager's turn (wm.js): every 60 ms, and every frame or so while it has something opened
  // and not yet shown.
  pump(cx) {
    bbPending(cx); // the same for BBEdit ("bbedit-open-")
    picturesTurn(); // PictureViewer's windows left open when Herdr was shut: their pictures, read again
    pdfsTurn(); // and Acrobat Reader's, their documents
    infoTurn(); // Get Info's facts, asked for
    readPending(cx); // a file asked for from outside (command: "simpletext-open-"), or double-clicked in a list
    filesTurn(cx); // the folders the Finder's list windows show are read (files.js)
    trashTurn(); // tabs closed into the Trash, put away again, or ended with it (trash.js)
    if (!checking()) this.stick(); // Arrange Windows and Palettes, again, if the screen has changed under an arranged layout
    if (!checking() && !this.welcomed) this.welcome(); // Stickies' welcome notes, the first time the layout comes up (stickies.js)
    if (!this.wm.apply() || this.fast) return;
    this.fast = true;
    cx.timer.after(16, (cx) => {
      this.fast = false;
      this.pump(cx);
    });
  }

  // Stickies' welcome notes (stickies.js): by themselves the first time the layout comes up, once the
  // screen's size is known, and whenever Help > Sosumi’s Welcome Notes asks for them (`again`).
  welcome(again = false) {
    const view = window.viewport_size();
    if (!(view?.width > 0) || !(view?.height > 0)) return false;
    this.welcomed = true;
    const z = zoom();
    return welcome({ w: view.width / z, h: view.height / z }, again);
  }

  command(c) {
    if (c === "wm-pump") return; // only to have the bar drawn and the window manager take its turn
    // The Control Strip's Sound module: Herdr's alert sounds, on or off.
    if (c === "sounds-on" || c === "sounds-off") return void setSounds(c === "sounds-on").catch((e) => console.log(`sosumi strip: cannot set the sounds: ${e}`));
    // The Energy module's menu: how this Mac is kept awake. Asked for at once, not at the next turn.
    if (c === "energy-on" || c === "energy-agents" || c === "energy-off") {
      setEnergy(c.slice(7));
      this.keepAwake();
      return;
    }
    // Window > Arrange Windows and Palettes ("sosumi.arrange").
    if (c === "arrange") return this.arrange();
    // File > Page Setup… and Print… in SimpleText and BBEdit (pagesetup.js): "sosumi.setup-page-simpletext",
    // "sosumi.print-bbedit"; "sosumi.print-go-…" is the Print alert's answer. ("page-setup-…" is heard by the box.)
    if (c.startsWith("setup-page-")) return openPageSetup(c.slice(11));
    if (c.startsWith("print-go-")) return void printDocument(c.slice(9)).catch((e) => console.log(`sosumi print: ${e}`));
    if (c === "print-simpletext" || c === "print-bbedit" || c === "print-pictureviewer" || c === "print-acrobat") return void askPrint(c.slice(6)).catch((e) => console.log(`sosumi print: ${e}`));
    // The Control Strip, for keys: shut or opened, or a module's menu brought up (strip.js).
    if (stripCommand(c)) return;
    // A way of writing the date, chosen from the Date & Time control panel's pop-up menu (datetime.js).
    if (c.startsWith("clock-date-")) return setClock({ date: c.slice(11) });
    // Software Update…: Herdr looks, and says what it found only in its own layout's chrome. Here an alert says it.
    if (c === "software-update") {
      this.update = { at: Date.now(), seen: false };
      run("app.check_updates");
      return;
    }
    // The icons on the desktop go back to where they start ("sosumi.desk-reset"): each one's kept place is let go.
    if (c === "desk-reset") {
      for (const it of deskItems()) setShared(`sosumi.desk.at.${it.key}`, null);
      return;
    }
    // Finder, in the application menu: the Finder comes to the front, and its windows with it. A press on
    // the desktop does the same ("sosumi.finder-desk", from desk.js), the desktop being the Finder's:
    // but not the press that puts a menu away.
    if (c === "finder") return this.wm.finderToFront();
    if (c === "finder-desk") {
      if (!menuUp() && !this.asking) this.wm.finderToFront();
      return;
    }
    // The desktop's icons, from the Finder's View menu and the desktop's own (desk.js).
    if (c === "desk-clean-up") return cleanUp();
    // The same for the Control Panels window's icons (folder.js).
    if (c === "panels-clean-up") return cleanUpPanels();
    if (c === "panels-arrange-name") return arrangePanels();
    if (c.startsWith("desk-arrange-")) return arrange(c.slice(13));
    // Open, in the Finder's File menu: what is chosen in the front window, or on the desktop.
    if (c === "finder-open") {
      const top = this.wm.seen.top;
      if (isFinderWindow(top)) return openFile(top);
      if (top === "control-panels") return openPanel();
      return openIcon(this.chosenIcon);
    }
    // A folder on this computer opened in a Finder window of its own, from outside Herdr
    // ("sosumi.finder-open-<hex>": the path as the hex of its UTF-8 bytes, as SimpleText's is, below).
    if (c.startsWith("finder-open-")) {
      const path = decodeURIComponent(c.slice(12).replace(/../g, "%$&")).replace(/\/+$/, "") || "/";
      return perform({ finder: { on: "", path, title: path.split("/").pop() || "/" } });
    }
    // A disk opened, as a double-click on its icon opens it, for a key: "sosumi.disk-here" is this computer's,
    // "sosumi.disk-<machine>" another machine's. Each has its own window; one open already comes forward.
    if (c.startsWith("disk-")) return openIcon(c);
    // The Trash (trash.js): Special > Empty Trash… asks first ("sosumi.trash-empty"), and its OK empties it
    // ("sosumi.trash-empty-now"); File > Put Away brings back the closed tab chosen in the Trash's window.
    if (c === "trash-empty") return askEmptyTrash();
    if (c === "trash-empty-now") return emptyTrash();
    if (c.startsWith("trash-choose-")) return trashChoose(Number(c.slice(13)));
    if (c === "trash-put-away") return trashChosen() ? putAway(trashChosen()) : undefined;
    // Undo, in the Finder's Edit menu: the last move or rename goes back.
    if (c === "finder-undo") return undoLast();
    // Sort List, in the Finder's View menu: its front window, a disk's or a folder's list, by that column.
    if (c === "files-view-icons" || c === "files-view-list") return isFinderWindow(this.wm.seen.top) ? viewAs(this.wm.seen.top, c.slice(11)) : undefined;
    if (c.startsWith("files-sort-")) return isFinderWindow(this.wm.seen.top) ? sortBy(this.wm.seen.top, c.slice(11)) : undefined;
    // Label, in the Finder's File menu and its contextual one: what is chosen in its front window takes that label (0: none).
    if (c.startsWith("files-label-")) return isFinderWindow(this.wm.seen.top) ? labelChosen(this.wm.seen.top, Number(c.slice(12))) : undefined;
    if (c === "shade") {
      toggleShade();
      return;
    }
    if (c === "zoom") {
      toggleZoom();
      return;
    }
    if (c.startsWith("size-")) return setZoom(Number(c.slice(5)) / 100);
    if (c.startsWith("sticky-")) return; // for the front note (sticky.js)
    if (c.startsWith("calc-")) return; // for the Calculator (calculator.js)
    if (c.startsWith("puzzle-")) return; // for the Puzzle (puzzle.js)
    // SimpleText's File > Open…: the system's file box, and the file chosen opens as one double-clicked does.
    if (c === "text-open-box")
      return void pickFiles({ prompt: "Open" })
        .then((picked) => picked?.[0] && openDocument(picked[0], "", picked[0].split("/").pop()))
        .catch((e) => console.log(`sosumi simpletext: open failed: ${e}`));
    if (c.startsWith("text-")) return; // for SimpleText (simpletext.js)
    // PictureViewer (pictureviewer.js). "sosumi.pictureviewer": the program itself, from the Apple menu and the
    // application menu: its front window comes forward, or with none open its Open box comes up (the real one
    // then stood in the menu bar with no window, which a program here cannot). "sosumi.pictureviewer-open-<hex>":
    // a picture to show, from outside Herdr (the mod's bin/pictureviewer sends it), the path as SimpleText's below.
    // "sosumi.pv-…": its menus and keys, for the front picture.
    if (c === "pictureviewer") {
      const first = this.wm.seen.order.find((n) => isDocWindow(n) && programOf(n) === PICTUREVIEWER) ?? docsOf(PICTUREVIEWER)[0]?.name;
      return first ? this.wm.toFront(first) : pictureCommand("open", null);
    }
    if (c.startsWith("pictureviewer-open-")) {
      const path = decodeURIComponent(c.slice(19).replace(/../g, "%$&"));
      return void openPicture(path, "", path.replace(/\/+$/, "").split("/").pop() || path).catch((e) => console.log(`sosumi pictureviewer: ${e}`));
    }
    if (c.startsWith("pv-")) return pictureCommand(c.slice(3), this.wm.seen.top);
    // Acrobat Reader (acrobat.js), the same way: "sosumi.acrobat" the program itself, "sosumi.acrobat-open-<hex>"
    // a PDF to show (the mod's bin/acrobat sends it), "sosumi.ar-…" its menus, buttons and keys.
    if (c === "acrobat") {
      const first = this.wm.seen.order.find((n) => isDocWindow(n) && programOf(n) === ACROBAT) ?? docsOf(ACROBAT)[0]?.name;
      return first ? this.wm.toFront(first) : acrobatCommand("open", null);
    }
    if (c.startsWith("acrobat-open-")) {
      const path = decodeURIComponent(c.slice(13).replace(/../g, "%$&"));
      return void openPdf(path, "", path.replace(/\/+$/, "").split("/").pop() || path).catch((e) => console.log(`sosumi acrobat: ${e}`));
    }
    if (c.startsWith("ar-")) return acrobatCommand(c.slice(3), this.wm.seen.top);
    // File > Get Info (getinfo.js): the Info window of what is chosen in the front Finder list. "sosumi.info-…":
    // its Label pop-up and its Locked box.
    if (c === "get-info") {
      const top = this.wm.seen.top;
      const file = isFinderWindow(top) ? chosenFile(top) : null;
      if (!file) return;
      showInfo(file);
      return this.openWindow("get-info");
    }
    if (c.startsWith("info-")) return infoCommand(c.slice(5));
    if (c === "bb-about") return void openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: BB_ABOUT_WIDTH, props: { role: "bb-about" } });
    if (c.startsWith("bb-")) return; // for BBEdit (bbedit.js)
    // A file to open in BBEdit, from outside Herdr ("sosumi.bbedit-open-<hex>", or "-new-": the mod's
    // bin/bbedit sends it), as SimpleText's below.
    if (c.startsWith("bbedit-open-") || c.startsWith("bbedit-new-")) {
      const fresh = c.startsWith("bbedit-new-");
      const path = decodeURIComponent(c.slice(fresh ? 11 : 12).replace(/../g, "%$&"));
      return void openInBBEdit(path, "", path.replace(/\/+$/, "").split("/").pop() || path, fresh);
    }
    // Audion's menus, and a file or folder for it to play from outside Herdr ("sosumi.audion-open-<hex>":
    // the mod's bin/audion sends it). Heard here, since the face may not be showing (audion.js).
    if (c.startsWith("audion-")) {
      // The Stream Guide (audionguide.js): its window, and what its rows and the Playlist menu ask of it.
      if (c === "audion-guide") return this.openWindow("audion-guide");
      if (c.startsWith("audion-guide-")) return void guideCommand(c.slice(7)); // (the rest are heard by the window)
      if (c.startsWith("audion-open-") || c.startsWith("audion-stream-") || c.startsWith("audion-addface-")) this.openWindow("audion");
      return audionCommand(c.slice(7));
    }
    // A file to open in SimpleText, from outside Herdr ("sosumi.simpletext-open-<hex>", or "-new-" for a file
    // that is not there yet: the mod's bin/simpletext sends it). A command carries nothing but its name, so
    // the file's path is in the name, as the hex of its UTF-8 bytes. The bar itself reads it (pump), since
    // no window that reads may be open.
    if (c.startsWith("simpletext-open-") || c.startsWith("simpletext-new-")) {
      const fresh = c.startsWith("simpletext-new-");
      const path = decodeURIComponent(c.slice(fresh ? 15 : 16).replace(/../g, "%$&"));
      return void openDocument(path, "", path.replace(/\/+$/, "").split("/").pop() || path, fresh);
    }
    // The mod's Read Me (Help menu, and the line in About This Computer): Markdown, so in BBEdit, coloured.
    if (c === "read-me") return void openInBBEdit(`${appHome()}/mods/sosumi/Read Me.md`, "", "Read Me.md");
    if (c.startsWith("ap-popup-")) return; // for the Appearance control panel (appearance.js)
    if (c === "stickies") {
      launch();
      run("sosumi.sticky-focus"); // the keys go to the note that is now in front
      return;
    }
    if (c === "stickies-new") return void newSticky();
    if (c === "stickies-welcome") {
      if (!this.welcome(true)) launch(); // all there already: Stickies comes forward with them
      run("sosumi.sticky-focus");
      return;
    }
    if (c === "stickies-quit") return quit();
    if (c.startsWith("stickies-remove-")) return removeSticky(c.slice(16));
    // Save, in the alert that closing a note brings up: its text to a file, and then the note goes.
    if (c.startsWith("stickies-save-")) return void saveAsText(c.slice(14)).catch((e) => console.log(`sosumi stickies: cannot save the note: ${e}`));
    // A press on a window that is behind: it comes to the front.
    if (c.startsWith("wm-front-")) return this.wm.toFront(c.slice(9));
    // A note was dragged: its new place is in the shared values, where the window manager sees it.
    if (c.startsWith("move-sticky-")) return;
    // A font or theme chosen from a menu: the change is waiting in a shared value. A change of theme takes
    // the Appearance control panel's colours with it (the dark terminal has its own selection colour).
    if (c === "look") {
      const change = { ...(shared("sosumi.look") ?? {}) };
      if (change.theme) change.colors = accentColors(change.theme, this.colors.variation, this.colors.highlight);
      return setLook(change);
    }
    // The Appearance control panel: a Variation or a Highlight Color chosen. The mod's own drawing follows
    // the shared value; Herdr's colours follow the layout's file.
    if (c.startsWith("variation-")) return this.setColors({ variation: variationOf(c.slice(10)) });
    // The large system font, chosen in the Appearance control panel's Fonts tab ("sosumi.font-large-Chicago").
    if (c.startsWith("font-large-")) return void this.setLargeFont(c.slice(11)).catch((e) => console.log(`sosumi appearance: font not set: ${e}`));
    // A theme chosen in the Appearance control panel's Themes tab ("sosumi.theme-3": its place in themes.js).
    if (c.startsWith("theme-")) return void this.applyTheme(Number(c.slice(6))).catch((e) => console.log(`sosumi appearance: theme not set: ${e}`));
    if (c === "highlight-other") return void this.pickHighlight().catch((e) => console.log(`sosumi appearance: no colour chosen: ${e}`));
    if (c.startsWith("highlight-")) return this.setColors({ highlight: highlightOf(c.slice(10)) });
    // Close Tab and Close Space as the menus do them, asking in an alert of ours ("sosumi.close-tab",
    // "sosumi.close-space"): for keys, so that Command-W on a space's last tab does not bring up Herdr's box.
    // Rename, in a box of ours ("sosumi.rename-tab", "sosumi.rename-space"), for F2 and Shift-F2.
    if (c === "rename-tab") return askRename("tab", null);
    if (c === "rename-space") return askRename("space", null);
    // Command-W closes the front window, as it did: one of our own windows if that is in front (a note and
    // the Calculator hear the key themselves), the shown tab only when the main window is.
    if (c === "close-tab") {
      const top = this.wm.seen.top;
      if (top === "finder") return; // the Finder is in front, with no window to close
      if (top === "simpletext") return void run("sosumi.text-close"); // it asks first, with changes unsaved
      if (top === "bbedit") return void run("sosumi.bb-close"); // and so does BBEdit
      if (top === "audion") return audionCommand("close"); // the music stops with it
      if (isFinderWindow(top)) return closeList(top); // a disk's window or a folder's: it shrinks back to its icon
      if (isDocWindow(top)) return programOf(top) === PICTUREVIEWER ? pictureCommand("close", top) : programOf(top) === ACROBAT ? acrobatCommand("close", top) : undefined; // a program's document
      if (top && top !== "main" && WINDOWS.includes(top) && top !== "calculator" && top !== "puzzle") return void setShared(`sosumi.${top}.hidden`, true);
      return closeTab(null);
    }
    if (c === "close-space") return askCloseSpace(null);
    // Close Pane as the menus do it ("sosumi.close-pane"), for Command-Shift-W: a pane with something running goes to the Trash.
    if (c === "close-pane") return this.wm.seen.top && this.wm.seen.top !== "main" ? undefined : closePane(null);
    // The Agents palette's order ("sosumi.agents-by-priority", "sosumi.agents-by-space"), for a key.
    if (c === "agents-by-priority" || c === "agents-by-space") return void setShared(AGENT_SORT, c.slice(10));
    // A palette's zoom box, for a key ("sosumi.zoom-spaces", "sosumi.zoom-agents").
    if (c.startsWith("zoom-") && PALETTES.includes(c.slice(5))) return zoomPalette(c.slice(5));
    // A palette was dragged: its new place is in the shared values, so open it again there.
    if (c.startsWith("move-") && PALETTES.includes(c.slice(5))) {
      openPalette(c.slice(5), this.paletteSpot(c.slice(5)));
      return;
    }
    if (PALETTES.includes(c)) {
      togglePalette(c, this.paletteSpot(c));
      return;
    }
    // A folder window: opened (again: it comes to the front), dragged (the window manager sees its new
    // place), or shown and put away by a key.
    if (c.startsWith("move-") && (WINDOWS.includes(c.slice(5)) || isFinderWindow(c.slice(5)) || isDocWindow(c.slice(5)))) return;
    if (c.startsWith("open-") && WINDOWS.includes(c.slice(5))) return this.openWindow(c.slice(5));
    // One of the Finder's list windows, a disk's or a folder's, which is open by now (finderwin.js): it comes to the front.
    if (c.startsWith("open-") && isFinderWindow(c.slice(5))) return this.wm.toFront(c.slice(5));
    // A program's document window, likewise (docwin.js).
    if (c.startsWith("open-") && isDocWindow(c.slice(5))) return this.wm.toFront(c.slice(5));
    if (WINDOWS.includes(c)) {
      if (this.windowOpen[c]) setShared(`sosumi.${c}.hidden`, true);
      else this.openWindow(c);
      return;
    }
    if (!c.startsWith("menu-")) return;
    const key = c.slice(5);
    const build = this.builders()[key];
    if (!build) return;
    this.press(key, build, this.boundsOf(key), key === "application" ? APPLICATION : {});
  }

  // Keeps this Mac from sleeping for the next minute and a half, if that is wanted now (strip.js). The
  // command is put in the background and its output thrown away, so that asking does not wait for it.
  keepAwake() {
    const mode = energyMode();
    const on = appWindow()?.platform;
    if (checking() || (on !== "macos" && on !== "linux")) return;
    if (mode !== "on" && !(mode === "agents" && this.working)) return;
    // A Mac has caffeinate; Linux with systemd has systemd-inhibit, which holds sleep off for as long as the
    // command it is given runs.
    const hold = on === "macos" ? "caffeinate -i -t 90" : 'systemd-inhibit --what=idle:sleep --who=Herdr --why="Sosumi: Energy Settings" --mode=block sleep 90';
    exec("sh", ["-c", `${hold} >/dev/null 2>&1 &`], { timeout: 5000 }).catch((e) => console.log(`sosumi strip: cannot keep the Mac awake: ${e}`));
  }

  // Window > Arrange Windows and Palettes: the main window as its zoom box sizes it, with just the room
  // to its right that the palettes showing need and just the room under it that the Control Strip needs
  // (STANDARD has that: the strip's 23 px and seven); and the palettes down that room from the top, in
  // line with the window's top, four px from the screen's edge and eight from each other.
  // What it would make of a screen of `view` (real pixels) at zoom `z`: the window's four strips of desktop,
  // the palettes showing in their order, the place of each one's left side and the top of the first.
  arrangement(view, z) {
    const open = PALETTES.filter((n) => this.palettesOpen?.includes(n) ?? !paletteHidden(n));
    const widthOf = (n) => (isZoomed(n) ? ZOOMED_WIDTH : PALETTE_WIDTH);
    const wide = Math.max(0, ...open.map(widthOf));
    return {
      pads: { ...STANDARD, right: wide ? wide + 8 : STANDARD.left },
      open,
      x: (n) => Math.round(view.width - (widthOf(n) + 4) * z),
      top: Math.round(((shared("sosumi.desk.bar") ?? 24) + STANDARD.top) * z),
    };
  }

  arrange() {
    const z = zoom();
    const plan = this.arrangement(window.viewport_size(), z);
    setPads(plan.pads);
    let y = plan.top;
    for (const name of plan.open) {
      setShared(`sosumi.${name}.at`, { x: plan.x(name), y: Math.round(y) });
      run(`sosumi.move-${name}`);
      y += paletteTall(name, z) + 8 * z;
    }
  }

  // Is everything where Arrange would put it, on a screen of `view` at zoom `z`? The test is the layout, not
  // whether the command was run: the window's strips to the px, each palette's side within two px of its
  // place, the first one's top likewise, and each one after it under the last one's foot as near as the
  // palettes themselves take for stacked (palette.js: they keep that distance as one grows and shrinks, so
  // a row more or a palette rolled up does not undo it). Anything dragged or sized since is the person's.
  isArranged(view, z) {
    const plan = this.arrangement(view, z);
    for (const side of Object.keys(plan.pads)) {
      const now = shared(`sosumi.desk.${side}`);
      if (typeof now !== "number" || Math.abs(now - plan.pads[side]) > 1) return false;
    }
    let foot = null;
    for (const name of plan.open) {
      const at = shared(`sosumi.${name}.at`);
      if (!at || Math.abs(at.x - plan.x(name)) > 2) return false;
      if (foot === null ? Math.abs(at.y - plan.top) > 2 : at.y - foot < -2 * z || at.y - foot > 16 * z) return false;
      foot = at.y + paletteTall(name, z);
    }
    return true;
  }

  // Arrange Windows and Palettes sticks (Andrew, 2026-11-25): if all is where it would have put it when
  // Herdr's window changes size, or the zoom changes, it is done again for the new size. Every turn of the
  // pump: while the screen is the one last seen, whether the layout is an arranged one is written down
  // ("sosumi.arranged": the screen and zoom it was arranged for, or null), and a screen that is not the one
  // written down is arranged anew. Kept between runs, so a Herdr started in a window of another size than
  // it was quit in is arranged too. The palettes are measured again after a change of zoom, a moment
  // later, so for a second and a half the new arrangement is taken as read, and then made once more.
  stick() {
    const view = window.viewport_size();
    const z = zoom();
    if (!(view?.width > 0) || !(view?.height > 0)) return;
    const kept = shared("sosumi.arranged") ?? null;
    const same = kept && kept.w === view.width && kept.h === view.height && kept.z === z;
    if (this.settling) {
      if (Date.now() < this.settling) return;
      this.settling = 0;
      if (same) this.arrange();
      return;
    }
    if (kept && !same) {
      setShared("sosumi.arranged", { w: view.width, h: view.height, z });
      this.settling = Date.now() + 1500;
      this.arrange();
      return;
    }
    const now = this.isArranged(view, z);
    if (now !== Boolean(kept)) setShared("sosumi.arranged", now ? { w: view.width, h: view.height, z } : null);
  }

  builders() {
    return {
      apple: () => this.appleItems(),
      file: () => this.fileItems(),
      edit: () => this.editItems(),
      view: () => this.viewItems(),
      window: () => this.windowItems(),
      special: () => this.specialItems(),
      "f-file": () => this.finderFileItems(),
      "f-edit": () => this.finderEditItems(),
      "f-view": () => this.finderViewItems(),
      help: () => this.helpItems(),
      application: () => this.applicationItems(),
      "s-file": () => this.stickiesFileItems(),
      "s-edit": () => this.stickiesEditItems(),
      "s-note": () => this.stickiesNoteItems(),
      "c-file": () => [
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.calc-close"] } },
        { sep: true },
        { label: "Quit", shortcut: null, act: { run: ["sosumi.calc-close"] } },
      ],
      "c-edit": () => [
        { label: "Copy", shortcut: { mods: ["cmd"], key: "C" }, act: { run: ["sosumi.calc-copy"] } },
        { label: "Paste", shortcut: { mods: ["cmd"], key: "V" }, act: { run: ["sosumi.calc-paste"] } },
      ],
      // The Puzzle's, as System 7.1 had them. Quit had Command-Q, which is Herdr's here. Of Edit only Clear does
      // anything: it turns the pieces over to the numbers and back (puzzle.js).
      "p-file": () => [
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.puzzle-close"] } },
        { label: "Quit", shortcut: null, act: { run: ["sosumi.puzzle-close"] } },
      ],
      "p-edit": () => [
        { label: "Undo", disabled: true, shortcut: { mods: ["cmd"], key: "Z" } },
        { sep: true },
        { label: "Cut", disabled: true, shortcut: { mods: ["cmd"], key: "X" } },
        { label: "Copy", disabled: true, shortcut: { mods: ["cmd"], key: "C" } },
        { label: "Paste", disabled: true, shortcut: { mods: ["cmd"], key: "V" } },
        { label: "Clear", shortcut: null, act: { run: ["sosumi.puzzle-clear"] } },
      ],
      // PictureViewer's, as its own MENU resources have them and as they were seen (reference/pictureviewer/).
      // Quit had Command-Q, which is Herdr's here, and Print… Command-P. Of Edit only Copy was not dimmed.
      "pv-file": () => [
        { label: "Open…", shortcut: { mods: ["cmd"], key: "O" }, act: { run: ["sosumi.pv-open"] } },
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.pv-close"] } },
        { sep: true },
        { label: "Page Setup…", shortcut: null, act: { run: ["sosumi.setup-page-pictureviewer"] } },
        { label: "Print…", shortcut: null, act: { run: ["sosumi.print-pictureviewer"] } },
        { sep: true },
        { label: "Quit", shortcut: null, act: { run: ["sosumi.pv-quit"] } },
      ],
      "pv-edit": () => [
        { label: "Undo", disabled: true, shortcut: { mods: ["cmd"], key: "Z" } },
        { sep: true },
        { label: "Cut", disabled: true, shortcut: { mods: ["cmd"], key: "X" } },
        { label: "Copy", shortcut: { mods: ["cmd"], key: "C" }, act: { run: ["sosumi.pv-copy"] } },
        { label: "Paste", disabled: true, shortcut: { mods: ["cmd"], key: "V" } },
        { label: "Clear", disabled: true, shortcut: null },
      ],
      "pv-image": () => [
        { label: "Half Size", shortcut: { mods: ["cmd"], key: "0" }, act: { run: ["sosumi.pv-half"] } },
        { label: "Normal Size", shortcut: { mods: ["cmd"], key: "1" }, act: { run: ["sosumi.pv-normal"] } },
        { label: "Double Size", shortcut: { mods: ["cmd"], key: "2" }, act: { run: ["sosumi.pv-double"] } },
        { label: "Fill Screen", shortcut: { mods: ["cmd"], key: "3" }, act: { run: ["sosumi.pv-fill"] } },
        { sep: true },
        { label: "Rotate Left", shortcut: { mods: ["cmd"], key: "[" }, act: { run: ["sosumi.pv-left"] } },
        { label: "Rotate Right", shortcut: { mods: ["cmd"], key: "]" }, act: { run: ["sosumi.pv-right"] } },
        { label: "Flip Horizontal", shortcut: null, act: { run: ["sosumi.pv-flip-h"] } },
        { label: "Flip Vertical", shortcut: null, act: { run: ["sosumi.pv-flip-v"] } },
      ],
      // Acrobat Reader's, as they were seen (reference/acrobat/menu-*.png). What is not built is dimmed.
      // Quit had Command-Q, which is Herdr's here.
      "ar-file": () => [
        { label: "Open…", shortcut: { mods: ["cmd"], key: "O" }, act: { run: ["sosumi.ar-open"] } },
        { sep: true },
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.ar-close"] } },
        { sep: true },
        { label: "Page Setup…", shortcut: { mods: ["shift", "cmd"], key: "P" }, act: { run: ["sosumi.setup-page-acrobat"] } },
        { label: "Print…", shortcut: { mods: ["cmd"], key: "P" }, act: { run: ["sosumi.print-acrobat"] } },
        { sep: true },
        { label: "Document Info", disabled: true, shortcut: null },
        { label: "Preferences", disabled: true, shortcut: null },
        { sep: true },
        { label: "Adobe Online…", disabled: true, shortcut: null },
        { sep: true },
        { label: "Quit", shortcut: null, act: { run: ["sosumi.ar-quit"] } },
      ],
      "ar-edit": () => [
        { label: "Undo", disabled: true, shortcut: { mods: ["cmd"], key: "Z" } },
        { sep: true },
        { label: "Cut", disabled: true, shortcut: { mods: ["cmd"], key: "X" } },
        { label: "Copy", disabled: true, shortcut: { mods: ["cmd"], key: "C" } },
        { label: "Paste", disabled: true, shortcut: { mods: ["cmd"], key: "V" } },
        { label: "Clear", disabled: true, shortcut: null },
        { sep: true },
        { label: "Select All", disabled: true, shortcut: { mods: ["cmd"], key: "A" } },
        { label: "Deselect All", disabled: true, shortcut: { mods: ["shift", "cmd"], key: "A" } },
        { sep: true },
        { label: "Find…", shortcut: { mods: ["cmd"], key: "F" }, act: { run: ["sosumi.ar-find"] } },
        { label: "Find Again", disabled: !acrobatState(this.wm.seen.top)?.found, shortcut: { mods: ["cmd"], key: "G" }, act: { run: ["sosumi.ar-find-again"] } },
        { sep: true },
        { label: "Properties…", disabled: true, shortcut: { mods: ["cmd"], key: "I" } },
      ],
      "ar-document": () => {
        const s = acrobatState(this.wm.seen.top);
        const at = (c, can) => (can ? { act: { run: [`sosumi.ar-${c}`] } } : { disabled: true });
        return [
          { label: "First Page", shortcut: null, ...at("first", s && s.page > 1) },
          { label: "Previous Page", shortcut: null, ...at("prev", s && s.page > 1) },
          { label: "Next Page", shortcut: null, ...at("next", s && s.page < s.pages) },
          { label: "Last Page", shortcut: null, ...at("last", s && s.page < s.pages) },
          { label: "Go To Page…", shortcut: { mods: ["cmd"], key: "N" }, ...at("goto", s && s.pages > 1) },
          { sep: true },
          { label: "Go Back Doc", disabled: true, shortcut: null },
          { label: "Go Back", shortcut: { mods: ["cmd"], key: "←" }, ...at("back", s?.back) },
          { label: "Go Forward", shortcut: { mods: ["cmd"], key: "→" }, ...at("forward", s?.forward) },
          { label: "Go Forward Doc", disabled: true, shortcut: null },
        ];
      },
      "ar-view": () => {
        const s = acrobatState(this.wm.seen.top);
        const go = (c) => (s ? { act: { run: [`sosumi.ar-${c}`] } } : { disabled: true });
        return [
          { label: "Full Screen", disabled: true, shortcut: { mods: ["cmd"], key: "L" } },
          { sep: true },
          { label: "Zoom In", shortcut: { mods: ["cmd"], key: "+" }, ...go("zoom-in") },
          { label: "Zoom Out", shortcut: { mods: ["cmd"], key: "-" }, ...go("zoom-out") },
          { label: "Zoom To…", disabled: true, shortcut: { mods: ["cmd"], key: "M" } },
          { sep: true },
          { label: "Fit in Window", shortcut: { mods: ["cmd"], key: "0" }, checked: s?.mode === "fit", ...go("fit") },
          { label: "Actual Size", shortcut: { mods: ["cmd"], key: "1" }, checked: s?.mode === "actual", ...go("actual") },
          { label: "Fit Width", shortcut: { mods: ["cmd"], key: "2" }, checked: s?.mode === "width", ...go("width") },
          { label: "Fit Visible", shortcut: { mods: ["cmd"], key: "3" }, ...go("width") },
          { sep: true },
          { label: "Rotate View 90° CW", shortcut: { mods: ["shift", "cmd"], key: "+" }, ...go("cw") },
          { label: "Rotate View 90° CCW", shortcut: { mods: ["shift", "cmd"], key: "-" }, ...go("ccw") },
          { sep: true },
          { label: "Single Page", shortcut: null, checked: true, ...go("focus") },
          { label: "Continuous", disabled: true, shortcut: null },
          { label: "Continuous - Facing", disabled: true, shortcut: null },
        ];
      },
      // Window: of its own items only the list of open documents does something here.
      "ar-window": () => [
        { label: "Cascade", disabled: true, shortcut: { mods: ["shift", "cmd"], key: "J" } },
        { label: "Tile", disabled: true, shortcut: null },
        { label: "Close All", shortcut: null, act: { run: ["sosumi.ar-quit"] } },
        { sep: true },
        { label: acrobatState(this.wm.seen.top)?.pane === "bookmarks" ? "Hide Bookmarks" : "Show Bookmarks", shortcut: null, act: { run: ["sosumi.ar-bookmarks"] } },
        { label: acrobatState(this.wm.seen.top)?.pane === "thumbs" ? "Hide Thumbnails" : "Show Thumbnails", shortcut: null, act: { run: ["sosumi.ar-thumbs"] } },
        { sep: true },
        ...docsOf(ACROBAT).map((w) => ({ label: w.title, shortcut: null, checked: w.name === this.wm.seen.top, act: { run: [`sosumi.open-${w.name}`] } })),
      ],
      "s-color": () => this.stickiesColorItems(),
      "au-file": () => this.audionFileItems(),
      // Edit: of its items only Preferences does something here (audionprefs.js).
      "au-edit": () => [{ label: "Preferences…", shortcut: { mods: ["cmd"], key: ";" }, act: { folder: "audion-prefs" } }],
      "au-control": () => this.audionControlItems(),
      "au-playlist": () => this.audionPlaylistItems(),
      // Window: of its items the Stream Guide (audionguide.js). Its name and key are Audion's own.
      "au-window": () => [{ label: "Stream Guide Window", shortcut: { mods: ["cmd"], key: "G" }, act: { run: ["sosumi.audion-guide"] } }],
      // Date & Time's (reference/sweep/date-time-menu-*.png). Quit had Command-Q, which is Herdr's here.
      "dt-file": () => [
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { shared: ["sosumi.date-time.hidden", true] } },
        { label: "Quit", shortcut: null, act: { shared: ["sosumi.date-time.hidden", true] } },
      ],
      "dt-edit": () => [
        { label: "Undo", disabled: true, shortcut: { mods: ["cmd"], key: "Z" } },
        { sep: true },
        { label: "Cut", disabled: true, shortcut: { mods: ["cmd"], key: "X" } },
        { label: "Copy", disabled: true, shortcut: { mods: ["cmd"], key: "C" } },
        { label: "Paste", disabled: true, shortcut: { mods: ["cmd"], key: "V" } },
        { label: "Clear", disabled: true, shortcut: null },
      ],
      "a-file": () => [
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { shared: ["sosumi.appearance.hidden", true] } },
        { sep: true },
        { label: "Quit", shortcut: null, act: { shared: ["sosumi.appearance.hidden", true] } },
      ],
      // SimpleText's File and Edit menus (simpletext.js): of what they held, what does something here. What
      // they held was captured 25 Nov 2026 (reference/sweep/simpletext-menu-*.png). Save and Revert are for a document that has been changed; Close and Quit
      // ask first if it has.
      // File, in the order SimpleText's own had it (reference/sweep/simpletext-menu-file.png). Left out: New
      // and Print One Copy. Revert is ours.
      "t-file": () => [
        { label: "Open…", shortcut: { mods: ["cmd"], key: "O" }, act: { run: ["sosumi.text-open-box"] } },
        { sep: true },
        { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.text-close"] } },
        { label: "Save", disabled: !textDirty(), shortcut: { mods: ["cmd"], key: "S" }, act: { run: ["sosumi.text-save"] } },
        { label: "Save As…", shortcut: null, act: { run: ["sosumi.text-save-as"] } },
        { label: "Revert", disabled: !textDirty(), shortcut: null, act: { run: ["sosumi.text-revert"] } },
        { sep: true },
        // LaserWriter 8's (pagesetup.js). Print had Command-P, which nothing hears here: no key is shown.
        { label: "Page Setup…", shortcut: null, act: { run: ["sosumi.setup-page-simpletext"] } },
        { label: "Print…", shortcut: null, act: { run: ["sosumi.print-simpletext"] } },
        { sep: true },
        { label: "Quit", shortcut: null, act: { run: ["sosumi.text-close"] } },
      ],
      "t-edit": () => {
        const cmd = (key) => ({ mods: ["cmd"], key });
        const off = !textEditable();
        return [
          { label: "Cut", disabled: off, shortcut: cmd("X"), act: { run: ["sosumi.text-cut"] } },
          { label: "Copy", disabled: off, shortcut: cmd("C"), act: { run: ["sosumi.text-copy"] } },
          { label: "Paste", disabled: off, shortcut: cmd("V"), act: { run: ["sosumi.text-paste"] } },
          { label: "Clear", disabled: off, shortcut: null, act: { run: ["sosumi.text-clear"] } },
          { sep: true },
          { label: "Select All", disabled: off, shortcut: cmd("A"), act: { run: ["sosumi.text-select-all"] } },
          { sep: true },
          // As SimpleText's own Edit menu had them (reference/sweep/simpletext-menu-edit.png). Left out: Find
          // Selection, which had Command-H, and the three that went about a document's pages.
          { label: "Find…", shortcut: cmd("F"), act: { run: ["sosumi.text-find"] } },
          { label: "Find Again", shortcut: cmd("G"), act: { run: ["sosumi.text-find-again"] } },
          { label: "Replace…", disabled: off, shortcut: cmd("R"), act: { run: ["sosumi.text-replace"] } },
          { label: "Replace Again", disabled: off, shortcut: cmd("D"), act: { run: ["sosumi.text-replace-again"] } },
        ];
      },
      // BBEdit's menus (bbedit.js): of what they held, what does something here, under the names and keys
      // they had. Not Command-H for Find Selection, which hides Herdr; not Command-Q, which quits it.
      "bb-file": () => {
        const b = bbState();
        return [
          // (New had a menu of its own, which was not captured: Text Document and its key are FROM MEMORY.)
          { label: "New", sub: [{ label: "Text Document", shortcut: { mods: ["cmd"], key: "N" }, act: { run: ["sosumi.bb-new"] } }] },
          { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: { run: ["sosumi.bb-close"] } },
          { sep: true },
          { label: "Save", disabled: !b.dirty, shortcut: { mods: ["cmd"], key: "S" }, act: { run: ["sosumi.bb-save"] } },
          { label: "Save As…", shortcut: null, act: { run: ["sosumi.bb-save-as"] } },
          { label: "Revert to Saved…", disabled: !b.dirty || !b.titled, shortcut: null, act: { run: ["sosumi.bb-revert"] } },
          { sep: true },
          { label: "Page Setup…", shortcut: null, act: { run: ["sosumi.setup-page-bbedit"] } },
          { label: "Print…", shortcut: null, act: { run: ["sosumi.print-bbedit"] } },
          { sep: true },
          { label: "Quit", shortcut: null, act: { run: ["sosumi.bb-close"] } },
        ];
      },
      "bb-edit": () => {
        const off = !bbState().editable;
        const it = (label, c, key, dim = off) => ({ label, disabled: dim, shortcut: key ? { mods: ["cmd"], key } : null, act: { run: [`sosumi.bb-${c}`] } });
        return [it("Cut", "cut", "X"), it("Copy", "copy", "C", false), it("Paste", "paste", "V"), it("Clear", "clear"), { sep: true }, it("Select All", "select-all", "A", false), it("Select Line", "select-line", "L", false)];
      },
      "bb-text": () => {
        const off = !bbState().editable;
        const it = (label, c, key, dim = off) => ({ label, disabled: dim, shortcut: key ? { mods: ["cmd"], key } : null, act: { run: [`sosumi.bb-${c}`] } });
        return [
          it("Balance", "balance", "B", false),
          it("Twiddle", "twiddle", "`"),
          it("Change Case…", "ask-change-case"),
          { sep: true },
          it("Shift Left", "shift-left", "["),
          it("Shift Right", "shift-right", "]"),
          { sep: true },
          it("Remove Line Breaks", "remove-breaks"),
          { sep: true },
          it("Hard Wrap…", "ask-hard-wrap", "\\"),
          { sep: true },
          it("Zap “Gremlins”…", "ask-zap-gremlins"),
          it("Entab…", "ask-entab"),
          it("Detab…", "ask-detab"),
        ];
      },
      "bb-search": () => {
        const off = !bbState().editable;
        const it = (label, c, key, dim = false) => ({ label, disabled: dim, shortcut: key ? { mods: ["cmd"], key } : null, act: { run: [`sosumi.bb-${c}`] } });
        return [
          it("Find…", "ask-find", "F"),
          it("Find Again", "find-again", "G"),
          it("Find Selection", "find-selection"),
          it("Enter Search String", "enter-search", "E"),
          { sep: true },
          it("Replace", "replace", "=", off),
          it("Replace All", "replace-all", null, off),
          it("Replace & Find Again", "replace-find", "T", off),
          { sep: true },
          it("Go To Line…", "ask-go-to-line", "J"),
        ];
      },
      "bb-tools": () => {
        const off = !bbState().editable;
        const it = (label, c, dim = off) => ({ label, disabled: dim, shortcut: null, act: { run: [`sosumi.bb-${c}`] } });
        return [
          it("Add/Remove Line Numbers…", "line-numbers"),
          it("Convert to ASCII…", "ask-convert-ascii"),
          it("Copy Lines Containing…", "ask-copy-lines", false),
          it("Cut Lines Containing…", "ask-cut-lines"),
          it("Educate Quotes", "educate"),
          it("Prefix/Suffix Lines…", "ask-prefix-suffix"),
          it("Reverse Lines", "reverse"),
          it("Sort…", "ask-sort"),
          it("Un/Comment", "uncomment"),
        ];
      },
      "t-font": () => Object.keys(TEXT_FONTS).map((font) => ({ label: font, checked: this.text.font === font, shortcut: null, act: { shared: [FONT_KEY, font] } })),
      // The sizes there is a pixel font for in the font chosen; the others are dimmed.
      "t-size": () => TEXT_SIZES.map((size) => ({ label: `${size} Point`, checked: this.text.size === size, disabled: !TEXT_FONTS[this.text.font][size], shortcut: null, act: { shared: [SIZE_KEY, size] } })),
    };
  }

  /** Room left for the macOS window buttons before the Apple menu. */
  lights() {
    const w = appWindow();
    return w?.platform === "macos" && !w?.fullscreen ? 62 : 2;
  }

  /** Where a title sits in the bar, worked out from the text (for a menu opened by a key). */
  boundsOf(key) {
    // Places given to Herdr are in real pixels; our own sizes are in the units its zoom multiplies.
    const z = zoom();
    if (key === "application") return { x: (this.width ?? 800) - 4 * z, y: z, width: 0, height: 17 * z };
    let x = this.lights();
    for (const [k, label] of this.titles()) {
      const width = label ? PAD[0] + PAD[1] + textWidth(label) : APPLE_PAD[0] + APPLE_PAD[1] + 12;
      if (k === key) return { x: x * z, y: z, width: width * z, height: 17 * z };
      x += width;
    }
    return null;
  }

  /** The titles the bar shows: those of the program in front. */
  titles() {
    return this.frontProgram().titles;
  }

  // Software Update…: what the look found, once it is over. Mac OS 9's Software Update said its result in
  // an alert; the words here are ours (FROM MEMORY that it said the software was up to date: not captured).
  updateFound() {
    const q = this.update;
    const u = this.updates;
    if (!q || !u) return;
    const waited = Date.now() - q.at;
    if (u.checking) {
      q.seen = true;
      if (waited < UPDATE_WAIT) return;
    } else if (u.checks && !q.seen && waited < 2000) return; // not yet begun
    this.update = null;
    const note = (message) => alert({ message, sign: "note", ok: "OK", cancel: false });
    if (!u.checks) return void note(`This copy of Herdr (${u.app.version}) was built from its source, and is not updated by Software Update.`);
    if (u.checking) return void alert({ message: "Software Update is still looking for new software. It will say here when Herdr has an update ready.", sign: "note", ok: "OK", cancel: false });
    if (u.app.ready) return void alert({ message: `Herdr ${u.app.ready} is ready to install. Restart Herdr to update it? Your terminals keep running.`, sign: "note", ok: "Restart", run: ["app.update", {}] });
    if (u.core.error) return void alert({ message: `herdr-core could not be updated: ${u.core.error}`, sign: "stop", ok: "OK", cancel: false });
    if (u.core.ready && u.core.managed) return void note(`herdr-core ${u.core.ready} is available. This copy is kept by ${u.core.managed}, which is where to update it.`);
    if (u.core.ready) return void alert({ message: `herdr-core ${u.core.ready} is available. Update it now? Your terminals keep running.`, sign: "note", ok: "Update", run: ["app.update_core", {}] });
    if (u.checked === null) return void alert({ message: "Software Update could not look for new software. Check the network connection and try again.", sign: "stop", ok: "OK", cancel: false });
    note(`Your software is up to date. This is Herdr ${u.app.version}${u.core.version ? `, with herdr-core ${u.core.version}` : ""}.`);
  }

  // ---- what the menus hold

  // Stickies' menus. Each item speaks to the front note ("sosumi.sticky-...",
  // heard in sticky.js) or to Stickies itself. The key commands shown are the
  // text field's own.
  stickiesFileItems() {
    return [
      { label: "New Note", act: { run: ["sosumi.stickies-new"] } },
      { label: "Close", act: { run: ["sosumi.sticky-close"] } },
      { sep: true },
      { label: "Quit", act: { run: ["sosumi.stickies-quit"] } },
    ];
  }

  stickiesEditItems() {
    const cmd = (key) => ({ mods: ["cmd"], key });
    return [
      { label: "Cut", shortcut: cmd("X"), act: { run: ["sosumi.sticky-cut"] } },
      { label: "Copy", shortcut: cmd("C"), act: { run: ["sosumi.sticky-copy"] } },
      { label: "Paste", shortcut: cmd("V"), act: { run: ["sosumi.sticky-paste"] } },
      { label: "Clear", act: { run: ["sosumi.sticky-clear"] } },
      { sep: true },
      { label: "Select All", shortcut: cmd("A"), act: { run: ["sosumi.sticky-select-all"] } },
    ];
  }

  // The Note menu's two items (textstyle.js, noteinfo.js). The menu itself has not been captured: that these
  // were in it, their order and how they were named there are from memory.
  stickiesNoteItems() {
    return [
      { label: "Text Style…", act: { run: ["sosumi.sticky-style"] } },
      { label: "Note Info…", act: { run: ["sosumi.sticky-info"] } },
    ];
  }

  stickiesColorItems() {
    const now = noteOf(stickiesFront()).color;
    return STICKY_COLORS.map((c) => ({ label: c.label, checked: c.key === now, act: { run: [`sosumi.sticky-color-${c.key}`] } }));
  }

  // Audion's menus (audion.js): of what they held, what does something here, under the names and keys they
  // had and in their order. An item is dim where Audion's was (Stop, Next Track, Previous Track and Mute
  // with nothing playing). From memory: that Play reads Pause while it plays. Quit had Command-Q, which is
  // not shown: here that key quits Herdr, and a menu names only keys that do what it says.
  audionFileItems() {
    return [
      { label: "Open…", shortcut: { mods: ["cmd"], key: "O" }, act: { run: ["sosumi.audion-open"] } },
      { label: "Open Stream…", shortcut: { mods: ["shift", "cmd"], key: "O" }, act: { run: ["sosumi.audion-stream"] } },
      { sep: true },
      // Close closes the front window: the Stream Guide or Preferences alone, or the face, and Audion with it.
      { label: "Close", shortcut: { mods: ["cmd"], key: "W" }, act: ["audion-guide", "audion-prefs"].includes(this.wm.seen.top) ? { shared: [`sosumi.${this.wm.seen.top}.hidden`, true] } : { run: ["sosumi.audion-close"] } },
      { sep: true },
      { label: "Quit", shortcut: null, act: { run: ["sosumi.audion-quit"] } },
    ];
  }

  audionControlItems() {
    const s = playing();
    const going = s.ok && s.state !== "stopped";
    return [
      { label: s.ok && s.state === "playing" ? "Pause" : "Play", disabled: !s.ok || s.total < 1, shortcut: { mods: ["cmd"], key: "`" }, act: { run: ["sosumi.audion-play"] } },
      { label: "Stop", disabled: !going || Boolean(s.remote), shortcut: { mods: ["cmd"], key: "T" }, act: { run: ["sosumi.audion-stop"] } },
      { sep: true },
      { label: "Next Track", disabled: !going || s.total < 2, shortcut: { mods: ["cmd"], key: "]" }, act: { run: ["sosumi.audion-next"] } },
      { label: "Previous Track", disabled: !going || s.total < 2, shortcut: { mods: ["cmd"], key: "[" }, act: { run: ["sosumi.audion-prev"] } },
      { sep: true },
      { label: "Mute", checked: muted(), disabled: (!going && !muted()) || Boolean(s.remote), shortcut: { mods: ["cmd"], key: "-" }, act: { run: ["sosumi.audion-mute"] } },
    ];
  }

  audionPlaylistItems() {
    const s = playing();
    return [
      // Both Audion's own items: here the first keeps what is playing among My Stations, and the second reads
      // the Stream Guide's open folders again (audionguide.js).
      { label: "Add Currently Playing Item", disabled: !s.ok || !s.title || Boolean(s.remote), shortcut: null, act: { run: ["sosumi.audion-guide-add-playing"] } },
      { label: "Refresh", shortcut: { mods: ["shift", "cmd"], key: "G" }, act: { run: ["sosumi.audion-guide-refresh"] } },
      { sep: true },
      { label: "Repeat Playlist", checked: s.repeat === "All", disabled: !s.ok || Boolean(s.remote), shortcut: { mods: ["opt", "cmd"], key: "R" }, act: { run: ["sosumi.audion-repeat-all"] } },
      { label: "Repeat Item", checked: s.repeat === "One", disabled: !s.ok || Boolean(s.remote), shortcut: { mods: ["cmd"], key: "R" }, act: { run: ["sosumi.audion-repeat-one"] } },
      { label: "Shuffle Play", checked: s.shuffle, disabled: !s.ok || Boolean(s.remote), shortcut: null, act: { run: ["sosumi.audion-shuffle"] } },
    ];
  }

  // The Apple menu's mark: the apple, or while an update waits, the apple and Herdr's small icon by turns,
  // a second each. Herdr does the turns itself (a loop, so nothing is drawn again for them): each picture
  // is sent well past clear and past solid, so that it is one or the other but for a twentieth of a second.
  // FROM MEMORY: that the Notification Manager's icon took the apple's place about once a second.
  appleMark() {
    if (!this.waiting) return icon("apple", 12, 15);
    const turn = (el, from, to) => el.loop("opacity", { from, to, period: 2000, easing: "linear" });
    return div()
      .relative()
      .w(12)
      .h(15)
      .child(turn(div().id("mb-apple-a").absolute().left(0).top(0), 11, -10).child(icon("apple", 12, 15)))
      .child(turn(div().id("mb-apple-b").absolute().left(-2).top(0), -10, 11).child(icon("menu-herdr", 16, 16)));
  }

  appleItems() {
    const current = shared("layout");
    return [
      // While BBEdit is in front the first item is its own, as each program's was (reference/bbedit/about/).
      this.frontProgram().name === "BBEdit 5.1"
        ? { label: "About BBEdit…", act: { run: ["sosumi.bb-about"] } }
        : this.frontProgram().name === "PictureViewer"
          ? { label: "About PictureViewer…", act: { run: ["sosumi.pv-about"] } } // (its own name for it: MENU 128)
          : this.frontProgram().name === "Acrobat™ Reader 4.0"
            ? { label: "About Acrobat™ Reader…", act: { run: ["sosumi.ar-about"] } } // (as its Apple menu had it; About Plug-Ins is left out)
            : { label: "About This Computer", act: { about: true } },
      // An update waiting: the alert that offers to restart into it (updateFound).
      ...(this.waiting ? [{ label: `Install ${this.waiting.startsWith("herdr-core") ? this.waiting : `Herdr ${this.waiting}`}…`, act: { run: ["sosumi.software-update"] } }] : []),
      { sep: true },
      // Each with its own icon from Mac OS 9's Apple menu. Control Panels opens the folder (folder.js).
      // In the order Mac OS 9's Apple menu had them (reference/apple-menu-2x.png): by name.
      // Audion was not Apple's and was never in this menu by itself: it is here as a program its owner put
      // in the Apple Menu Items folder to have it to hand, which is how one was started from this menu.
      // Adobe's, which it put in a folder of its own at the disk's top: here to hand, as the rest are (acrobat.js).
      { label: "Acrobat Reader 4.0", icon: "menu-acrobat", act: { run: ["sosumi.acrobat"] } },
      { label: "Audion", icon: "menu-audion", act: { folder: "audion" } },
      // BBEdit likewise: not Apple's, and here as its owner would have put it. Started from here with no
      // file, it has an untitled window to wrangle text in (bbedit.js).
      { label: "BBEdit 5.1", icon: "menu-bbedit", act: { folder: "bbedit" } },
      { label: "Calculator", icon: "menu-calculator", act: { folder: "calculator" } },
      { label: "Chooser…", icon: "menu-chooser", act: { run: ["mod.open", { name: "picker" }] } },
      // The folder, with what is in it as a menu of its own, as the Apple menu showed any folder put in it:
      // chosen itself, it opens (folder.js).
      { label: "Control Panels", icon: "menu-control-panels", act: { folder: "control-panels" }, sub: CONTROL_PANELS.map((p) => ({ label: p.name, shortcut: null, act: p.act })) },
      // Herdr's layouts, of which this is one: a folder among the rest, with the layouts as its menu and the
      // one showing checked (Andrew, 2026-11-25; they had a part of the menu to themselves before). Ours:
      // Mac OS 9 had no such folder. Chosen itself it opens the Appearance control panel, whose Appearance
      // pop-up chooses among the same. Its picture is the Finder's small folder.
      { label: "Herdr Layouts", icon: "list-folder", act: { folder: "appearance" }, sub: layouts().map((n) => ({ label: LAYOUT_NAMES[n] ?? n, checked: n === current, shortcut: null, act: { run: ["layout.switch", { name: n }] } })) },
      { label: "Key Caps…", icon: "menu-key-caps", act: { run: ["app.help"] } },
      // QuickTime's, which Mac OS 9 kept in Applications: here to hand, as the rest are (pictureviewer.js).
      { label: "PictureViewer", icon: "menu-pictureviewer", act: { run: ["sosumi.pictureviewer"] } },
      // System 7's, which Mac OS 9 no longer had: here as its owner kept it (puzzle.js).
      { label: "Puzzle", icon: "menu-puzzle", act: { folder: "puzzle" } },
      // Every program of the mod is in this menu (Andrew, 2026-11-25): one added later goes here too, by
      // name. Started from here SimpleText has its empty window, to type in and Save As (simpletext.js).
      { label: "SimpleText", icon: "menu-simpletext", act: { folder: "simpletext" } },
      { label: "Stickies", icon: "menu-stickies", act: { run: ["sosumi.stickies"] } },
    ];
  }

  fileItems() {
    return [
      { label: "New Space", act: { run: ["space.new"] } },
      { label: "New Tab", act: { run: ["tab.new"] } },
      { label: "Add Machine…", act: { run: ["mod.open", { name: "machine-add" }] }, shortcut: null },
      { sep: true },
      // Command-W closes the front window: Changes, while that is in front (see "close-tab").
      this.wm.seen.top === "changes"
        ? { label: "Close Window", shortcut: shortcutFor("sosumi.close-tab") ?? shortcutFor("tab.close"), act: { run: ["sosumi.close-tab"] } }
        : { label: "Close Tab", shortcut: shortcutFor("sosumi.close-tab") ?? shortcutFor("tab.close"), act: { closeTab: null } },
      { label: "Close Pane", shortcut: shortcutFor("sosumi.close-pane") ?? shortcutFor("pane.close"), act: { closePane: null } },
      { sep: true },
      { label: "Rename Tab…", shortcut: shortcutFor("tab.rename"), act: { rename: ["tab", null] } },
      { label: "Rename Space…", shortcut: shortcutFor("space.rename"), act: { rename: ["space", null] } },
      { sep: true },
      { label: "Quit", act: { run: ["app.quit"] } },
    ];
  }

  editItems() {
    return [
      { label: "Copy", act: { run: ["terminal.copy"] } },
      { label: "Paste", act: { run: ["terminal.paste"] } },
      { label: "Select All", act: { run: ["terminal.select_all"] } },
      { sep: true },
      { label: "Find…", act: { run: ["terminal.search"] } },
    ];
  }

  viewItems() {
    const now = terminalFont();
    return [
      { label: "Split Right", act: { run: ["pane.split", { direction: "right" }] } },
      { label: "Split Down", act: { run: ["pane.split", { direction: "down" }] } },
      { label: "Zoom Pane", act: { run: ["pane.zoom"] } },
      { label: shaded() ? "Roll Window Down" : "Roll Window Up", act: { shade: true } },
      { sep: true },
      { label: "Next Tab", act: { run: ["tab.next"] } },
      { label: "Previous Tab", act: { run: ["tab.prev"] } },
      { label: "Next Space", act: { run: ["space.next"] } },
      { label: "Previous Space", act: { run: ["space.prev"] } },
      { sep: true },
      // How the Agents palette is ordered, as the Finder's View menu chose a window's view.
      ...sortItems(),
      { sep: true },
      // How the headers of a split tab's panes are drawn (kit.js: paneFace). An experiment.
      { label: "Pane Titles in Geneva", checked: paneTitles() === "geneva", shortcut: null, act: { shared: [PANE_TITLES, "geneva"] } },
      { label: "Pane Titles in Charcoal", checked: paneTitles() === "charcoal", shortcut: null, act: { shared: [PANE_TITLES, "charcoal"] } },
      { sep: true },
      { label: "Bigger", act: { run: ["app.zoom_in"] } },
      { label: "Smaller", act: { run: ["app.zoom_out"] } },
      { sep: true },
      // Only these sizes are pixel-exact (see EXACT_SIZES); Bigger and Smaller go in tenths.
      ...EXACT_SIZES.map((z) => ({
        label: z.label,
        checked: Math.abs(zoom() - z.zoom) < 0.01,
        shortcut: z.zoom === 1 ? shortcutFor("app.zoom_reset") : null,
        act: { zoom: z.zoom },
      })),
      { sep: true },
      // The terminal's text, as a classic Size menu would offer it.
      ...TERMINAL_FONTS.flatMap((f) => [...(f.group ? [{ sep: true }] : []), { label: f.label, shortcut: null, checked: now.family === f.family && now.size === f.size, act: { font: { family: f.family, size: f.size } } }]),
      { sep: true },
      { label: SMOOTH_TYPE, shortcut: null, checked: !now.family, act: { smooth: true } },
      { sep: true },
      ...TERMINAL_THEMES.map((t) => ({ label: t.label, checked: terminalTheme() === t.theme, act: { theme: t.theme } })),
    ];
  }

  // The Finder's File menu: of what it held, what there is something here to do with. Open opens what is
  // chosen in the front window (a file or folder in a disk's list, a control panel), or on the desktop when
  // no window of the Finder's is in front. Their names are Mac OS 9's; that Command-O was Open's key is
  // from memory, and no key is bound to it here.
  finderFileItems() {
    const top = this.wm.seen.top;
    const chosen = isFinderWindow(top) ? fileChosen(top) : top === "control-panels" ? panelChosen() : top === "finder" ? Boolean(this.chosenIcon) : false;
    // Label: for a file or a folder chosen in a list. Where it stood in the menu is the recording's
    // (reference/finder-recording/t35.2.png): in the group after Close Window, under Get Info.
    const label = isFinderWindow(top) ? chosenLabel(top) : null;
    return [
      { label: "Open", disabled: !chosen, shortcut: null, act: { run: ["sosumi.finder-open"] } },
      // Get Info: for a file or a folder chosen in a list (getinfo.js). Mac OS 9's was a menu of three; this is
      // its General Information, which had Command-I.
      { label: "Get Info", disabled: label === null, shortcut: null, act: { run: ["sosumi.get-info"] } },
      ...(label === null ? [{ label: "Label", disabled: true, shortcut: null }] : [{ label: "Label", sub: labelItems(label) }]),
      // Put Away: the closed tab chosen in the Trash's window goes back where it was (trash.js). Mac OS 9 had it
      // in this menu, after Label (reference/infinite-mac/menu-file.png), with Command-Y, which is not bound here.
      { label: "Put Away", disabled: !(top === "trash" && trashChosen()), shortcut: null, act: { run: ["sosumi.trash-put-away"] } },
      { sep: true },
      { label: "Close Window", disabled: top === "finder", shortcut: shortcutFor("sosumi.close-tab") ?? shortcutFor("tab.close"), act: { run: ["sosumi.close-tab"] } },
    ];
  }

  // The Finder's Edit menu: Undo, for the last move or rename in a list (files.js: undoLast), named for what
  // it would undo; "Can’t Undo", dimmed, with nothing to undo, as Mac OS 9's menus said it. No key is shown:
  // Command-Z is the terminals'.
  finderEditItems() {
    const u = undoable();
    return [u ? { label: `Undo ${u.what} of “${u.name}”`, shortcut: null, act: { run: ["sosumi.finder-undo"] } } : { label: "Can’t Undo", disabled: true, shortcut: null }];
  }

  // The Finder's View menu is about the front window, as it was: a disk's list is sorted from it (Sort List,
  // which stood where Arrange does for a window of icons: FROM MEMORY, not captured); the desktop's icons are
  // cleaned up and arranged from it when no window of the Finder's is in front (as from the desktop's own
  // menu, at any time: desk.js). A folder window's icons are put in order from it too (folder.js).
  finderViewItems() {
    const top = this.wm.seen.top;
    if (isFinderWindow(top)) {
      const now = sortNow(top);
      // as Icons and as List head the menu, the one in use checked, as in Mac OS 9.0 (reference/infinite-mac/
      // menu-view.png; as Buttons, as Window and as Pop-up Window are not built). Under them a window of icons
      // has Arrange where a list has Sort List: ours are always kept arranged, by what the list is sorted by.
      const as = viewNow(top);
      return [
        { label: "as Icons", checked: as === "icons", shortcut: null, act: { run: ["sosumi.files-view-icons"] } },
        { label: "as List", checked: as === "list", shortcut: null, act: { run: ["sosumi.files-view-list"] } },
        { sep: true },
        { label: "Clean Up", disabled: true, shortcut: null },
        { label: as === "icons" ? "Arrange" : "Sort List", sub: SORTS.map((s) => ({ label: s.label, checked: s.key === now, shortcut: null, act: { run: [`sosumi.files-sort-${s.key}`] } })) },
      ];
    }
    // A folder window's icons (folder.js): Clean Up, and Arrange by name, which is the one order they have.
    if (top === "control-panels")
      return [
        { label: "Clean Up", shortcut: null, act: { run: ["sosumi.panels-clean-up"] } },
        { label: "Arrange", sub: [{ label: "by Name", shortcut: null, act: { run: ["sosumi.panels-arrange-name"] } }] },
      ];
    const desk = top === "finder";
    return [
      { label: "Clean Up", disabled: !desk, shortcut: null, act: { run: ["sosumi.desk-clean-up"] } },
      { label: "Arrange", disabled: !desk, sub: ARRANGE },
    ];
  }

  specialItems() {
    // Restart shows only when an update is downloaded and waiting: no item
    // in these menus is there for looks.
    const ready = Boolean(updates()?.app?.ready);
    return [
      // Empty Trash…: the closed tabs in the Trash are ended, after an alert (trash.js). First in the menu, as it was.
      { label: "Empty Trash…", disabled: !trashed().length, shortcut: null, act: { run: ["sosumi.trash-empty"] } },
      { sep: true },
      { label: "Software Update…", act: { run: ["sosumi.software-update"] } },
      { sep: true },
      { label: "Sleep", act: { run: ["window.minimize"] } },
      ...(ready ? [{ label: "Restart to Update", act: { run: ["app.update"] } }] : []),
      { label: "Shut Down", act: { run: ["app.quit"] }, shortcut: null },
    ];
  }

  helpItems() {
    return [
      // Whose work this is, and that it comes with no promises: the mod's own Read Me, in BBEdit.
      { label: "Sosumi Read Me", act: { run: ["sosumi.read-me"] } },
      { sep: true },
      { label: "Keys", act: { run: ["app.help"] } },
      { label: "Command Palette", act: { run: ["app.palette"] } },
      { sep: true },
      { label: "Welcome", act: { run: ["app.welcome"] } },
      // Ours: Stickies' welcome notes again (stickies.js), for whoever threw them away and wants them back.
      { label: "Sosumi’s Welcome Notes", act: { run: ["sosumi.stickies-welcome"] } },
      { label: "What’s New", act: { run: ["app.whats_new"] } },
      { label: "Send Feedback…", act: { run: ["app.feedback"] } },
    ];
  }

  // The Appearance control panel's colours, changed: kept, and Herdr's own made to follow.
  setColors(change) {
    this.colors = { ...this.colors, ...change };
    if (change.variation) setShared("sosumi.variation", change.variation.key);
    if (change.highlight) setShared("sosumi.highlight", change.highlight.key === "other" ? change.highlight.color : change.highlight.key);
    return setLook({ colors: accentColors(this.colors.theme, this.colors.variation, this.colors.highlight) });
  }

  // The large system font: kept for the mod's own drawing (kit.js: largeFont), and written into the layout
  // as its ui_font, which is what Herdr draws its own boxes in.
  async setLargeFont(name) {
    if (!LARGE_FONTS.includes(name)) return;
    setShared("sosumi.font.large", name);
    await setLook({ ui_font: `${name} Pixel 12` });
  }

  // One of Mac OS 9's themes: its Variation, its Highlight Color, its large system font and its desktop,
  // all at once (one writing of the layout's file, so that they cannot fall out of step).
  async applyTheme(i) {
    const t = THEMES[i];
    if (!t) return;
    const p = themeParts(t);
    this.colors = { ...(this.colors ?? { theme: terminalTheme() }), variation: p.variation, highlight: p.highlight };
    setShared("sosumi.variation", p.variation.key);
    setShared("sosumi.highlight", p.highlight.key === "other" ? p.highlight.color : p.highlight.key);
    setShared(PATTERN, p.pattern);
    setShared("sosumi.font.large", p.font);
    await setLook({ colors: accentColors(this.colors.theme, p.variation, p.highlight) ?? null, background: p.background, ui_font: `${p.font} Pixel 12` });
  }

  // "Other..." in the Highlight Color menu: the Mac's own colour picker, starting from the colour now.
  // Off the Mac, whichever of the desktop's own is there: a colour box (zenity, kdialog or yad), or
  // hyprpicker, which takes the colour of a place on the screen that is clicked. None: an alert says so.
  async pickHighlight() {
    // (Asked before the bar was first drawn, as by a key straight after a start, it has not read them yet.)
    this.colors ??= { variation: variation(), highlight: highlight(), theme: terminalTheme() };
    const now = this.colors.highlight.color;
    if (appWindow()?.platform !== "macos") {
      const r = await exec("sh", ["-c", PICK_COLOR, "sh", now], { timeout: 600000 }).catch(() => ({ code: 1, stdout: "" }));
      if (r.code === 5) return void alert({ sign: "note", message: "There is nothing on this computer to choose a colour with.\nInstall zenity, kdialog, yad or hyprpicker, and choose Other… again.", ok: "OK", cancel: false });
      const color = colorFrom(r.stdout);
      if (r.code === 0 && color) await this.setColors({ highlight: highlightOf(color) });
      return;
    }
    const from = [1, 3, 5].map((i) => parseInt(now.slice(i, i + 2), 16) * 257).join(", ");
    const r = await exec("osascript", ["-e", "tell me to activate", "-e", `choose color default color {${from}}`], { timeout: 600000 });
    const parts = r.code === 0 ? r.stdout.split(",").map((n) => Math.round(Number(n) / 257)) : [];
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return;
    await this.setColors({ highlight: highlightOf(`#${parts.map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("")}`) });
  }

  // Opens a folder window, in front; one open already comes to the front.
  openWindow(name) {
    if (!this.windowOpen?.[name]) effect("wopn");
    setShared(`sosumi.${name}.hidden`, false);
    this.wm.toFront(name);
  }

  // Where one of our windows opens the first time: near the top left, over the window, each a step down and right of the last.
  // About This Computer opens in the middle of the screen, a third of the way down.
  windowSpot(name) {
    const z = zoom();
    if (name === "about") {
      const view = window.viewport_size();
      return { x: Math.max(0, Math.round((view.width - ABOUT_WIDTH * z) / 2)), y: Math.max(0, Math.round(view.height / 3 - 60 * z)) };
    }
    // Get Info's first window stood at the screen's top left, 7 px in and 6 under the menu bar (reference/getinfo/file.png).
    if (name === "get-info") return { x: 7 * z, y: 26 * z };
    // BBEdit's first window opened at the top left, under the menu bar (reference/bbedit/bbedit-html.png).
    if (name === "bbedit") return { x: 40 * z, y: 46 * z };
    // The Puzzle, small, beside where the Calculator first stands (ours).
    if (name === "puzzle") return { x: 200 * z, y: 160 * z };
    // Audion's Stream Guide: under where the face first stands, as the playlist window was in the capture.
    if (name === "audion-guide") return { x: 60 * z, y: 220 * z };
    const step = Math.max(0, WINDOWS.indexOf(name)) * 32;
    return { x: (48 + step) * z, y: (64 + step) * z };
  }

  // Where a palette goes the first time: down the desktop to the right of the window.
  paletteSpot(name) {
    const width = this.width ?? window.viewport_size().width;
    const z = zoom();
    return { x: Math.max(0, width - (PALETTE_WIDTH + 5) * z), y: (name === "agents" ? 260 : 28) * z };
  }

  windowItems() {
    return [
      { label: paletteOpen("spaces") ? "Hide Spaces" : "Show Spaces", act: { palette: "spaces" } },
      { label: paletteOpen("agents") ? "Hide Agents" : "Show Agents", act: { palette: "agents" } },
      // The window and the palettes put back in order (arrange).
      { label: "Arrange Windows and Palettes", act: { run: ["sosumi.arrange"] } },
      { sep: true },
      // What git says has changed in the shown space (changes.js): opened, or brought to the front; checked
      // while it is the front window.
      { label: "Changes", checked: this.wm.seen.top === "changes", act: { folder: "changes" } },
      { sep: true },
      ...spaces().map((s) => {
        const color = s.active ? null : statusColor(s.status);
        return {
          label: s.machine ? `${s.name} — ${s.machine}` : s.name,
          checked: s.active,
          mark: color ? "diamond" : undefined,
          markColor: color,
          shortcut: shortcutFor(`space.select:${s.index}`),
          act: { run: ["space.select", { id: s.id }] },
        };
      }),
    ];
  }

  applicationItems() {
    const running = agents();
    // The programs, by name as Mac OS listed them, the one in front checked. Herdr is always running. The
    // others are listed while they have a window: Stickies while it runs, the Calculator and SimpleText while
    // theirs is open. The Finder is always running too.
    const front = this.frontProgram();
    const programs = [
      ...(pdfsOpen() ? [{ label: "Acrobat™ Reader 4.0", icon: "menu-acrobat", act: { run: ["sosumi.acrobat"] } }] : []),
      ...(this.windowOpen.appearance ? [{ label: "Appearance", icon: "menu-appearance", act: { folder: "appearance" } }] : []),
      ...(this.windowOpen.audion ? [{ label: "Audion 3", icon: "menu-audion", act: { folder: "audion" } }] : []),
      ...(this.windowOpen.bbedit ? [{ label: "BBEdit 5.1", icon: "menu-bbedit", act: { folder: "bbedit" } }] : []),
      ...(this.windowOpen.calculator ? [{ label: "Calculator", icon: "menu-calculator", act: { folder: "calculator" } }] : []),
      ...(this.windowOpen["date-time"] ? [{ label: "Date & Time", icon: "menu-date-time", act: { folder: "date-time" } }] : []),
      // The Finder is always running, as it was.
      { label: "Finder", icon: "menu-finder", act: { run: ["sosumi.finder"] } },
      // Going to Herdr leaves the others behind: the main window comes in front of them.
      { label: "Herdr", icon: "menu-herdr", act: { leaveStickies: true } },
      ...(picturesOpen() ? [{ label: "PictureViewer", icon: "menu-pictureviewer", act: { run: ["sosumi.pictureviewer"] } }] : []),
      ...(this.windowOpen.puzzle ? [{ label: "Puzzle", icon: "menu-puzzle", act: { folder: "puzzle" } }] : []),
      ...(this.windowOpen.simpletext ? [{ label: "SimpleText", icon: "menu-simpletext", act: { folder: "simpletext" } }] : []),
      ...(stickiesRunning() ? [{ label: "Stickies", icon: "menu-stickies", act: { run: ["sosumi.stickies"] } }] : []),
    ].map((it) => ({ ...it, checked: it.label === front.name, shortcut: null }));
    return [
      { label: "Hide Herdr", act: { run: ["app.hide"] } },
      { label: "Hide Others", act: { run: ["app.hide_others"] } },
      { label: "Show All", act: { run: ["app.show_all"] } },
      { sep: true },
      ...programs,
      // What runs inside Herdr: its agents, in every space. One that wants you has a diamond; the check mark
      // is the front program's alone.
      ...(running.length ? [{ sep: true }] : []),
      ...running.map((a) => {
        const color = a.focused && front.name === "Herdr" ? null : statusColor(a.status);
        return {
          label: `${a.program?.name ?? a.app ?? "Agent"} — ${a.space_name}`,
          program: a.program ?? null,
          mark: color ? "diamond" : undefined,
          markColor: color,
          shortcut: null,
          // Going to an agent leaves Stickies.
          act: { run: ["agent.focus", { terminal: a.address }], leaveStickies: true },
        };
      }),
    ];
  }

  // The program in front, as the application menu names it: Stickies while one of its notes is the front
  // window, the Calculator and SimpleText while theirs is, the Finder while one of its windows is, and
  // otherwise Herdr, whatever is running in the terminal it shows.
  frontProgram() {
    if (stickiesFront()) return PROGRAMS.stickies;
    return PROGRAMS[programOf(this.wm.seen.top)] ?? PROGRAMS.herdr;
  }

  // ---- opening them

  open(key, build, bounds, o) {
    if (!bounds) return;
    const y = bounds.y + bounds.height + zoom(); // under the bar's shade line; the menu's top outline lies on the bar's black one, as measured
    openMenu(build(), o.right ? { right: bounds.x + bounds.width, y } : { x: bounds.x, y }, { owner: key, minWidth: o.minWidth });
  }

  press(key, build, bounds, o) {
    this.pressed = { key, at: Date.now() };
    const open = shared("sosumi.menu");
    if (open) {
      closeOverlay(open.id);
      setShared("sosumi.menu", null);
      if (open.owner === key) return;
    } else {
      // The press that just closed this title's menu must not open it again.
      const shut = shared("sosumi.menu.shut");
      if (shut && shut.owner === key && Date.now() - shut.at < 250) return;
    }
    this.open(key, build, bounds, o);
  }

  // The button let go on the title it was pressed on. Let go soon, the menu stays up, to be chosen from with
  // another click; held longer than that and let go without having left the title, nothing was wanted, and
  // the menu goes, as Mac OS 9's did. (HELD is ours: Mac OS went by the double-click time.)
  release(key) {
    const was = this.pressed;
    this.pressed = null;
    if (!was || Date.now() - was.at < HELD) return; // (pressed on another title and slid here: the same)
    const open = shared("sosumi.menu");
    if (!open || open.owner !== key) return;
    closeOverlay(open.id);
    setShared("sosumi.menu", null);
  }

  // With a menu open, moving onto another title opens that one.
  slide(key, build, bounds, o) {
    const open = shared("sosumi.menu");
    if (!open || open.owner === key) return;
    closeOverlay(open.id);
    this.open(key, build, bounds, o);
  }

  title(key, content, build, o = {}) {
    const on = shared("sosumi.menu")?.owner === key;
    return div()
      .id(`mb-${key}`)
      .h_full()
      .flex_none()
      .flex()
      .items_center()
      .pl((o.pad ?? PAD)[0])
      .pr((o.pad ?? PAD)[1])
      .text_color(on ? C.selectText : C.black)
      .when(on, (el) => el.bg(C.select))
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        this.press(key, build, e.bounds, o);
      })
      .on_mouse_up("left", () => this.release(key))
      .on_mouse_move((e) => this.slide(key, build, e.bounds, o))
      .child(content(on));
  }

  // ---- the right-hand side

  // The clock, written as the Date & Time control panel has it set (clock.js): a click shows the date
  // instead, and another the time again, as Mac OS 9's did. Its separators, if they flash, are there one
  // second and not the next, keeping their room.
  clock(p) {
    const d = this.now;
    const dark = p.flash && d.getSeconds() % 2 === 1;
    const text = this.showDate
      ? dateText(d, p)
      : h_flex().children(
          // (A space at a piece's end is given as room: a piece's own would not be drawn.)
          timeParts(d, p).map((part) =>
            div()
              .whitespace_nowrap()
              .when(part.text.startsWith(" "), (el) => el.ml(SPACE))
              .when(part.text.endsWith(" "), (el) => el.mr(SPACE))
              .when(Boolean(part.sep) && dark, (el) => el.opacity(0))
              .child(part.text.trim()),
          ),
        );
    return div()
      .id("mb-clock")
      .h_full()
      .flex_none()
      .flex()
      .items_center()
      .pl(8)
      .pr(6) // measured: seven px from the last letter to the grip, one of them the letter's own
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        this.showDate = !this.showDate;
        cx.notify();
      })
      .child(text);
  }

  application() {
    // An agent somewhere else wants attention: a blinking diamond, as when a
    // background application wanted you in Mac OS.
    const waiting = agents().filter((a) => !a.focused && (a.status === "blocked" || a.status === "done"));
    const color = waiting.some((a) => a.status === "blocked") ? C.blocked : C.done;
    const front = this.frontProgram();
    const { travel, d } = this.gripAt(front);
    const name = nameIn(front.name, travel - NAME_GAP - d);
    return this.title(
      "application",
      (on) =>
        h_flex()
          .items_center()
          .when(waiting.length > 0, (el) => el.child(div().mr(6).child(glyph("diamond", 7, 7, on ? C.selectText : color).loop("opacity", { from: 0.15, to: 1, period: 900 }))))
          .child(icon(front.icon, 16))
          // The name's room is what the grip leaves it, to the px, so that the grip stands where the pointer has it.
          .child(
            div()
              .w(travel - d)
              .flex_none()
              .overflow_hidden()
              // (One px less than the gap: our Charcoal draws a letter one px further right than Mac OS 9's did. Seen with "Finder".)
              .when(name !== null, (el) => el.pl(NAME_GAP - 1).whitespace_nowrap().child(name)),
          ),
      () => this.applicationItems(),
      { ...APPLICATION, minWidth: d >= travel ? 0 : APPLICATION.minWidth },
    );
  }

  // How far the grip goes between the front program's name whole and shut away (the name and the gap
  // before it, as measured: 45 px for Finder), and how far along that it stands: at one end or the other,
  // or, while it is held, where the pointer has it (GRIP, in drag.js).
  gripAt(front) {
    const travel = NAME_GAP + textWidth(front.name);
    const held = shared(GRIP);
    if (held && Date.now() - held.at < 6000) return { travel, d: Math.min(Math.max(held.d, 0), travel) };
    return { travel, d: shared("sosumi.application.compact") === true ? travel : 0 };
  }

  // The grip beside the application menu, as in Mac OS 9 (reference/infinite-mac/appmenu-grip-*.png). A
  // press on it and a release shuts the menu's title down to its icon, or opens it again. While the button
  // is down the grip looks pressed and follows the pointer, the name shortened to the room it leaves; but
  // nowhere between is kept: let go, the title is shut if it was open and open if it was shut, wherever the
  // grip was let go (drag.js: gripHandle). At rest: a white line, the four dots, a gray line.
  grip() {
    return gripHandle(
      div()
        .id("mb-grip")
        .flex()
        .flex_none()
        .h_full()
        .child(div().w(1).bg(C.white))
        .child(div().w(1))
        .child(div().pt(3).child(icon("grip", 2, 11)))
        .child(div().w(1))
        // (In Mac OS 9 the bar's white top line is gray for the one px over this gray line. Not drawn: the
        // top line is the bar's border, and a thing laid over it from in here did not show.)
        .child(div().w(1).bg(C.g6)),
      () => ({ travel: this.gripAt(this.frontProgram()).travel, shut: shared("sosumi.application.compact") === true }),
    );
  }

  render() {
    this.width = window.viewport_size().width;
    trashLook(); // what the Trash goes by, read while it is current (trash.js)
    // Read here so that this bar draws again, and its menus are built from what is so, when the front note changes.
    const note = stickiesFront();
    if (note) noteOf(note);
    // The Appearance control panel's colours and the terminal's theme, read while they are current.
    this.colors = { variation: variation(), highlight: highlight(), theme: terminalTheme() };
    // What the window manager goes by, read while it is current.
    this.windowOpen = Object.fromEntries(WINDOWS.map((n) => [n, shared(`sosumi.${n}.hidden`) === false]));
    this.asking = stickiesAsking();
    this.text = textFont(); // SimpleText's font and size, for its menus' check marks
    this.updates = updates(); // how Software Update is going, for updateFound
    // An update that waits to be installed (Herdr's, or a herdr-core that Herdr itself looks after), by its
    // version. Herdr says so in a pill of its own over any layout, which a layout cannot draw or put away.
    // Beside it, what Mac OS 9 did when a program behind had something to say: its small icon flashes in
    // the Apple menu's place (the Notification Manager), and here the Apple menu has an item to install it.
    this.waiting = this.updates?.app?.ready ?? (this.updates?.core?.ready && !this.updates.core.managed ? `herdr-core ${this.updates.core.ready}` : null);
    this.working = agents().some((a) => a.status === "working"); // for the Energy module (keepAwake)
    this.palettesOpen = PALETTES.filter((n) => !paletteHidden(n)); // for arrange
    const clock = clockPrefs(); // how the clock is written (the Date & Time control panel)
    this.everySecond = clock.on && !this.showDate && (clock.seconds || clock.flash);
    this.chosenIcon = shared("sosumi.desk.chosen") ?? null; // the icon chosen on the desktop, for the Finder's Open
    this.wm.look({ up: shaded(), spot: (n) => this.windowSpot(n), palettes: PALETTES.filter((n) => !paletteHidden(n)).map((n) => ({ name: n, at: this.paletteSpot(n) })) });
    const builders = this.builders();
    const titles = this.titles().map(([key, label]) =>
      label ? this.title(key, () => div().child(label), builders[key]) : this.title(key, () => this.appleMark(), builders[key], { pad: APPLE_PAD }),
    );
    const bar = charcoal(h_flex())
      .h(18)
      .w_full()
      .flex_none()
      .items_center()
      .bg(C.g2)
      .border_t(1)
      .border_color(C.white)
      .child(div().w(this.lights()).flex_none())
      .children(titles)
      .child(div().flex_1())
      .when(Boolean(this.battery) && clock.menuBattery, (el) => el.child(battery(this.battery)))
      .when(clock.on, (el) => el.child(this.clock(clock)))
      .child(this.grip())
      .child(this.application())
      .child(div().w(11).flex_none());
    // 20 px: a white line, the bar, a line of shade, a black line.
    return v_flex()
      .id("menubar")
      .size_full()
      .on_size_change((s) => noteBar(s.height))
      // Every press outside the menu bar is heard here: one on the main window brings it to the front, if it
      // is not (wm.js). Not while a menu is down (the window manager asks) or a box of Stickies' is up: a
      // press in those is not a press on what is under them.
      .on_mouse_down_out((e) => {
        if (!this.asking && e.position) this.wm.pressed(e.position);
      })
      .child(bar).child(div().h(1).w_full().flex_none().bg(C.g6)).child(div().h(1).w_full().flex_none().bg(C.black));
  }
}
