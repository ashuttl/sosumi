// The Agents palette (see palette.js for what palettes share): every agent
// in every space, as Herdr's own agents list has them. Each button has the
// agent's icon, what it is called, how long since it last changed, and the
// same diamond as elsewhere (red blinking: waiting for you; blue finished;
// orange working). The agent you are in is pressed in. Click one to go to
// it; hold the pointer on it for its title; right-click for its menu.
//
// What an agent is called: its space, then a tab someone named or the
// agent's own title, never a bare tab number unless two would otherwise read
// the same (the rule of Herdr's own list, `labels` below).
//
// Two orders, chosen in the View menu or the palette's contextual menu, as
// the Finder's views were ("sosumi.agents.sort"):
//   priority  grouped by how each is doing, most pressing first: waiting for
//             you, finished, working, idle; the latest change first in each
//   space     grouped by space, in the spaces' order
// Agents pinned to the top (the contextual menu's Pin to Top; Herdr keeps a
// pin on the terminal, so every Herdr shows it) come first, under Pinned.
//
// An agent's sub-agents (terminals it started) are set in under it; one
// takes its parent up the list when it is the more pressing. Click one to
// go to it, or to peek at it if it has no pane.
//
// A heading's disclosure triangle folds its group away; folded, the heading
// says how many are in it and shows the diamond of the most pressing. An
// agent with sub-agents has a triangle of its own, before its icon.
//
// With icons only (the palette's zoom box) a button is the agent's icon and
// its diamond, with what it is called under the pointer; sub-agents are not
// listed, as they are not in Herdr's own list when it is narrow.
//
// The order shown here is the order Next Agent and Previous Agent follow.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, run, setAgentOrder } from "herdr";
import { C, geneva, geneva9, glyph, programIcon, statusColor, popMenu, shared, setShared } from "./kit.js";
import { Palette, PALETTE_WIDTH, isFolded, triangle } from "./palette.js";

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const STATUS = { 4: "blocked", 3: "done", 2: "working", 1: "idle" };
const SECTION = { 4: "Waiting for You", 3: "Finished", 2: "Working", 1: "Idle" };

export const AGENT_SORT = "sosumi.agents.sort";
export const agentSort = () => (shared(AGENT_SORT) === "space" ? "space" : "priority");
/** The two orders, as checked menu items (the View menu, and the palette's own menu). */
export const sortItems = () => [
  { label: "Agents by Priority", checked: agentSort() === "priority", shortcut: null, act: { shared: [AGENT_SORT, "priority"] } },
  { label: "Agents by Space", checked: agentSort() === "space", shortcut: null, act: { shared: [AGENT_SORT, "space"] } },
];

// When each agent last changed state (ms), kept across restarts in a shared value. Finished and idle
// count as one: looking at a finished agent makes it idle, and looking is not the agent doing anything.
// Kept here too, as read once: a shared value just set may read as it was (kit.js).
const CHANGED = "sosumi.agents.changed";
let changed = null;

function track(list, now) {
  if (!changed) {
    const kept = shared(CHANGED);
    changed = kept && typeof kept === "object" && !Array.isArray(kept) ? { ...kept } : {};
  }
  let dirty = false;
  for (const a of list) {
    const s = a.status === "done" ? "idle" : a.status;
    if (changed[a.address]?.s === s) continue;
    changed[a.address] = { s, at: now };
    dirty = true;
  }
  if (!dirty) return;
  // Gone and old. (Gone alone is not enough: right after a start the list is empty.)
  const listed = new Set(list.map((a) => a.address));
  for (const [k, c] of Object.entries(changed)) if (!listed.has(k) && now - c.at > 30 * 86400000) delete changed[k];
  setShared(CHANGED, { ...changed });
}

const since = (a) => changed?.[a.address]?.at ?? 0;

function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

// Drops what an agent puts before its title: a status glyph or spinner and the separator after it
// ("✦  Working", "⠋ - Thinking"), and Codex's blinking "[ ! ] " / "[ . ] " mark. Stops at an opening
// bracket or quote, so a title that starts with one ("[web] login") keeps it.
const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

// The pane that speaks for each tab: its first agent, else its focused terminal, else its first.
function leadPanes(all) {
  const leads = new Map();
  for (const p of all) {
    if (!p.terminal) continue;
    const current = leads.get(p.tab);
    if (!current || (!current.program?.agent && (p.program?.agent || (!current.focused && p.focused)))) leads.set(p.tab, p);
  }
  return leads;
}

