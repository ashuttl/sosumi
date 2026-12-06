// The Trash: where a closed tab, or a closed pane, goes while something is
// still running in it.
//
// Herdr closes a tab by ending what runs in it, and there is no way back. So a
// tab that holds more than shells at their prompt is not closed here: its
// terminals are parked (`terminal.park`: each loses its pane and goes on
// running in herdr-core, history and all), the tab goes when its last pane
// has, and what it was is written down here. That is the Trash's contents:
// the closed tabs, each with the terminals that were in it. Put Away gives
// them panes again (`terminal.keep`) in a tab of the space they came from, or
// of the shown space if that one is gone. A pane closed out of a tab that
// stays (trashPane) is written down the same way, with `pane: true` and its
// one terminal: Put Away sets it beside what is left of its tab, or in a tab
// of its own if that tab has gone. A space's last tab goes to the Trash too,
// and its space closes by itself with it. Empty Trash ends them
// (`terminal.kill`). The window that shows them is trashwin.js; the icon is
// the desktop's (desk.js); the menus are the Finder's (menubar.js).
//
// What is in the Trash is kept in "sosumi.trash", a shared value, which Herdr
// keeps between runs: [{ id, name, tabName, space, spaceName, machine, index,
// at, pane, tab, terminals: [{ id, born, program, cwd }] }]. The terminals themselves
// live in herdr-core and outlast Herdr, so after a restart the list still
// names them and they can still be put away or ended. Without the list they
// would run on unseen: nothing else in Herdr shows a terminal that has no
// pane and no parent.
//
// Only what is written down here is ever ended. Empty Trash goes through the
// list and ends a terminal only if it is still the one that was put in (the
// same address, started at the same moment: `born`) and still has no pane.
// It never looks for parked terminals, and never ends one it did not park.
//
// A terminal leaves the list by itself when it is no longer in the Trash:
// - its program and its shell have ended (core no longer has it live): there
//   is nothing left to keep. Parking turns core's `keep` off, so nothing
//   starts a shell in its place. Taken as gone only after it has been missing
//   for a while with its machine's core answering, so that a core still
//   loading, or a machine out of reach, empties nothing;
// - it has a pane again, given by something other than Put Away (Herdr's own
//   "keep as tab").
// A closed tab with no terminal left leaves the Trash.
//
// What Herdr says of its spaces, panes and terminals is current only in the
// drawing. So the menu bar, which is always there, reads them each time it is
// drawn (trashLook) and takes a turn here several times a second (trashTurn):
// everything below acts on what was last read, and waits for a reading newer
// than its own last step before it takes the next. This module imports
// nothing of the mod's, so that kit.js can use it.

import { run, shared, setShared, machines, panes, spaces, terminals, checking } from "herdr";
import { effect } from "./kit.js";

const KEY = "sosumi.trash";
const WAIT = 8000; // ms: a step that has not shown by then is given up
const GONE = 10000; // ms a terminal must be missing, with its core answering, to be taken as ended
const SETTLE = 120; // ms after a step before what is read is taken to follow it

let list = null; // the Trash's contents, kept here too: a shared value read back outside the drawing can be an old one
let seen = null; // what the menu bar last read: { at, panes, spaces, terms, ready }
let wanted = []; // tabs to close into the Trash: [{ tab, at }], and panes: [{ pane, at }]
let closing = []; // tabs whose terminals are being parked: [{ tab, entry, since, closed, terms }] (a pane's: `terms` only matters)
let putting = []; // closed tabs to put away, by id, in turn
let restoring = null; // the one being put away: { id, step, since, first, tab, rest }
let emptying = null; // Empty Trash, asked for at this time
let woke = 0;
const missing = new Map(); // terminal -> since when core has not had it

const valid = (e) => e && typeof e.id === "string" && Array.isArray(e.terminals);

/** What is in the Trash: the closed tabs, oldest first. In the drawing, it is drawn again when they change. */
export function trashed() {
  const kept = shared(KEY);
  if (list === null) list = Array.isArray(kept) ? kept.filter(valid) : [];
  return list;
}

