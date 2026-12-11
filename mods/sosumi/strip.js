// The Control Strip: the strip of small modules along the foot of the screen, at its left, each a
// picture with an arrow that brings up a menu over it. Only modules that do something here, and for
// which Mac OS 9's own module has been captured:
//
//   Monitor BitDepth     the terminal's colours (it chose how many colours the screen showed)
//   Monitor Resolution   how big everything is: the View menu's three exact sizes
//   Sound Volume         Herdr's alert sounds, on or off (it was a slider for the volume)
//   Energy Settings      keeping this Mac awake: always, while agents work, or not (it had Sleep Now
//                        and the like; what its menu held is from memory, and these are ours)
//   AppleTalk Switch     the machines Herdr can reach: a new space on one, and Add Machine… (it turned
//                        the network on and off)
//   Battery Monitor      this Mac's battery, where Mac OS 9 had it (below). Only on a Mac that has one.
//   Agents               ours, in File Sharing Strip's pictures: the agents that are running, and how
//                        many are waiting for you (below)
//   Spaces               ours, in Location Manager's picture: the spaces, to go to one
//
// Energy Settings was not in the strip that was captured: its picture is its icon's, from the Control
// Strip Modules folder (make_assets.py). Keeping the Mac awake is `caffeinate`, asked for a minute and a
// half at a time by the menu bar's copy of the mod for as long as it is wanted (menubar.js), so that it
// lapses by itself when Herdr is gone.
//
// The tab at its right end shuts it to the tab alone, and opens it again; so does the box at its left
// end, which shuts it. Dragged, the tab makes the strip shorter or longer. All of what follows was watched
// in Mac OS 9.0 itself (Infinite Mac; the captures are reference/infinite-mac/strip-*.png):
//
// - From the press an outline of the strip is there, and its tab end follows the pointer, no further than
//   the strip shut and the strip at its full length (drag.js draws it). The strip itself stays as it is
//   until the button is let go.
// - Let go, the strip takes the nearest length that holds whole modules, counted from the first one
//   showing; nearest to the tab alone, it shuts. A strip shut by a drag opens to its full length at the
//   next click; one shut by a click opens to the length it had.
// - The room the modules have then stays as wide as it was made, and the two arrows scroll the modules
//   through it one at a time: at the press, and again every 400 ms or so while the button is held. An
//   arrow is a raised button with a black arrow while there is more that way, and flat with a gray one
//   while there is not; the right one has more while what is left of the modules is wider than the room.
//   A module wider than what is left of the room is cut off at the right arrow. So, as there, the last
//   press can leave part of the room bare: when the modules that were showing were a px or two wider than
//   the room, the next step scrolls a whole module out. (Ours are 31 px wide, and Energy Settings 33.)
// - The arrows are there at the full length too, both gray. (They were left out here for a while, when
//   the strip could not be shortened and they were only for show: 2026-11-22.)
//
// AppleTalk Switch showed its Mac with a network cable under it while AppleTalk was on, and without
// while it was off: the strip that was captured had it off. Here the cable is there while another
// machine can be reached. The cable is from the module's icon in the Control Strip Modules folder
// (reference/control-strip-modules-folder-2x.png), which shows the same Mac with it.
//
// Measured, from reference/control-strip-volume-slider-2x.png, control-strip-tab-pressed-2x.png,
// control-strip-close-pressed-2x.png and control-strip-menu-2x.png: every piece (make_assets.py: the pieces
// are pictures of the strip itself, 23 px tall with the black line over them); that it stands hard
// against the left and the foot of the screen; the box at its end, a module and the tab while pressed;
// and a module's menu, which is a small one in Geneva 10 with a bullet for what is chosen now, standing
// on its module (kit.js: SMALL_MENU). From Mac OS 9.0 in Infinite Mac, read from the screen's own px
// (reference/infinite-mac/strip-*.png): the strip shut to its tab, the arrows black and pressed, the
// outline of the drag, and that the strip is 24 px tall, not 23: it has a black line down its left and
// along its foot as well as over it (the foot's line runs on under the first nine px of the tab). Those
// two lines are drawn here as a black ground under the pieces, which are the 23 px they were. Not built:
// dragging the strip along the screen's edge (Mac OS 9: the tab dragged with Option held).
//
// Battery Monitor is the module's own, read out of Mac OS 9.0's disk (tools/battery_art.py): its five
// pictures (a battery; one with a bolt, charging; one with a plug, charged; a plug alone; a battery's
// ghost), its consumption gauge with the needle in seven places, the words of its menu (Show or Hide
// Battery Level, Battery Consumption, Time Remaining) and of its help. What the module drew for itself is
// NOT captured, since Infinite Mac's Mac has no battery and the module would not load there: the level
// (here eight bars, FROM MEMORY), where the gauge and the time stood, the time's type, and which of the
// three showed at first. Ours: the line at the head of its menu that says how full it is. What is so
// comes from macOS (battery.js), asked by the menu bar's copy of the mod.
//
// Agents and Spaces are for Herdr, and are not Mac OS 9's: each borrows the pictures of a real module that
// did the nearest thing, read from the same disk. File Sharing Strip showed two faces while "one or more
// users are connected" and a folder on a cable while none were: here the faces while agents are running,
// with the number of them that are waiting for you after it (red while any is blocked, blue for those
// that are only done), and the folder while there are none. Its menu lists them, the most pressing first,
// and goes to the one chosen. Location Manager's module switched between "locations", sets of settings:
// here the spaces. The words in both menus are ours.
//
// CDStrip, the module that played an audio CD, is here Audion's remote: its picture of a disc, and its
// own menu's words, working Audion (below, at CD). Read from the same disk, where it was switched off.
// (Audion had a module of its own, Audion Strip, which is not on that disk.)
//
// It lies on the desktop, at the foot of the screen, and is drawn by the desktop's blocks as the icons
// are (desk.js): each block draws the pieces of it that fall in it. So it is behind the main window where
// that is moved over it, which Mac OS 9's was not: there it floated in front of every window. (An
// overlay window of its own, which could float so, cannot stand within 48 px of the foot of Herdr's
// window: Herdr moves it up.) What is pressed is kept here, in the module, for every block's copy.
// Shared values, all kept by Herdr across restarts: "sosumi.strip.collapsed"; "sosumi.strip.room", how
// many px of modules show (nothing: all of them); "sosumi.strip.first", which module the room starts
// with; and "sosumi.strip.tick", which counts so that every block draws it again.

