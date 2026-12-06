// The Spaces palette (see palette.js for what palettes share): one bevel
// button per space, the shown one pressed in. Each button has the icon of
// what runs in that space's shown tab, the space's name, what is unusual
// about its git checkout, and a diamond for its agents' state (orange
// working, blue finished, red blinking: waiting for you). Hold the pointer
// on one for its folder and git branch.
//
// The git part, as Herdr's own list has it: the repo and the branch, each
// only when the name does not already say it (and never main or master:
// nearly every space is on one), then an up arrow and how many commits it is
// ahead of its upstream, a down arrow and how many behind.
//
// A space on a worktree of a repo is set in under the space on that repo's
// own checkout, and Herdr's order is made to follow (space.move), so that
// Next Space and the Window menu go the way the palette reads.
//
// Click a space to show it; right-click for its menu. Drag one onto another
// of the same machine to move it there: a black line shows where it will go
// (above the one under the pointer when dragging up, below when dragging
// down), and it goes on release.
//
// With more than one machine, each has a heading (every machine Herdr knows,
// whether or not it has a space yet) and its spaces under it; the heading's
// triangle folds them away. Each group ends with a New Space button that
// makes a space on that machine, so there is always a way to start one here
// and one there. A machine Herdr cannot reach says why in its heading
// (asleep, needs a login, rebuilt), and has no button, since it could not
// make one. A click on such a heading brings up an alert that says what to
// do: for a login, the line to type, with a button that copies it.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, machines, panes, run, home, exec, hc, checking, openOverlay, window as appWindow } from "herdr";
import { C, geneva, geneva9, glyph, programIcon, popMenu, statusColor, tildePath, alert } from "./kit.js";
import { Palette, PALETTE_WIDTH, isFolded } from "./palette.js";

// Where a space is now: its first terminal's live folder, else where it was made.
function place(s, ps) {
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return ps.find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}
const where = (s, ps) => JSON.stringify([s.machine ?? null, place(s, ps)]);
const base = (path) => path.replace(/\/+$/, "").split("/").pop();

const TICK = 1000; // how often it is asked whether any place's git could have changed
const FALLBACK = 60000; // changes made outside Herdr: looked for this often, while the window is in front
const AT_ONCE = 4; // places looked at together (four git runs each)
const DRAG_LAPSE = 4000; // a drag with no move for this long was let go somewhere it could not be heard

// Both runs, finished: a place is not done while one of its runs is still going.
async function both(a, b) {
  const done = await Promise.allSettled([a, b]);
  const failed = done.find((d) => d.status === "rejected");
  if (failed) throw failed.reason;
  return done.map((d) => d.value);
}

export default class Spaces extends Palette {
  constructor() {
    super("spaces", "Spaces", PALETTE_WIDTH);
  }

  init(_p, cx) {
    super.init(cx);
    this.git = {}; // where() -> { name, branch, ahead, behind, repo, linked }, null: not a repo
    this.checked = {}; // where() -> when it was last looked at
    this.unsure = new Set(); // where()s git could not answer for (a machine away)
    this.pending = new Set(); // where()s to look at next
    this.busy = {}; // pane -> an agent working, or a program in front of its shell
    this.at = {}; // space -> its where() at the last look
    this.known = []; // what `hc machine ls` says of the other machines
    this.ordering = null;
    this.pressed = null; // the space whose button is held (a drag, perhaps)
    this.over = null; // the space whose button the pointer is over while one is held
    this.moved = 0; // when the pointer last moved over a button while one was held
    if (!cx || checking()) return;
    this.refreshMachines(cx);
    cx.timer.every(15000, (cx) => this.refreshMachines(cx));
    cx.timer.every(TICK, (cx) => this.look(cx));
    this.look(cx);
  }