// A tab's name if someone gave it one; else what its program says it is doing, when that says something.
function title(tab, l) {
  const prog = l?.program?.name;
  const live = clean(l?.title);
  // clean() would strip a path's leading ~ or /: test the title with only its status glyph gone.
  const path = /^[~/]|^[A-Za-z]:\\/.test((l?.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== (l?.terminal ?? l?.address) && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== l?.program?.key;
  return (tab.name === prog || !tab.named) && telling ? live : tab.name;
}

/** For each agent of `list`: { label, detail } (detail null when there is nothing but a tab number to say). */
function labels(list) {
  const leads = leadPanes(panes());
  const tabs = new Map(
    spaces()
      .flatMap((s) => s.tabs)
      .map((tab) => [tab.id, tab]),
  );
  const perTab = new Map();
  for (const a of list) perTab.set(a.tab, (perTab.get(a.tab) ?? 0) + 1);
  const out = new Map();
  for (const a of list) {
    const tab = tabs.get(a.tab);
    const many = perTab.get(a.tab) > 1;
    const label = tab ? title(many ? { ...tab, named: false } : tab, many ? a : leads.get(a.tab)) : a.title || a.program?.name || "";
    out.set(a.address, { label, detail: /^\d+$/.test(label) ? null : label });
  }
  // Two that would read the same get their tab numbers after all.
  const seen = {};
  for (const a of list) {
    const k = `${a.space_name}\u0000${out.get(a.address).detail ?? ""}`;
    seen[k] = (seen[k] ?? 0) + 1;
  }
  for (const a of list) {
    const l = out.get(a.address);
    if (l.detail == null && seen[`${a.space_name}\u0000`] > 1) l.detail = l.label;
  }
  return out;
}

// A sub-agent without a pane is not in agents(): its own word, an error counting as waiting. It is
// never "finished": it reports to its parent, and the parent's finishing is the news.
const kidStatus = (k, listed) => {
  const s = listed.get(k.address) ?? k.status;
  return s === "error" ? "blocked" : s === "done" ? "idle" : s;
};

/** The live sub-agents of `addr`, depth first, each with how deep it is (1: a child). */
function tree(all, addr, depth = 1) {
  return all.filter((k) => k.parent === addr && k.state === "live").flatMap((k) => [{ t: k, depth }, ...tree(all, k.address, depth + 1)]);
}

export default class Agents extends Palette {
  constructor() {
    super("agents", "Agents", PALETTE_WIDTH);
  }

  init(_p, cx) {
    super.init(cx);
    // The times shown move on by themselves.
    cx?.timer.every(30000, (cx) => cx.notify());
  }

  diamond(status) {
    const color = statusColor(status);
    if (!color) return null;
    return glyph("diamond", 7, 7, color).when(status === "blocked", (g) => g.loop("opacity", { from: 0.1, to: 1, period: 900 }));
  }

  menu(a) {
    return [{ label: a.pinned ? "Unpin" : "Pin to Top", shortcut: null, act: { run: ["terminal.pin", { terminal: a.address, pinned: !a.pinned }] } }, { sep: true }, ...sortItems()];
  }

  // full: say the space first (there is no heading above that says it). subs: how many sub-agents it has.
  agent(a, l, full, now, subs) {
    const machine = a.address.includes("/") ? a.address.split("/")[0] : null;
    const when = since(a);
    const name = full ? a.space_name || l.label : (l.detail ?? (/^\d+$/.test(l.label) ? a.program?.name || l.label : l.label));
    const more = full && a.space_name ? l.detail : null;
    const mark = this.diamond(a.status);
    if (this.zoomed) {
      const content = h_flex().flex_1().min_w(0).items_center().gap(3).pl(2).child(programIcon(a.program ?? null, 16));
      const says = [more ? `${name} · ${more}` : name, (a.title ?? "").trim()].filter(Boolean).join("\n");
      return this.button(
        `ag-${a.address}`,
        mark ? content.child(mark) : content,
        a.focused,
        () => run("agent.focus", { terminal: a.address }),
        (e) => popMenu(this.menu(a), e),
        says || null,
      );
    }
    // Small print is gray on a raised button; on a pressed one, which is dark, nearly black.
    const small = a.focused ? C.g9 : C.g8;
    const content = h_flex()
      .flex_1()
      .min_w(0)
      .items_center()
      .gap(4)
      .pl(2)
      .pr(4)
      .text_color(C.black)
      .when(subs > 0, (el) => el.child(triangle(this.name, `kids-${a.address}`, 13, 12, 3)))
      .child(programIcon(a.program ?? null, 16))
      .child(
        geneva(h_flex())
          .flex_1()
          .min_w(0)
          .gap(4)
          .child(
            div()
              .flex_initial()
              .min_w(more ? 36 : 0)
              .truncate()
              .child(name),
          )
          .when(Boolean(more), (el) => el.child(div().flex_1().min_w(0).truncate().child(`· ${more}`))),
      )
      .when(Boolean(machine), (el) => el.child(geneva9(div()).flex_none().text_color(small).child(machine)))
      .when(Boolean(when), (el) =>
        el.child(
          geneva9(div())
            .flex_none()
            .text_color(small)
            .child(duration(now - when)),
        ),
      )
      .when(Boolean(mark), (el) => el.child(mark));
    return this.button(
      `ag-${a.address}`,
      content,
      a.focused,
      () => run("agent.focus", { terminal: a.address }),
      (e) => popMenu(this.menu(a), e),
      (a.title ?? "").trim() || null,
    );
  }

  // A sub-agent, set in under its parent by how deep it is.
  sub(s, listed) {
    const k = s.t;
    const mark = this.diamond(kidStatus(k, listed));
    const content = h_flex()
      .flex_1()
      .min_w(0)
      .items_center()
      .gap(4)
      .pl(2 + 12 * s.depth)
      .pr(4)
      .text_color(C.black)
      .child(programIcon(k.program ?? null, 16))
      .child(
        geneva(div())
          .flex_1()
          .min_w(0)
          .truncate()
          .child(k.name || k.template || k.program?.name || k.address),
      )
      .when(Boolean(mark), (el) => el.child(mark));
    const paned = listed.has(k.address);
    return this.button(`sub-${k.address}`, content, false, () => (paned ? run("pane.focus", { terminal: k.address }) : run("terminal.peek", { terminal: k.address })), null, paned ? null : "Peek at this sub-agent");
  }

  render() {
    const now = Date.now();
    let list = agents();
    const listed = new Map(list.map((a) => [a.address, a.status]));
    track(list, now);
    const all = terminals();
    const kids = new Map(list.map((a) => [a.address, tree(all, a.address)]));
    // A sub-agent that has a pane is in agents() too: shown under its parent, it gets no button of its
    // own, unless it is pinned.
    const nested = new Set([...kids.values()].flatMap((subs) => subs.map((s) => s.t.address)));
    list = list.filter((a) => a.pinned || !nested.has(a.address));
    const urgency = new Map(list.map((a) => [a.address, Math.max(RANK[a.status] ?? 0, ...kids.get(a.address).map((s) => RANK[kidStatus(s.t, listed)] ?? 0))]));
    const byPriority = agentSort() === "priority";
    if (byPriority) list = [...list].sort((x, y) => urgency.get(y.address) - urgency.get(x.address) || since(y) - since(x) || y.seq - x.seq);
    const pinned = list.filter((a) => a.pinned);
    const rest = list.filter((a) => !a.pinned);
    list = [...pinned, ...rest];
    setAgentOrder(list.map((a) => a.address));

    const names = labels(list);
    const sortMenu = (e) => popMenu(sortItems(), e);
    const rows = [];
    // id: what the group is folded by. count: say how many are in it even when it is open.
    const group = (id, label, members, full, count) => {
      const shut = isFolded(this.name, id);
      const top = STATUS[Math.max(0, ...members.map((a) => urgency.get(a.address) ?? 0))];
      rows.push(this.heading(count || shut ? `${label}  ${members.length}` : label, { fold: id, onRight: sortMenu, extra: shut ? this.diamond(top) : null }));
      if (shut) return;
      for (const a of members) {
        const subs = this.zoomed ? [] : kids.get(a.address);
        rows.push(this.agent(a, names.get(a.address), full, now, subs.length));
        if (!isFolded(this.name, `kids-${a.address}`)) for (const s of subs) rows.push(this.sub(s, listed));
      }
    };
    if (pinned.length) group("pinned", "Pinned", pinned, true, true);
    // Neighbours make a group: by priority the list is in sections; by space, agents() has a space's together.
    const groups = [];
    for (const a of rest) {
      const r = urgency.get(a.address) || RANK.idle;
      const id = byPriority ? `sec-${r}` : `sp-${a.space}`;
      if (groups.at(-1)?.id === id) groups.at(-1).members.push(a);
      else groups.push({ id, label: byPriority ? SECTION[r] : a.space_name || "", members: [a] });
    }
    for (const g of groups) group(g.id, g.label, g.members, byPriority, byPriority);
    if (!rows.length) rows.push(this.heading("No agents running", { onRight: sortMenu }));
    return this.frame(rows);
  }
}