import { div } from "gpui-kit";
import { settings, machines, agents, spaces } from "herdr";
import { icon, zoom, span, geneva9, statusColor, openMenu, menuSize, menuUp, closeOverlay, shared, setShared, EXACT_SIZES, TERMINAL_THEMES, terminalTheme } from "./kit.js";
import { stripHandle, stripDrag } from "./drag.js";
import { batteryNow } from "./battery.js";
import { audionRuns, playing, queueNow } from "./audion.js";

const key = (what) => `sosumi.strip.${what}`;
export const STRIP_HEIGHT = 24; // a black line, 22 px of cells, a black line
const H = STRIP_HEIGHT;
const PIECE = 23; // a piece's art: the line over it and its cell
const LEFT = 1; // the black line down the strip's left
const END = 14; // the box at its left end, with the line after it
const ARROW = 14; // a scroll arrow, with its line
const TAB = 18;
const FOOT = 9; // how far under the tab the line along the strip's foot runs
const REPEAT = 400; // ms between the steps of an arrow held down (Mac OS 9.0: 370 to 420)

const MODULES = [
  {
    key: "depth",
    art: "strip-depth",
    w: 31,
    tip: "The terminal's colours",
    items: () => TERMINAL_THEMES.map((t) => ({ label: t.label, checked: terminalTheme() === t.theme, shortcut: null, act: { theme: t.theme } })),
  },
  {
    key: "resolution",
    art: "strip-resolution",
    w: 31,
    tip: "How big everything is",
    items: () => EXACT_SIZES.map((s) => ({ label: s.label, checked: Math.abs(zoom() - s.zoom) < 0.01, shortcut: null, act: { zoom: s.zoom } })),
  },
  {
    key: "sound",
    art: "strip-sound",
    w: 31,
    tip: "Alert sounds",
    items: () => {
      const on = settings()?.sounds?.enabled !== false;
      return [
        { label: "Alert Sounds On", checked: on, shortcut: null, act: { run: ["sosumi.sounds-on"] } },
        { label: "Alert Sounds Off", checked: !on, shortcut: null, act: { run: ["sosumi.sounds-off"] } },
      ];
    },
  },
  {
    key: "energy",
    art: "strip-energy",
    w: 33,
    tip: "Keeping this Mac awake",
    items: () => {
      const now = energyMode();
      return [
        { label: "Stay Awake", checked: now === "on", shortcut: null, act: { run: ["sosumi.energy-on"] } },
        { label: "Stay Awake While Agents Work", checked: now === "agents", shortcut: null, act: { run: ["sosumi.energy-agents"] } },
        { label: "Sleep As Usual", checked: now === "off", shortcut: null, act: { run: ["sosumi.energy-off"] } },
      ];
    },
  },
  {
    key: "machines",
    // With its cable while a machine other than this one can be reached.
    art: () => (machines().some((m) => m.name && m.layout !== "unavailable") ? "strip-appletalk-on" : "strip-appletalk"),
    w: 31,
    tip: "The machines Herdr can reach",
    // A machine that cannot be reached is dimmed. Choosing one makes a space on it.
    items: () => [
      ...machines().map((m) => ({ label: m.name || "This Computer", disabled: m.layout === "unavailable", shortcut: null, act: { run: ["space.new", { machine: m.name || "" }] } })),
      { sep: true },
      { label: "Add Machine\u2026", shortcut: null, act: { run: ["mod.open", { name: "machine-add" }] } },
    ],
  },
];