  refreshMachines(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await hc(["machine", "ls", "--json"]);
        if (r.code === 0) this.known = (JSON.parse(r.stdout).machines ?? []).filter((m) => !m.temporary);
      } catch {}
      cx.notify();
    });
  }

  // Asks git about the places whose answer could have changed: new ones (a new space, a cd), where a
  // command or an agent's turn just ended (a checkout, a commit), and repos whose fallback is due.
  look(cx) {
    const now = Date.now();
    const sp = spaces();
    const ps = panes();
    const at = {};
    for (const s of sp) at[s.id] = where(s, ps);
    const keys = new Set(Object.values(at).filter((k) => JSON.parse(k)[1]));
    for (const k of Object.keys(this.git))
      if (!keys.has(k)) {
        delete this.git[k];
        delete this.checked[k];
        this.unsure.delete(k);
      }
    const due = new Set([...keys].filter((k) => !(k in this.git)));
    // Moved there: what was known of that place may be old.
    for (const [id, k] of Object.entries(at)) if (this.at[id] && this.at[id] !== k && keys.has(k)) due.add(k);
    this.at = at;
    const spaceOf = {};
    for (const s of sp) for (const t of s.tabs ?? []) spaceOf[t.id] = s;
    const busy = {};
    for (const p of ps) {
      if (!p.terminal || !spaceOf[p.tab]) continue;
      busy[p.pane] = p.status === "working" || !(p.program?.shell || p.program?.agent);
      if (this.busy[p.pane] && !busy[p.pane]) this.sameRepo(at[spaceOf[p.tab].id], keys).forEach((k) => due.add(k));
    }
    this.busy = busy;
    if (appWindow()?.active !== false) for (const k of keys) if ((this.git[k] || this.unsure.has(k)) && now - (this.checked[k] ?? 0) > FALLBACK) due.add(k);
    if (due.size) this.refresh(due, cx);
    if (this.orderDue(now)) cx.notify();
  }

  // `key` and the other places in its repo (a commit there moves their ahead and behind).
  sameRepo(key, keys) {
    const repo = this.git[key]?.repo;
    return [key, ...(repo ? [...keys].filter((k) => this.git[k]?.repo === repo) : [])];
  }

  // One look at a time, each place once however often it was asked for meanwhile.
  refresh(keys, cx) {
    for (const k of keys) this.pending.add(k);
    if (this.refreshing) return;
    this.refreshing = true;
    cx.spawn(async (cx) => {
      while (this.pending.size) {
        const keys = [...this.pending];
        this.pending.clear();
        let next = 0;
        await Promise.all(
          Array.from({ length: Math.min(AT_ONCE, keys.length) }, async () => {
            while (next < keys.length) await this.check(keys[next++]);
          }),
        );
      }
      this.refreshing = false;
      cx.notify();
    });
  }

  // One place's git: its repo, branch, and how far ahead and behind. Refs only: nothing scans the worktree.
  async check(key) {
    const [on, cwd] = JSON.parse(key);
    this.checked[key] = Date.now();
    this.unsure.delete(key);
    try {
      const [r, common] = await both(exec("git", ["rev-parse", "--path-format=absolute", "--show-toplevel"], { cwd, on }), exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd, on }));
      if (r.code !== 0 || common.code !== 0) {
        // Only git's own "no" is remembered as no repo; anything else is asked again.
        if (!/not a git repository/i.test(r.code !== 0 ? r.stderr : common.stderr)) {
          this.unsure.add(key);
          this.git[key] ??= null;
        } else this.git[key] = null;
        return;
      }
      // The repo's own .git folder names it; a worktree's top differs from it.
      const top = r.stdout.replace(/\n$/, "");
      const repo = common.stdout.replace(/\n$/, "");
      const [branch, counts] = await both(exec("git", ["symbolic-ref", "-q", "HEAD"], { cwd, on }), exec("git", ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"], { cwd, on }));
      const name = repo.endsWith("/.git") ? base(repo.slice(0, -5)) : base(repo).replace(/\.git$/, "");
      const [ahead, behind] = counts.code === 0 ? counts.stdout.trim().split(/\s+/).map(Number) : [0, 0];
      this.git[key] = { name, branch: branch.code === 0 ? branch.stdout.trim().replace(/^refs\/heads\//, "") : "(detached)", ahead, behind, repo: JSON.stringify([on, repo]), linked: repo !== `${top}/.git` };
    } catch {
      // Could not ask (the machine is away): keep what was shown, and look again later.
      this.git[key] ??= null;
      this.unsure.add(key);
    }
  }

  orderDue(now) {
    return Boolean(this.ordering) && now - this.ordering.at >= 1000 && this.ordering.machines.every((name) => machines().some((m) => m.name === name && m.layout === "ready"));
  }

  // The spaces in order, each worktree's space moved under the space on its repo's own checkout:
  // [{ w, g, tree }]. Herdr's own order is made to match, a second apart at the most (a move can lose to
  // another Herdr's, and its echo must settle before it is tried again).
  ordered(sp, ps) {
    const list = sp.map((w) => ({ w, g: this.git[where(w, ps)] ?? null }));
    const mains = new Set(list.filter((r) => r.g && !r.g.linked).map((r) => r.g.repo));
    const nested = (r) => r.g?.linked && mains.has(r.g.repo);
    const out = [];
    const placed = new Set(); // repos whose worktrees are listed (under the first of its spaces)
    for (const r of list) {
      if (nested(r)) continue;
      out.push({ ...r, tree: false });
      if (!r.g || r.g.linked || placed.has(r.g.repo)) continue;
      placed.add(r.g.repo);
      for (const k of list.filter((k) => nested(k) && k.g.repo === r.g.repo)) out.push({ ...k, tree: true });
    }
    const order = sp.map((w) => w.id);
    const target = out.map((r) => r.w.id);
    const key = JSON.stringify([order, target]);
    if (order.every((id, i) => id === target[i])) this.ordering = null;
    else if (this.ordering?.key !== key || this.orderDue(Date.now())) {
      const moved = new Set();
      this.ordering = { key, at: Date.now(), machines: [] };
      for (let i = 0; i < out.length; i++) {
        const from = order.indexOf(out[i].w.id);
        if (from === i) continue;
        run("space.move", { id: out[i].w.id, index: i + 1 });
        moved.add(out[i].w.machine ?? null);
        order.splice(i, 0, order.splice(from, 1)[0]);
      }
      this.ordering.machines = [...moved];
    }
    return out;
  }

  menu(s, g) {
    const worktree = (action, width, height) => ({ overlay: { mod: "worktree", kind: "dialog", width, height, props: { space: s.id, action } } });
    return [
      { label: "New Tab", act: { run: ["tab.new", { space: s.id }] }, shortcut: null },
      { sep: true },
      { label: "Rename…", act: { rename: ["space", s.id] }, shortcut: null },
      ...(g
        ? [
            { sep: true },
            { label: "New Worktree…", act: worktree("new", 440, 260), shortcut: null },
            { label: "Open Worktree…", act: worktree("open", 560, 480), shortcut: null },
            ...(g.linked ? [{ label: "Remove Worktree…", act: worktree("remove", 440, 260), shortcut: null }] : []),
            { sep: true },
          ]
        : []),
      { label: "Close Space…", act: { closeSpace: s.id }, shortcut: null },
    ];
  }

  // What is unusual about a space's checkout, for the right of its button: null if nothing is.
  tail(g, tree, name) {
    const raw = g.branch ?? "detached";
    const same = (a) => a.toLowerCase() === name.toLowerCase();
    const branch = same(raw) || raw === "master" || raw === "main" ? "" : raw;
    const repo = tree || same(g.name) ? "" : g.name;
    const words = [repo, branch].filter(Boolean).join(" · ");
    if (!words && !g.ahead && !g.behind) return null;
    const count = (art, n) => h_flex().flex_none().items_center().gap(1).child(glyph(art, 5, 7, C.black)).child(geneva9(div()).child(String(n)));
    return h_flex()
      .flex_initial()
      .min_w(words ? 30 : 0)
      .items_center()
      .gap(4)
      .when(Boolean(words), (el) => el.child(geneva9(div()).min_w(0).truncate().child(words)))
      .when(g.ahead > 0, (el) => el.child(count("ahead", g.ahead)))
      .when(g.behind > 0, (el) => el.child(count("behind", g.behind)));
  }

  // A press let go somewhere in the palette that is not a button: the drag is given up.
  release() {
    if (this.pressed === null) return false;
    this.pressed = null;
    this.over = null;
    return true;
  }

  space({ w: s, g, tree }, all) {
    const shown = s.tabs.find((t) => t.active) ?? s.tabs[0];
    const pane = all.find((p) => p.tab === shown?.id);
    const color = statusColor(s.status);
    const tail = g ? this.tail(g, tree, s.name) : null;
    const mark = color ? glyph("diamond", 7, 7, color).when(s.status === "blocked", (d) => d.loop("opacity", { from: 0.1, to: 1, period: 900 })) : null;
    // With icons only: the icon and the diamond, and the name under the pointer.
    const icons = h_flex().flex_1().min_w(0).items_center().gap(3).pl(2).child(programIcon(pane?.program ?? null, 16));
    // A worktree's space is set in under its repo's.
    const content = this.zoomed
      ? mark
        ? icons.child(mark)
        : icons
      : h_flex()
      .flex_1()
      .min_w(0)
      .items_center()
      .gap(4)
      .pl(2 + (tree ? 12 : 0))
      .pr(4)
      .text_color(C.black)
      .child(programIcon(pane?.program ?? null, 16))
      .child(geneva(div()).flex_1().min_w(36).truncate().child(s.name))
      .when(Boolean(tail), (el) => el.child(tail.text_color(s.active ? C.g9 : C.g8)))
      .when(Boolean(mark), (el) => el.child(mark));
    const git = g ? [`branch ${g.branch}`, g.ahead ? `${g.ahead} ahead` : null, g.behind ? `${g.behind} behind` : null] : [s.branch ? `branch ${s.branch}` : null];
    const where = [s.machine ? null : tildePath(place(s, all) || home(), home()), ...git].filter(Boolean).join(", ");
    const tip = this.zoomed ? [s.name, where].filter(Boolean).join("\n") : where;
    const order = spaces();
    const from = this.pressed === null ? -1 : order.findIndex((x) => x.id === this.pressed);
    const here = order.findIndex((x) => x.id === s.id);
    const target = this.pressed !== null && this.pressed !== s.id && this.over === s.id && from >= 0;
    let el = this.button(
      `sp-${s.id}`,
      content,
      s.active,
      () => run("space.select", { id: s.id }),
      (e) => popMenu(this.menu(s, g), e),
      tip || null,
      () => {
        this.pressed = s.id;
        this.over = s.id;
        this.moved = Date.now();
      },
    )
      .relative()
      .on_mouse_move((_e, cx) => {
        if (this.pressed === null) return;
        const now = Date.now();
        // Let go outside the palette, where no release is heard: the next move over a button is not a drag.
        if (now - this.moved > DRAG_LAPSE) {
          this.release();
          cx.notify();
          return;
        }
        this.moved = now;
        // It can go only among its own machine's spaces.
        const source = spaces().find((x) => x.id === this.pressed);
        const over = source && (source.machine ?? null) === (s.machine ?? null) ? s.id : null;
        if (this.over === over) return;
        this.over = over;
        cx.notify();
      })
      .on_mouse_up("left", (_e, cx) => {
        const moving = this.pressed;
        const over = this.over;
        if (!this.release()) return;
        if (moving !== s.id && over === s.id) {
          const index = spaces().findIndex((x) => x.id === s.id);
          if (index !== -1) run("space.move", { id: moving, index: index + 1 });
        }
        cx.notify();
      });
    // Where it will go: a black line two px thick, on the side of this button the dragged one comes from.
    if (target) el = el.child(div().absolute().left(0).right(0).h(2).bg(C.black).when(from < here, (line) => line.bottom(0)).when(from > here, (line) => line.top(0)));
    return el;
  }

  // The button that ends a machine's group: a new space there ("" is this computer).
  newSpace(machine) {
    return this.button(
      `sp-new-${machine || "here"}`,
      // The plus stands where an icon would, in the middle of its 16 px.
      h_flex()
        .flex_1()
        .items_center()
        .gap(4)
        .pl(2)
        .text_color(C.black)
        .child(div().w(16).flex_none().flex().justify_center().child(glyph("plus", 7, 7, C.black)))
        .when(!this.zoomed, (el) => el.child(geneva(div()).child("New Space"))),
      false,
      () => run("space.new", { machine }),
      null,
      machine ? `New space on ${machine}` : this.zoomed ? "New space" : null,
    );
  }

  // A machine's heading: its name, and if it cannot be used, why. A click on its words then brings up an
  // alert that says what to do. Its triangle folds its spaces away.
  machine(m) {
    const name = m.name || "This Computer";
    const fold = `m-${m.name || "here"}`;
    const k = this.known.find((x) => x.name === m.name);
    const state = k?.state ?? null;
    const head = (words, onClick) => this.heading(words, { fold, onClick, tooltip: onClick ? "Click for what to do" : null });
    if (m.name && state === "needs_login") {
      const line = `hc machine login ${m.name}`;
      return head(`${name} (needs a login)`, () => alert({ message: `\u201c${m.name}\u201d needs a login. Type this in a terminal on this computer:\n${line}`, ok: "OK", cancel: false, copy: line }));
    }
    if (m.name && state === "unreachable" && /^a different core answers there/.test(k.why ?? ""))
      return head(`${name} (rebuilt)`, () =>
        alert({ message: `\u201c${m.name}\u201d was rebuilt or replaced: a different Herdr answers there. Connect to the new one in Settings, under Machines.`, ok: "Settings", run: ["app.settings", { section: "machines" }] }),
      );
    if (m.name && state && state !== "connected") {
      const said = state.replace(/_/g, " ");
      return head(`${name} (${said})`, () => alert({ message: `\u201c${m.name}\u201d cannot be used now: it is ${said}.${k.why ? `\n${k.why}` : ""}`, ok: "OK", cancel: false }));
    }
    if (!m.reachable) return head(`${name} (not reachable)`);
    // Herdr's own box for adding a machine shows the fix, with a button that copies it.
    if (k?.keeps_running_after_logout === false) return head(`${name} (stops at logout)`, () => openOverlay({ mod: "machine-add", kind: "dialog", width: 560 }));
    return head(name);
  }

  render() {
    const all = panes();
    const list = this.ordered(spaces(), all);
    // Every machine Herdr knows, this computer first, plus any a space names that the list lacks.
    const known = machines().map((m) => ({ name: m.name ?? "", reachable: m.layout !== "unavailable" }));
    for (const { w: s } of list) if (!known.some((m) => m.name === (s.machine ?? ""))) known.push({ name: s.machine ?? "", reachable: true });
    if (!known.length) known.push({ name: "", reachable: true });
    known.sort((a, b) => (a.name === "" ? -1 : b.name === "" ? 1 : a.name.localeCompare(b.name)));
    const several = known.length > 1;
    const rows = [];
    for (const m of known) {
      if (several) rows.push(this.machine(m));
      if (several && isFolded(this.name, `m-${m.name || "here"}`)) continue;
      for (const r of list.filter((x) => (x.w.machine ?? "") === m.name)) rows.push(this.space(r, all));
      if (m.reachable) rows.push(this.newSpace(m.name));
    }
    return this.frame(rows);
  }
}