function keep(next) {
  list = next;
  setShared(KEY, next);
}

// Has the menu bar drawn, and this module take its turn, soon: something here is waiting on a fresh reading.
function wake() {
  const now = Date.now();
  if (now - woke < 100) return;
  woke = now;
  run("sosumi.wm-pump");
}

/** Reads what Herdr says of its spaces, panes and terminals. Call from the menu bar's drawing. */
export function trashLook() {
  const ready = new Set(
    machines()
      .filter((m) => m.layout === "ready")
      .map((m) => m.name ?? ""),
  );
  seen = {
    at: Date.now(),
    panes: panes().map((p) => ({ pane: p.pane, terminal: p.terminal ?? null, tab: p.tab, focused: Boolean(p.focused), program: p.program ?? null, cwd: p.cwd ?? null })),
    spaces: spaces().map((s) => ({ id: s.id, name: s.name, machine: s.machine ?? "", active: s.active, tabs: s.tabs.map((t) => ({ id: t.id, name: t.name, named: t.named, index: t.index })) })),
    terms: new Map(terminals().map((t) => [t.address, { born: t.created_ms ?? null, state: t.state ?? null, program: t.program ?? null }])),
    ready,
  };
}

const slim = (p) => (p ? { key: p.key, name: p.name, icon: p.icon ?? null, tint: Boolean(p.tint), tile: p.tile ?? null, color: p.color ?? null, shell: Boolean(p.shell), agent: Boolean(p.agent) } : null);
const paned = (id) => seen.panes.some((p) => p.terminal === id);
/** Is the terminal `t` of the list still in core, live, and the one that was put in? */
function held(t) {
  const now = seen.terms.get(t.id);
  if (!now || (now.state !== null && now.state !== "live")) return false;
  return t.born === null || now.born === null || now.born === t.born;
}
const busy = (id) => closing.some((c) => c.entry === id) || restoring?.id === id;

/** What a tab is called in the Trash: its own name, else the program in its first pane, as its tab said (kit.js: tabTitle). */
function titleOf(tab, mine) {
  if (tab.named) return tab.name;
  const prog = mine[0]?.program;
  return prog && !prog.shell ? prog.name : `Terminal ${tab.name}`;
}

/**
 * Closes the tab `id` into the Trash. Asked for here, done at the next turn, on a fresh reading. A space's
 * only tab goes too: its space closes by itself when its last pane is parked.
 */
export function trashTab(id) {
  if (!id || wanted.some((w) => w.tab === id) || closing.some((c) => c.tab === id)) return;
  wanted.push({ tab: id, at: Date.now() });
  wake();
}

/**
 * Closes the pane `id` (none: the focused one), at the next turn, on a fresh reading: which pane is focused
 * and what runs in it are read there, not where this is asked (a key's command sees an old reading: a pane
 * just split, or a program just started, is not in it). With something running in it, it goes into the
 * Trash, its tab staying; the only terminal of its tab takes the tab with it. A shell at its prompt, or a
 * mod's pane, is closed as Herdr closes it.
 */
export function trashPane(id) {
  if (wanted.some((w) => "pane" in w && w.pane === (id ?? null))) return;
  wanted.push({ pane: id ?? null, at: Date.now() });
  wake();
}

/** Put Away: the closed tab `id` goes back to a tab of its space, its terminals in panes again. */
export function putAway(id) {
  if (!trashed().some((e) => e.id === id) || putting.includes(id) || restoring?.id === id) return;
  putting.push(id);
  wake();
}

/** Empty Trash: what the closed tabs in it are running is ended, and they are gone. */
export function emptyTrash() {
  effect("ftrs");
  emptying = Date.now();
  wake();
}

/** Is anything here part way through? (The window draws again while it is.) */
export const trashBusy = () => Boolean(wanted.length || closing.length || putting.length || restoring || emptying);