// ---- Battery Monitor
const BATT = { left: 19, arrow: 12, level: { bars: 8, w: 2, gap: 1, h: 9, top: 9 }, gauge: { w: 29, h: 13, top: 7 }, time: { top: 8, each: 6 }, between: 3 };
const BATT_DEFAULTS = { level: true, gauge: false, time: true };
const battShows = () => ({ ...BATT_DEFAULTS, ...(shared(key("battery")) ?? {}) });
// Which of the module's pictures, and which of its help's sentences (STR# 256, the first sentence of each).
function battState(b) {
  if (!b.adapter) return { art: "battery", help: "Your computer is running off its battery." };
  if (b.state === "charging" || b.state === "finishing charge") return { art: "charging", help: "The power adapter is connected and recharging the battery." };
  return { art: "charged", help: "The power adapter is connected to your PowerBook." };
}
// The time as the module would write it, where macOS has an estimate.
const battTime = (b) => (b.remaining ? b.remaining : "");
// What stands between the picture and the arrow: [{ what, x, w }], and how wide it all is.
function battParts(b) {
  const shows = battShows();
  const parts = [];
  let x = BATT.left;
  const add = (what, w) => {
    parts.push({ what, x: x + BATT.between - 1, w });
    x += BATT.between - 1 + w;
  };
  if (shows.level) add("level", BATT.level.bars * (BATT.level.w + BATT.level.gap) - BATT.level.gap);
  if (shows.gauge && b.watts !== null && b.watts !== undefined) add("gauge", BATT.gauge.w);
  if (shows.time && battTime(b)) add("time", battTime(b).length * BATT.time.each);
  return { parts, w: x + BATT.arrow };
}
// The needle's place, 0 to 6, for the watts this Mac is using (ours: the module's own scale is not known).
const GAUGE_STEPS = [3, 6, 10, 15, 22, 32];
const needle = (watts) => GAUGE_STEPS.filter((w) => watts >= w).length;
// The module's cell, drawn: its two halves, the face between them, and on that what is shown.
function battCell(m, w, isDown) {
  const b = batteryNow();
  if (!b) return div();
  const { parts } = battParts(b);
  const d = isDown ? 1 : 0; // pressed, what is on a cell stands a px down and right
  const on = [];
  for (const part of parts) {
    if (part.what === "level") {
      const L = BATT.level;
      const full = b.percent > 0 ? Math.max(1, Math.round((b.percent / 100) * L.bars)) : 0;
      for (let i = 0; i < L.bars; i++)
        on.push(
          div()
            .absolute()
            .left(part.x + d + i * (L.w + L.gap))
            .top(L.top + d)
            .w(L.w)
            .h(L.h)
            .bg(i < full ? "#000000" : isDown ? "#666666" : "#888888"),
        );
    } else if (part.what === "gauge") {
      on.push(div().absolute().left(part.x + d).top(BATT.gauge.top + d).child(icon(`strip-gauge-${needle(b.watts)}`, BATT.gauge.w, BATT.gauge.h)));
    } else {
      on.push(geneva9(div()).absolute().left(part.x + d).top(BATT.time.top + d).whitespace_nowrap().text_color("#000000").child(battTime(b)));
    }
  }
  return longCell(`strip-batt-${battState(b).art}`, w, isDown, on);
}
// A cell longer than its picture: the picture's 19 px (`left`, an icon's name), the cell's face for as far
// as it goes, the arrow's 12 px, and `on` laid over it. Pressed, it is the pressed cell.
function longCell(left, w, isDown, on) {
  const mid = w - BATT.left - BATT.arrow;
  const face = isDown
    ? [
        [0, 1, "#000000"],
        [1, 2, "#404040"],
        [3, PIECE - 5, "#808080"],
        [PIECE - 2, 2, "#c0c0c0"],
      ]
    : [
        [0, 1, "#000000"],
        [1, 1, "#c0c0c0"],
        [2, 1, "#ffffff"],
        [3, PIECE - 5, "#c0c0c0"],
        [PIECE - 2, 1, "#a0a0a0"],
        [PIECE - 1, 1, "#808080"],
      ];
  return div()
    .relative()
    .w(w)
    .h(PIECE)
    .child(div().absolute().left(0).top(0).child(icon(`${left}${isDown ? "-down" : ""}`, BATT.left, PIECE)))
    .children(face.map(([y, h, colour]) => div().absolute().left(BATT.left).top(y).w(mid).h(h).bg(colour)))
    .child(div().absolute().left(w - BATT.arrow).top(0).child(icon(`strip-cell-arrow${isDown ? "-down" : ""}`, BATT.arrow, PIECE)))
    .children(on);
}
const BATTERY = {
  key: "battery",
  draw: battCell,
  w: () => battParts(batteryNow() ?? {}).w,
  tip: () => {
    const b = batteryNow();
    return b ? `Battery Monitor: ${battState(b).help}` : "Battery Monitor";
  },
  // The module's own words (STR# 256, 11 to 16). The first line is ours: what the level and the time say, in words.
  items: () => {
    const b = batteryNow();
    const shows = battShows();
    const flip = (what) => ({ shared: [key("battery"), { ...shows, [what]: !shows[what] }] });
    const said = b ? [`${b.percent}%`, b.state === "charging" && b.remaining ? `${b.remaining} until full` : b.remaining ? `${b.remaining} remaining` : b.adapter ? "power adapter connected" : ""].filter(Boolean).join(", ") : "";
    return [
      ...(said ? [{ label: said, disabled: true, shortcut: null }, { sep: true }] : []),
      { label: shows.level ? "Hide Battery Level" : "Show Battery Level", shortcut: null, act: flip("level") },
      { label: shows.gauge ? "Hide Battery Consumption" : "Show Battery Consumption", shortcut: null, act: flip("gauge") },
      { label: shows.time ? "Hide Time Remaining" : "Show Time Remaining", shortcut: null, act: flip("time") },
    ];
  },
};
// ---- Agents and Spaces
const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const SAID = { blocked: "waiting for you", done: "done", working: "working", idle: "idle" };
// How many are waiting, and in what colour: the blocked, else those that are done and not looked at.
function waiting() {
  const all = agents();
  const blocked = all.filter((a) => a.status === "blocked").length;
  if (blocked) return { n: blocked, colour: statusColor("blocked") };
  const done = all.filter((a) => a.status === "done" && !a.focused).length;
  return done ? { n: done, colour: statusColor("done") } : null;
}
const AGENTS = {
  key: "agents",
  w: () => {
    if (!agents().length) return 31;
    const w = waiting();
    return BATT.left + (w ? BATT.between - 1 + String(w.n).length * BATT.time.each : 0) + BATT.arrow;
  },
  draw: (m, w, isDown) => {
    if (!agents().length) return icon(isDown ? "strip-agents-none-down" : "strip-agents-none", 31, PIECE);
    const wait = waiting();
    const d = isDown ? 1 : 0;
    return longCell(
      "strip-agents-left",
      w,
      isDown,
      wait
        ? [
            geneva9(div())
              .absolute()
              .left(BATT.left + BATT.between - 1 + d)
              .top(BATT.time.top + d)
              .whitespace_nowrap()
              .text_color(wait.colour)
              .child(String(wait.n)),
          ]
        : [],
    );
  },
  tip: () => {
    const n = agents().length;
    const w = waiting();
    return n ? `Agents: ${n} running${w ? `, ${w.n} waiting for you` : ""}` : "Agents: none running";
  },
  // The agents, the most pressing first, each with its status's diamond: chosen, Herdr goes to it.
  items: () => {
    const all = [...agents()].sort((a, b) => (RANK[b.status] ?? 0) - (RANK[a.status] ?? 0));
    if (!all.length) return [{ label: "No Agents Running", disabled: true, shortcut: null }];
    return all.map((a) => ({
      label: `${a.pane_name || a.tab_name || a.title || "Agent"} in ${a.space_name}: ${SAID[a.status] ?? a.status}`,
      mark: statusColor(a.status) ? "diamond" : undefined,
      markColor: statusColor(a.status),
      shortcut: null,
      act: { run: ["agent.focus", { terminal: a.address }] },
    }));
  },
};
const SPACES = {
  key: "spaces",
  art: "strip-spaces",
  w: 31,
  tip: "Spaces: to go to a different space, click here",
  items: () => [
    ...spaces().map((s) => {
      const colour = s.active ? null : statusColor(s.status);
      return { label: s.machine ? `${s.name} \u2014 ${s.machine}` : s.name, checked: s.active, mark: colour ? "diamond" : undefined, markColor: colour, shortcut: null, act: { run: ["space.select", { id: s.id }] } };
    }),
    { sep: true },
    { label: "New Space", shortcut: null, act: { run: ["space.new"] } },
  ],
};

// ---- CDStrip, as Audion's remote
// What the menu shows of a long name.
const short = (name) => (name.length > 40 ? `${name.slice(0, 39)}\u2026` : name);
const CD = {
  key: "cd",
  art: "strip-cd",
  w: 31,
  tip: "Audion: to play, click here and choose an option.",
  // CDStrip's own menu (its MENU 200 and STR# 200): the disc's title, Repeat, PlayMode, Play/Pause, Skip
  // Track, Back Track, Stop, Eject, and the tracks, the one playing with a bullet. Here the title is what
  // Audion is playing, PlayMode's Normal and Shuffle stand in the menu itself (it was a menu of its own,
  // with Program as well), Eject is Audion's eject, which asks for something to open, and the tracks are
  // the items of cliamp's list. AutoPlay and 3D Stereo, which were a CD drive's, are left out. While
  // Audion is not running, the one thing here opens it (ours).
  items: () => {
    if (!audionRuns()) return [{ label: "Open Audion", shortcut: null, act: { run: ["sosumi.open-audion"] } }];
    const p = playing();
    const to = (c) => ({ run: [`sosumi.audion-${c}`] });
    const list = queueNow();
    return [
      { label: short(p.title || (p.total ? "Audion" : "No Items")), disabled: true, shortcut: null },
      { sep: true },
      { label: "Repeat", checked: p.repeat === "All", shortcut: null, act: to("repeat-all") },
      { label: "Normal", checked: !p.shuffle, shortcut: null, act: p.shuffle ? to("shuffle") : {} },
      { label: "Shuffle", checked: p.shuffle, shortcut: null, act: p.shuffle ? {} : to("shuffle") },
      { sep: true },
      { label: p.state === "playing" ? "Pause [Playing]" : p.state === "paused" ? "Play [Paused]" : "Play", disabled: !p.total, shortcut: null, act: to("play") },
      { label: "Skip Track", disabled: !p.total || (Boolean(p.remote) && p.total < 2), shortcut: null, act: to("next") },
      { label: "Back Track", disabled: !p.total || (Boolean(p.remote) && p.total < 2), shortcut: null, act: to("prev") },
      { label: "Stop", disabled: p.state === "stopped" || Boolean(p.remote), shortcut: null, act: to("stop") },
      { label: "Eject", shortcut: null, act: to("open") },
      ...(list.length ? [{ sep: true }] : []),
      ...list.map((name, i) => ({ label: short(name), checked: i === p.index, shortcut: null, act: to(`track-${i}`) })),
    ];
  },
};