function close(w) {
  let one = null;
  if ("pane" in w) {
    const p = w.pane ? seen.panes.find((x) => x.pane === w.pane) : seen.panes.find((x) => x.focused);
    if (!p) return;
    if (!p.terminal || !p.program || p.program.shell) return void run("pane.close", { pane: p.pane });
    one = p;
  }
  const at = one ? one.tab : w.tab;
  const space = seen.spaces.find((s) => s.tabs.some((t) => t.id === at));
  const tab = space?.tabs.find((t) => t.id === at);
  if (!tab) return;
  const all = seen.panes.filter((p) => p.tab === tab.id && p.terminal);
  // Nothing in it but a mod: closed as Herdr closes it.
  if (!all.length) return void run("tab.close", { id: tab.id });
  // A pane that is not all its tab holds goes alone; its tab's only terminal takes the tab.
  const alone = Boolean(one) && all.length > 1;
  const mine = alone ? [one] : all;
  if (trashed().some((e) => e.terminals.some((t) => mine.some((p) => p.terminal === t.id)))) return; // already on its way
  const now = Date.now();
  const entry = {
    id: `${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    name: alone ? (one.program && !one.program.shell ? one.program.name : "Terminal") : titleOf(tab, mine),
    tabName: !alone && tab.named ? tab.name : null,
    space: space.id,
    spaceName: space.name,
    machine: space.machine,
    index: alone ? tab.index + 1 : tab.index, // a pane put away with its tab gone: a tab of its own, after where that one was
    at: now,
    pane: alone,
    tab: tab.id,
    terminals: mine.map((p) => ({ id: p.terminal, born: seen.terms.get(p.terminal)?.born ?? null, program: slim(p.program), cwd: p.cwd })),
  };
  // Written down first: a terminal is never parked that the list does not name.
  keep([...trashed(), entry]);
  for (const t of entry.terminals) run("terminal.park", { terminal: t.id });
  closing.push({ tab: alone ? null : tab.id, entry: entry.id, since: now, closed: false, terms: entry.terminals.map((t) => t.id) });
}

// A tab being closed: gone once its terminals are parked. One that also held a mod's pane is still there,
// with nothing left in it to end, and is closed. One whose terminals still have their panes after a while
// could not be parked: it stays as it is, and the list lets go of what still has a pane (prune).
function closed(c) {
  if (seen.at < c.since + SETTLE) return false;
  if (!c.tab) return !c.terms.some(paned) || Date.now() - c.since > WAIT; // a pane alone: done when it has no pane
  if (!seen.spaces.some((s) => s.tabs.some((t) => t.id === c.tab))) return true;
  if (!seen.panes.some((p) => p.tab === c.tab && p.terminal)) {
    if (!c.closed) run("tab.close", { id: c.tab });
    c.closed = true;
  }
  return Date.now() - c.since > WAIT;
}

function prune() {
  const now = Date.now();
  let changed = false;
  const next = [];
  for (const e of trashed()) {
    if (busy(e.id)) {
      next.push(e);
      continue;
    }
    const left = e.terminals.filter((t) => {
      if (held(t)) {
        missing.delete(t.id);
        return !paned(t.id); // given a pane by something else: no longer in the Trash
      }
      if (!seen.ready.has(e.machine ?? "")) return true; // its core is not answering: nothing can be told
      if (!missing.has(t.id)) missing.set(t.id, now);
      return now - missing.get(t.id) < GONE;
    });
    if (left.length !== e.terminals.length) changed = true;
    if (left.length) next.push(left.length === e.terminals.length ? e : { ...e, terminals: left });
  }
  if (changed) keep(next);
}

function restore() {
  const r = restoring;
  const entry = trashed().find((e) => e.id === r.id);
  const after = seen.at >= r.since + SETTLE;
  const late = Date.now() - r.since > WAIT;
  const stop = () => {
    restoring = null;
  };
  if (!entry) return stop();
  if (r.step === "start") {
    const space = seen.spaces.find((s) => s.id === entry.space);
    r.since = Date.now();
    r.step = "keep";
    // Back where it was: its space is shown first, and a kept terminal's tab is made in the shown space.
    if (space && !space.active) {
      run("space.select", { id: space.id });
      r.step = "space";
    }
    return;
  }
  if (r.step === "space") {
    if (!after) return;
    if (seen.spaces.find((s) => s.id === entry.space)?.active || late) r.step = "keep";
    return;
  }
  if (r.step === "keep") {
    const alive = entry.terminals.filter((t) => held(t) && !paned(t.id));
    if (!alive.length) return stop(); // nothing of it left to bring back (prune lets it go)
    r.first = alive[0].id;
    r.rest = alive.slice(1).map((t) => t.id);
    // A pane goes back beside what is left of its tab, which is shown; with that tab gone, into a tab of its own.
    const beside = entry.pane ? seen.panes.find((p) => p.tab === entry.tab && p.terminal) : null;
    r.beside = Boolean(beside);
    if (beside) {
      run("tab.select", { id: entry.tab });
      run("pane.focus", { terminal: beside.terminal });
    }
    run("terminal.keep", { terminal: r.first, place: beside ? "right" : "tab" });
    r.since = Date.now();
    r.step = "kept";
    return;
  }
  if (r.step === "kept") {
    const pane = after ? seen.panes.find((p) => p.terminal === r.first) : null;
    if (!pane) return late ? stop() : undefined;
    r.tab = pane.tab;
    if (r.beside) return void (r.step = "more");
    // The new tab is called after its terminal: it takes its own name again, and its place among its space's tabs.
    if (entry.tabName) run("tab.rename", { id: r.tab, name: entry.tabName });
    const space = seen.spaces.find((s) => s.tabs.some((t) => t.id === r.tab));
    const index = Math.max(1, Math.min(entry.index, space?.tabs.length ?? 1));
    // (In its own space only: with that gone it stays where it was made, after the shown tab.)
    if (space && space.id === entry.space && space.tabs.find((t) => t.id === r.tab)?.index !== index) run("tab.move", { id: r.tab, index });
    r.step = "more";
    return;
  }
  if (r.step === "more") {
    if (!r.rest.length) {
      keep(trashed().filter((e) => e.id !== r.id));
      run("sosumi.wm-front-main"); // the tab is shown: Herdr comes in front of the Finder
      return stop();
    }
    // The others beside the first, in the order they were in. (How the tab was divided is not kept.)
    run("pane.focus", { terminal: r.first });
    run("terminal.keep", { terminal: r.rest[0], place: "right" });
    r.since = Date.now();
    r.step = "another";
    return;
  }
  if (r.step === "another") {
    if (after && paned(r.rest[0])) {
      r.rest.shift();
      r.step = "more";
    } else if (late) stop(); // what has its pane leaves the list by itself; the rest stays in the Trash
  }
}

function empty() {
  const keepers = [];
  for (const e of trashed()) {
    if (busy(e.id) || putting.includes(e.id)) {
      keepers.push(e);
      continue;
    }
    // Only a terminal this list put in the Trash, and only while it is still there.
    for (const t of e.terminals) if (held(t) && !paned(t.id)) run("terminal.kill", { terminal: t.id });
  }
  keep(keepers);
}

/** The Trash's turn: several times a second, from the menu bar (menubar.js: pump). */
export function trashTurn() {
  if (checking() || !seen) return;
  trashed();
  const due = wanted.filter((w) => seen.at >= w.at + 20);
  if (due.length) {
    wanted = wanted.filter((w) => !due.includes(w));
    for (const w of due) close(w);
  }
  if (closing.length) closing = closing.filter((c) => !closed(c));
  if (!restoring && putting.length) restoring = { id: putting.shift(), step: "start", since: Date.now() };
  if (restoring) restore();
  if (emptying && seen.at >= emptying + 20) {
    emptying = null;
    empty();
  }
  prune();
  if (trashBusy()) wake();
}

/** What a closed tab is running now, by name: its programs, or its shells if nothing else is left. Call from the drawing. */
export function runningNow(entry) {
  const now = new Map(terminals().map((t) => [t.address, t.program ?? null]));
  const progs = entry.terminals.map((t) => now.get(t.id) ?? t.program).filter(Boolean);
  const names = [...new Set((progs.some((p) => !p.shell) ? progs.filter((p) => !p.shell) : progs).map((p) => p.name))];
  return { names, program: progs.find((p) => !p.shell) ?? progs[0] ?? null };
}