// The modules there are now: Battery Monitor first, on a Mac with a battery; then Herdr's own two, and Audion's.
const modules = () => [...(batteryNow() ? [BATTERY] : []), AGENTS, SPACES, CD, ...MODULES];
const widthOf = (m) => (typeof m.w === "function" ? m.w() : m.w);

// Kept by the module, which every copy of the mod shares.
let energy = null; // "on", "agents" or "off": as last set here, else as kept ("sosumi.energy")
/** How this Mac is kept awake: "on" always, "agents" while an agent works, "off" not at all. */
export function energyMode() {
  const kept = energy ?? shared(key("energy"));
  return kept === "on" || kept === "agents" ? kept : "off";
}
/** Sets it ("sosumi.energy-on", "-agents", "-off": the Energy module's menu). */
export function setEnergy(mode) {
  energy = mode;
  setShared(key("energy"), mode);
}

let pressed = null; // the module whose menu is up
let pressedAt = 0;
let opened = { key: null, id: null }; // the last menu brought up: whose it is, and its overlay
let down = null; // "end", "tab", "left" or "right": the one the pointer is down on
let stepped = 0; // when an arrow held down last scrolled
let ticks = 0;
const told = () => setShared(key("tick"), (ticks += 1));
/** Draws the strip again: the battery has changed (menubar.js). */
export const stripChanged = told;

// How wide the modules from `a` up to `b` are, and all of them.
const wide = (a, b = modules().length) => modules().slice(a, b).reduce((n, m) => n + widthOf(m), 0);

// How the strip stands: shut?; the room its modules have, in px; and the first module in it, which is
// never further along than still fills the room.
function standing() {
  const kept = Number(shared(key("room")));
  const ALL = wide(0);
  const room = kept > 0 && kept < ALL ? kept : ALL;
  let first = Math.min(Math.max(Math.round(Number(shared(key("first"))) || 0), 0), modules().length - 1);
  while (first > 0 && wide(first - 1) <= room) first -= 1;
  return { collapsed: shared(key("collapsed")) === true, room, first, more: wide(first) > room };
}

// Where the tab's left edge is with `room` px of modules showing.
const tabAt = (room) => LEFT + END + ARROW + room + ARROW;

// An arrow scrolls the modules by one. With nothing further that way it is let go of.
function step(way) {
  const s = standing();
  if (way === "left" ? s.first === 0 : !s.more) {
    if (down === way) down = null;
    return;
  }
  stepped = Date.now();
  setShared(key("first"), s.first + (way === "left" ? -1 : 1));
}

// The tab has been let go (drag.js). A click shuts the strip, or opens it as it was. Dragged, the strip takes
// the nearest length that holds whole modules from the first one showing (as many as there are after it,
// then the ones before it too), or shuts if the tab alone is nearer; shut so, it forgets its length.
stripDrag.done = (how) => {
  down = null;
  const s = standing();
  if (how?.click) setShared(key("collapsed"), !s.collapsed);
  else if (how) {
    let best = { at: LEFT, room: 0, first: s.first };
    const ALL = wide(0);
    for (let n = 1; n <= modules().length; n++) {
      const first = Math.min(s.first, modules().length - n);
      const room = wide(first, first + n);
      if (Math.abs(how.x - tabAt(room)) < Math.abs(how.x - best.at)) best = { at: tabAt(room), room, first };
    }
    setShared(key("collapsed"), best.room === 0);
    setShared(key("room"), best.room === 0 || best.room >= ALL ? null : best.room);
    setShared(key("first"), best.room === 0 || best.room >= ALL ? 0 : best.first);
  }
  told();
};

// A module's menu, standing on it: `at` is the module's top left, in real pixels. Measured
// (reference/control-strip-menu-2x.png): the menu's left outline is on the line before the module, and
// its bottom outline two px below the strip's top line, so that its shadow lies on the pressed module.
function menu(m, at) {
  const items = m.items();
  const z = zoom();
  const { h } = menuSize(items, true);
  pressed = m.key;
  pressedAt = Date.now();
  opened = { key: m.key, id: openMenu(items, { x: Math.max(0, at.x - z), y: Math.max(0, at.y + (3 - h) * z) }, { small: true }) };
  told();
}

// A press on the module whose menu is up puts the menu away, as a second press on a menu's title does:
// it does not bring it up again. (The press may have put the menu away already, being a press beside it:
// menuUp() is still true for a moment after.) Says whether this was such a press.
function shuts(m) {
  if (opened.key !== m.key || !menuUp()) return false;
  if (opened.id) closeOverlay(opened.id);
  opened = { key: null, id: null };
  pressed = null;
  told();
  return true;
}

/**
 * A module is dark while its menu is up, and no longer; and an arrow held down scrolls again: call now and
 * then (a desktop block's timer does, every 150 ms, each block's for itself).
 */
export function stripSettles() {
  if ((down === "left" || down === "right") && Date.now() - stepped >= REPEAT) step(down);
  if (pressed === null || menuUp() || Date.now() - pressedAt < 400) return;
  pressed = null;
  told();
}

/**
 * For keys: "strip" shuts the strip to its tab, or opens it; "strip-depth" ("strip-resolution",
 * "strip-sound", "strip-energy", "strip-machines", "strip-battery", "strip-agents", "strip-spaces", "strip-cd") brings up that module's menu. Says whether `c` was one of these.
 */
export function stripCommand(c) {
  if (c === "strip") {
    setShared(key("collapsed"), shared(key("collapsed")) !== true);
    return true;
  }
  // "strip-battery-level", "-gauge", "-time": what Battery Monitor's menu does, for a key.
  const part = c.startsWith("strip-battery-") ? c.slice(14) : "";
  if (part in BATT_DEFAULTS) {
    const shows = battShows();
    setShared(key("battery"), { ...shows, [part]: !shows[part] });
    return true;
  }
  const i = c.startsWith("strip-") ? modules().findIndex((m) => m.key === c.slice(6)) : -1;
  if (i < 0) return false;
  if (shuts(modules()[i])) return true;
  // The strip is opened if it is shut, and scrolled until the module is in its room.
  const s = standing();
  let first = Math.min(s.first, i);
  while (first < i && wide(first, i + 1) > s.room) first += 1;
  if (s.collapsed) setShared(key("collapsed"), false);
  if (first !== s.first) setShared(key("first"), first);
  const z = zoom();
  menu(modules()[i], { x: (LEFT + END + ARROW + wide(first, i)) * z, y: window.viewport_size().height - H * z });
  return true;
}

/**
 * The strip's pieces that fall in the rectangle `r` of the screen, each at its place on the screen
 * (view: the screen's size), for a desktop block to put on its sheet. `side` names the block, for ids.
 * Call from render.
 */
export function stripPieces(view, r, side) {
  shared(key("tick")); // drawn again when what is pressed changes
  const s = standing();
  const top = view.h - H;
  if (top >= r.y + r.h || view.h <= r.y) return [];
  const out = [];
  const within = (at, w) => at < r.x + r.w && at + w > r.x;
  // The black line down the strip's left and the one along its foot, which runs on under the tab's first
  // px: a black ground under the pieces, which cover the rest of it.
  const tab = s.collapsed ? LEFT : tabAt(s.room);
  if (within(0, tab + FOOT)) {
    out.push(
      div()
        .id(`strip-${side}-ground`)
        .absolute()
        .left(0)
        .top(top)
        .w(span(0, tab + FOOT))
        .h(H)
        .bg("#000000")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_mouse_down("right", (_e, cx) => cx.stop_propagation()),
    );
  }
  let x = LEFT;
  // A piece `w` px wide, of which `shown` px show (a module the room cuts off).
  const piece = (id, art, w, more, shown = w) => {
    const at = x;
    x += shown;
    if (!within(at, shown)) return;
    // A press on the strip is not a press on the desktop under it, with either button.
    // As wide as reaches the next piece, to the display's pixel (kit.js, "whole pixels").
    const el = div()
      .id(`strip-${side}-${id}`)
      .absolute()
      .left(at)
      .top(top)
      .w(span(at, shown))
      .h(PIECE)
      .overflow_hidden()
      .child(typeof art === "string" ? icon(art, span(at, w), PIECE) : art)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_mouse_down("right", (_e, cx) => cx.stop_propagation());
    out.push(more ? more(el) : el);
  };
  // The box at the end is drawn pressed while the pointer is down on it, and shuts the strip when it is
  // let go on it (a press that is dragged off is let go of). The press and the release are each heard
  // for themselves: a click whose press drew the strip again is not reported.
  const held = (what, el, act) =>
    el
      .on_mouse_up("left", () => {
        if (down !== what) return;
        down = null;
        act?.();
        told();
      })
      .on_hover((over) => {
        if (over || down !== what) return;
        down = null;
        told();
      });
  const pressable = (what, el, act) =>
    held(
      what,
      el.on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        down = what;
        told();
      }),
      act,
    );
  // An arrow with more its way scrolls at the press, and again while it is held (stripSettles). With no
  // more it is flat and gray, and hears nothing.
  const arrow = (way, more) => {
    if (!more) return piece(way, `strip-${way}`, ARROW);
    piece(way, down === way ? `strip-${way}-down` : `strip-${way}-on`, ARROW, (el) =>
      held(
        way,
        el.on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          down = way;
          step(way);
          told();
        }),
      ),
    );
  };
  if (!s.collapsed) {
    piece("end", down === "end" ? "strip-end-down" : "strip-end", END, (el) => pressable("end", el, () => setShared(key("collapsed"), true)));
    arrow("left", s.first > 0);
    // A module is drawn pressed while its menu is up (make_assets.py: strip_down). One that the room is too
    // narrow for is cut off a px short of the room's end, where the black line stands that would have been
    // a module's own (the ground shows there). Room left over when the modules have run out is bare face
    // with that line after it (reference/infinite-mac/strip-scrolled-bare.png).
    const from = x;
    let left = s.room;
    for (const m of modules().slice(s.first)) {
      const mw = widthOf(m);
      const shown = mw <= left ? mw : left - 1;
      if (shown <= 0) break;
      const art = typeof m.art === "function" ? m.art() : m.art;
      piece(
        m.key,
        m.draw ? m.draw(m, mw, pressed === m.key) : pressed === m.key ? `${art}-down` : art,
        mw,
        (el) =>
          el.tooltip(typeof m.tip === "function" ? m.tip() : m.tip).on_mouse_down("left", (e, cx) => {
            cx.stop_propagation();
            if (shuts(m)) return;
            if (e.bounds) menu(m, { x: e.bounds.x, y: e.bounds.y });
          }),
        shown,
      );
      left -= mw;
    }
    if (left > 1 && within(x, left - 1)) {
      out.push(
        div()
          .id(`strip-${side}-bare`)
          .absolute()
          .left(x)
          .top(top + 1)
          .w(span(x, left - 1))
          .h(PIECE - 1)
          .bg("#c0c0c0"),
      );
    }
    x = from + s.room;
    arrow("right", s.more);
  }
  // The tab: pressed from the press until the drag's overlay says the button is up (stripDrag.done).
  piece("tab", down === "tab" ? "strip-tab-down" : "strip-tab", TAB, (el) =>
    stripHandle(el, () => {
      down = "tab";
      told();
      return { tab, least: LEFT, most: tabAt(wide(0)) };
    }).tooltip(s.collapsed ? "Show the Control Strip" : "Hide the Control Strip"),
  );
  return out;
}
