// Changes: what git says has changed in the shown space, and a way to commit
// it. It is Herdr's Changes panel, as a window of Herdr's own (Window menu >
// Changes).
//
// Mac OS 9 had nothing that did this well: BBEdit's Find Differences took
// two document windows and a third with a list, and was hard to read. So
// this is today's way of showing a change, every changed file one under the
// other with its lines, in the clothes of a Finder window in list view
// (Andrew's call, 2026-11-22): each file is a row with a triangle, as a
// folder was, and what the triangle opens is the file's changed lines, set
// under it. One bar scrolls through the whole change.
//
// From the top: the title bar; a panel with the commit message's field and
// the Commit button, where Sherlock and the Network Browser kept what a
// window's list was asked with; the Finder's strip that counts what is in
// the list (here files, and lines added and removed); the list; and along
// the foot the bar that scrolls sideways, with the grow box in the corner.
//
// A file's row is the Finder's: triangle, document, name in Geneva 10. After
// the name, how many lines were added and removed, and "new", "deleted" or
// "conflict" if it is one. A double-click opens or shuts it, as it did a
// folder; a row dragged to a terminal types its path there. Lines are in
// Monaco 9 on white, each with its number in the file: added lines on pale
// green, removed ones on pale red (#ccffcc and #ffcccc, both in Mac OS's own
// 216 colours). Between stretches of a file is a gray row saying where the
// next one starts.
//
// Commit takes everything: it stages every change in the repository and
// commits it with the message, as Herdr's own panel does. If git refuses, an
// alert says what it said.
//
// Which repository: the one the shown tab's focused terminal is in, or failing
// that another of its terminals, or the space's folder.
//
// Borrowed from the Finder window (files.js), measured there: the strip, the
// rows and their triangles, both scroll bars, the grow box. Ours, not
// measured from anything: the panel with the field, the colours of the
// lines, the gray row between stretches, and every size in the list but the
// file rows'.
//
// What the window shows is kept here, in the module, for the reason files.js
// gives; "sosumi.changes.tick" tells every copy of the window that it has
// changed. Git is asked from a timer (never from a drawing or a click), by
// one copy at a time.

import { div } from "gpui-kit";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { props, spaces, panes, exec, readTextFile, home, checking, window as appWindow } from "herdr";
import { C, largeFamily, charcoal, geneva, geneva9, icon, framedGrow, growCorner, tildePath, textWidth, alert, closeOverlay, shared, setShared } from "./kit.js";
import { ScrollBar, SCROLL_BAR, followBars, pushButton } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";

const NAME = "changes";
const key = (what) => `sosumi.${NAME}.${what}`;

const FILE_ROW = 19; // 18 px and the white line under it, as the Finder's
const LINE = 11; // Monaco 9's line
const HUNK_ROW = 13;
const CHAR = 6; // Monaco 9's advance
const GUTTER = { number: 34, sign: 40, text: 50 }; // where a line's number ends, and its sign and its text begin
const PANEL = 30; // the panel with the field and the button
const STRIP = 21; // the Finder's strip: a white line, 19 px, a gray line
const FRAME = 13; // the window's left edge, and its right edge with the shadow
// What of the window is not the list: across, its edges, the line and the scroll bar; down, the title bar
// (22), the panel, the strip, the line and the scroll bar along the foot, and the bottom edge (7).
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + PANEL + STRIP + 1 + SCROLL_BAR + 7 };
/** The whole window as it first opens, with its column and row of shadow. */
export const CHANGES_SIZE = { w: 560 + AROUND.w, h: 330 + AROUND.h };
const LEAST = { w: AROUND.w + 260, h: AROUND.h + 4 * FILE_ROW };
const STEP = 2 * LINE; // how far an arrow goes
const RELOAD = 5000; // git is asked again this often while the window is open
const STUCK = 30000; // an asking that has not come back by then is given up
const MAX_FILES = 500;
const MAX_LINES = 1500; // of one file
const MAX_CHARS = 2000; // of one line
const GREEN = "#006600";
const RED = "#cc0000";

// Reads write nothing under .git (no index refresh or lock, no fsmonitor cookie), as Herdr's own panel's.
const READ = ["--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "diff.autoRefreshIndex=false", "-c", "core.quotePath=false"];

// What the window shows, for every copy of it.
const S = {
  context: null, // the folder and machine git was last asked about, as one string
  root: null, // the repository's folder
  on: null, // the machine it is on (null: this computer)
  branch: "",
  files: [], // { path, status, fresh, add, del, binary }
  diffs: new Map(), // path -> [line rows] | { note }
  error: null, // why there is nothing to show
  read: false, // git has answered at least once for this context
  toggled: new Map(), // "root\0path" -> open, where a triangle has been pressed
  chosen: null, // the row picked: a path
  message: "",
  want: true, // git is to be asked at the next turn
  commit: false, // Commit was pressed: at the next turn
  loading: 0, // when the asking going on began, or 0
  busy: 0, // when the commit going on began, or 0
  at: 0, // when git last answered
  tick: 0,
};
// The bar down the side counts px, since rows are of three heights.
const bar = new ScrollBar("changes-bar", { proportional: true, step: STEP });
bar.onScroll = () => told();
const across = new ScrollBar("changes-across", { across: true, proportional: true, step: 16 });
across.onScroll = () => told();

function told() {
  S.tick += 1;
  setShared(key("tick"), S.tick);
}

/** Asks git again at the next turn (after a commit made elsewhere, a key). */
export function refreshChanges() {
  S.want = true;
}

function sizeNow() {
  const kept = shared(key("size"));
  return { w: Math.max(LEAST.w, Math.round(kept?.w ?? CHANGES_SIZE.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? CHANGES_SIZE.h)) };
}

// Where to ask, on the space's machine: the folder of the shown tab's focused terminal, then those of its
// other terminals, then the space's own. The first that is in a repository is the one shown (a tab often has
// an agent started at home beside a shell in the project).
function location() {
  const space = spaces().find((s) => s.active);
  if (!space) return { folders: [], on: null };
  const tab = space.tabs.find((t) => t.active)?.id;
  const mine = panes().filter((p) => p.tab === tab && p.cwd);
  const folders = [...mine.filter((p) => p.focused), ...mine.filter((p) => !p.focused)].map((p) => p.cwd);
  if (space.folder) folders.push(space.folder);
  return { folders: [...new Set(folders)].slice(0, 5), on: space.machine ?? null };
}

const base = (path) => path.replace(/\/+$/, "").split("/").pop() || "/";
// Text draws a tab as nothing: each goes to the next fourth column.
function untab(l) {
  if (!l.includes("\t")) return l;
  let out = "";
  for (const ch of l) out += ch === "\t" ? " ".repeat(4 - (out.length % 4)) : ch;
  return out;
}
const clip = (l) => (l.length > MAX_CHARS ? `${l.slice(0, MAX_CHARS)}…` : l);

// A file's lines of diff as rows: { kind: "@" | "+" | "-" | " ", number, text }.
function diffRows(lines) {
  let old = 0;
  let next = 0;
  const out = [];
  for (const line of lines.slice(0, MAX_LINES)) {
    const at = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/.exec(line);
    if (at) {
      old = Number(at[1]);
      next = Number(at[2]);
      out.push({ kind: "@", number: next, text: clip(untab(at[3] ?? "")) });
      continue;
    }
    const kind = line[0];
    const text = clip(untab(line.slice(1)));
    if (kind === "-") out.push({ kind, number: old++, text });
    else if (kind === "+") out.push({ kind, number: next++, text });
    else if (kind === " ") {
      old++;
      out.push({ kind, number: next++, text });
    }
    // ("\ No newline at end of file" and the like are left out.)
  }
  if (lines.length > MAX_LINES) out.push({ kind: "note", text: `${lines.length - MAX_LINES} more lines are not shown.` });
  return out;
}

// The whole repository's diff, cut into each file's lines from its first "@@".
function cut(text) {
  const by = new Map();
  let path = null;
  let lines = null;
  let was = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("diff --git ")) {
      path = null;
      lines = null;
      was = null;
    } else if (lines === null && line.startsWith("--- ")) was = line === "--- /dev/null" ? null : line.slice(6);
    else if (lines === null && line.startsWith("+++ ")) path = line === "+++ /dev/null" ? was : line.slice(6);
    else if (line.startsWith("@@") && path !== null && lines === null) {
      lines = [line];
      by.set(path, lines);
    } else if (lines !== null) lines.push(line);
  }
  return by;
}

/** Is this file's triangle open? Until it is pressed: yes, unless the change is a long one or one of many. */
function isOpen(f) {
  const set = S.toggled.get(`${S.root}\u0000${f.path}`);
  if (set !== undefined) return set;
  if (f.binary || S.files.length > 12 || f.add + f.del > 400) return false;
  return !f.fresh || S.files.filter((x) => x.fresh).length <= 3;
}

// Asks git what has changed. Every copy of the window is told if the answer is not the one before.
function ask(cx) {
  const { folders, on } = location();
  const context = JSON.stringify([folders, on]);
  S.loading = Date.now();
  S.want = false;
  cx.spawn(async () => {
    const now = { root: null, on, branch: "", files: [], diffs: new Map(), error: null };
    try {
      let top = null;
      for (const cwd of folders) {
        const r = await exec("git", ["rev-parse", "--show-toplevel"], { cwd, on }).catch(() => null);
        if (r && r.code === 0 && r.stdout.trim()) {
          top = r;
          break;
        }
      }
      if (!folders.length) now.error = "This space has no folder.";
      else {
        if (!top) now.error = "None of this tab's terminals is in a git repository.";
        else {
          now.root = top.stdout.trim();
          const git = (args) => exec("git", [...READ, ...args], { cwd: now.root, on });
          const status = await git(["status", "--porcelain=v1", "-z", "--branch", "--no-renames", "--untracked-files=all"]);
          if (status.code !== 0) throw new Error(status.stderr.trim());
          const hasHead = (await git(["rev-parse", "--verify", "HEAD"])).code === 0;
          const stats = {};
          const counted = hasHead ? [await git(["diff", "HEAD", "--numstat", "-z", "--no-renames"])] : [await git(["diff", "--cached", "--numstat", "-z", "--no-renames"]), await git(["diff", "--numstat", "-z", "--no-renames"])];
          for (const r of counted) {
            if (r.code !== 0) throw new Error(r.stderr.trim());
            for (const entry of r.stdout.split("\0")) {
              const [a, d, ...parts] = entry.split("\t");
              if (!parts.length) continue;
              const path = parts.join("\t");
              const old = stats[path] ?? { add: 0, del: 0 };
              stats[path] = { add: old.add + (Number(a) || 0), del: old.del + (Number(d) || 0), binary: a === "-" };
            }
          }
          const entries = status.stdout.split("\0").filter(Boolean);
          for (const entry of entries) {
            if (entry.startsWith("## ")) {
              // "## main...origin/main [ahead 1]", "## No commits yet on main", "## HEAD (no branch)"
              now.branch = entry.slice(3).replace(/^No commits yet on /, "").split("...")[0].replace(/^HEAD \(no branch\)$/, "");
              continue;
            }
            if (now.files.length >= MAX_FILES) {
              now.more = true;
              break;
            }
            const xy = entry.slice(0, 2);
            const path = entry.slice(3);
            const fresh = xy === "??";
            const conflict = xy.includes("U") || xy === "AA" || xy === "DD";
            const s = conflict ? "U" : xy.includes("D") ? "D" : fresh || xy.includes("A") ? "A" : "M";
            now.files.push({ path, status: s, fresh, add: 0, del: 0, binary: false, ...(stats[path] ?? {}) });
          }
          // The lines. Tracked files: the repository's whole diff, cut up by file. One too big to be handed
          // over is not shown.
          const tracked = now.files.some((f) => !f.fresh);
          let by = new Map();
          let whole = true;
          if (tracked) {
            try {
              const r = await git(["diff", ...(hasHead ? ["HEAD"] : ["--cached"]), "--no-ext-diff", "--no-textconv", "--no-color", "--no-renames"]);
              if (r.code !== 0) throw new Error(r.stderr.trim());
              by = cut(r.stdout.replace(/\r\n?/g, "\n"));
            } catch {
              whole = false;
            }
          }
          const was = S;
          const keep = was.context === context ? was.toggled : new Map();
          const opened = (f) => {
            const set = keep.get(`${now.root}\u0000${f.path}`);
            if (set !== undefined) return set;
            if (f.binary || now.files.length > 12 || f.add + f.del > 400) return false;
            return !f.fresh || now.files.filter((x) => x.fresh).length <= 3;
          };
          for (const f of now.files) {
            if (f.binary) now.diffs.set(f.path, { note: "This file is not text: its lines cannot be shown." });
            else if (f.fresh || (!hasHead && f.status === "A" && !by.has(f.path))) {
              // A file git has not been told of: all of it is new. Read only while its triangle is open.
              if (!opened(f)) continue;
              const text = await readTextFile(`${now.root}/${f.path}`, { on }).catch(() => null);
              if (text === null) now.diffs.set(f.path, { note: "This file could not be read: it is not text, or it is too large." });
              else if (text.includes("\0")) now.diffs.set(f.path, { note: "This file is not text: its lines cannot be shown." });
              else {
                const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
                f.add = text ? lines.length : 0;
                now.diffs.set(f.path, diffRows([`@@ -0,0 +1,${f.add} @@`, ...lines.map((l) => `+${l}`)]));
              }
            } else if (by.has(f.path)) now.diffs.set(f.path, diffRows(by.get(f.path)));
            else now.diffs.set(f.path, { note: whole ? (f.status === "D" ? "This file was deleted." : "No lines of it have changed.") : "This change is too large to show here." });
          }
        }
      }
    } catch (e) {
      now.error = `Git could not be asked: ${String(e?.message ?? e).split("\n")[0]}`;
      now.root = null;
      now.files = [];
    }
    const sign = (x) => JSON.stringify([x.root, x.on, x.branch, x.files, [...x.diffs], x.error, x.more ?? false]);
    const same = S.read && S.context === context && sign(S) === sign(now);
    if (S.context !== context) {
      S.toggled = new Map();
      S.chosen = null;
      bar.scrollTo(0);
      across.scrollTo(0);
    }
    Object.assign(S, { context, root: now.root, on: now.on, branch: now.branch, files: now.files, diffs: now.diffs, error: now.error, more: now.more ?? false, read: true, at: Date.now(), loading: 0 });
    if (!same) told();
  });
}

// Commits everything with the message. What git says, if it refuses, goes in an alert.
function commit(cx) {
  const message = S.message.trim();
  const root = S.root;
  const on = S.on;
  S.commit = false;
  if (!message || !root || !S.files.length) return;
  S.busy = Date.now();
  told();
  cx.spawn(async () => {
    let failed = null;
    try {
      for (const args of [["add", "-A"], ["commit", "-m", message]]) {
        const r = await exec("git", args, { cwd: root, on, timeout: 120000 });
        if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim());
      }
    } catch (e) {
      failed = String(e?.message ?? e).trim();
    }
    S.busy = 0;
    S.want = true;
    if (failed) alert({ sign: "stop", message: `The changes could not be committed. Git said: “${failed.split("\n").slice(0, 4).join(" ").slice(0, 300)}”`, ok: "OK", cancel: false });
    else {
      S.message = "";
      S.cleared = (S.cleared ?? 0) + 1; // every copy's field empties itself
    }
    told();
  });
}

// A turn, from each copy's timer: one thing at a time.
function turn(cx) {
  if (checking()) return;
  const now = Date.now();
  if (S.loading && now - S.loading > STUCK) S.loading = 0;
  if (S.busy && now - S.busy > 150000) S.busy = 0;
  if (S.loading || S.busy) return;
  if (S.commit) return commit(cx);
  const { folders, on } = location();
  if (S.context !== JSON.stringify([folders, on])) S.want = true;
  if (S.want || now - S.at >= RELOAD) ask(cx);
}

// The rows, in order, each with where it starts (px from the top of the list) and how tall it is.
let laid = { tick: -1, rows: [], height: 0, width: 0 };
function rows() {
  if (laid.tick === S.tick) return laid;
  const out = [];
  let y = 0;
  let longest = 0;
  const push = (r, h) => {
    out.push({ ...r, y, h });
    y += h;
  };
  for (const f of S.files) {
    const open = isOpen(f);
    push({ kind: "file", file: f, open }, FILE_ROW);
    longest = Math.max(longest, f.path.length + 24);
    if (!open) continue;
    const d = S.diffs.get(f.path);
    if (!d) push({ kind: "note", text: "Reading…" }, HUNK_ROW);
    else if (!Array.isArray(d)) push({ kind: "note", text: d.note }, HUNK_ROW);
    else
      for (const r of d) {
        push(r, r.kind === "@" || r.kind === "note" ? HUNK_ROW : LINE);
        if (r.kind !== "@" && r.kind !== "note") longest = Math.max(longest, r.text.length);
      }
  }
  laid = { tick: S.tick, rows: out, height: y, width: GUTTER.text + longest * CHAR + 8 };
  return laid;
}

export default class Changes {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.cleared = S.cleared ?? 0;
    this.input = InputState.new({ value: S.message });
    this.input.on("change", () => {
      const had = Boolean(S.message.trim());
      S.message = this.input.value();
      // The button is drawn again when there starts or stops being a message.
      if (had !== Boolean(S.message.trim())) told();
    });
    this.input.on("submit", () => {
      S.commit = true;
    });
    if (!cx || checking()) return;
    S.want = true; // opened, or moved: asked afresh
    cx.timer.every(200, (cx) => {
      // A commit went through: the field of this copy empties.
      if ((S.cleared ?? 0) !== this.cleared) {
        this.cleared = S.cleared ?? 0;
        this.input.set_value("");
      }
      turn(cx);
    });
  }

  toggle(f) {
    S.toggled.set(`${S.root}\u0000${f.path}`, !isOpen(f));
    S.want = true; // a new file's lines are read only while it is open
    told();
  }

  fileRow(r, wide) {
    const f = r.file;
    const chosen = S.chosen === f.path;
    const slash = f.path.lastIndexOf("/") + 1;
    const word = f.status === "U" ? "conflict" : f.status === "D" ? "deleted" : f.status === "A" ? "new" : null;
    const face = h_flex()
      .relative()
      .h(18)
      .w_full()
      .flex_none()
      .items_start()
      .bg(C.g2)
      .child(
        div()
          .id(`changes-tri-${f.path}`)
          .absolute()
          .left(4)
          .top(0)
          .w(16)
          .h(18)
          .child(r.open ? icon("triangle-down", 12, 7).absolute().left(0).top(7) : icon("triangle-right", 7, 12).absolute().left(4).top(3))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => {
            cx.stop_propagation();
            this.toggle(f);
          }),
      )
      .child(div().w(22).flex_none())
      .child(div().mt(1).flex_none().child(icon(chosen ? "list-document-on" : "list-document", 16)))
      .child(
        geneva(h_flex())
          .flex_none()
          .ml(2)
          .mt(2)
          .px(2)
          .whitespace_nowrap()
          .when(chosen, (el) => el.bg(C.black))
          .child(div().text_color(chosen ? C.g4 : C.g7).child(f.path.slice(0, slash)))
          .child(div().text_color(chosen ? C.white : C.black).child(f.path.slice(slash))),
      )
      .when(f.add > 0, (el) => el.child(geneva(div()).flex_none().ml(10).mt(2).whitespace_nowrap().text_color(GREEN).child(`+${f.add}`)))
      .when(f.del > 0, (el) => el.child(geneva(div()).flex_none().ml(f.add > 0 ? 6 : 10).mt(2).whitespace_nowrap().text_color(RED).child(`−${f.del}`)))
      .when(Boolean(word), (el) => el.child(geneva(div()).flex_none().ml(10).mt(2).whitespace_nowrap().text_color(C.g7).child(word)));
    return v_flex()
      .id(`changes-file-${f.path}`)
      .absolute()
      .left(0)
      .top(r.at)
      .w(wide)
      .h(FILE_ROW)
      .child(face)
      .child(div().h(1).flex_none().bg(C.white))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((e) => {
        S.chosen = f.path;
        if (e.click_count >= 2) this.toggle(f);
        else told();
      })
      .drag_paths([`${S.root}/${f.path}`], { on: S.on || null });
  }

  lineRow(r, wide) {
    if (r.kind === "@" || r.kind === "note") {
      const says = r.kind === "note" ? r.text : `line ${r.number}${r.text ? `  ·  ${r.text}` : ""}`;
      return geneva9(div()).absolute().left(0).top(r.at).w(wide).h(HUNK_ROW).pl(r.kind === "note" ? 22 : GUTTER.text).pt(2).overflow_hidden().whitespace_nowrap().bg(C.g1).text_color(C.g7).child(says);
    }
    const ground = r.kind === "+" ? "#ccffcc" : r.kind === "-" ? "#ffcccc" : C.white;
    return div()
      .absolute()
      .left(0)
      .top(r.at)
      .w(wide)
      .h(LINE)
      .bg(ground)
      .overflow_hidden()
      .child(div().absolute().left(0).top(0).w(GUTTER.number).h(LINE).flex().justify_end().whitespace_nowrap().text_color(C.g6).child(String(r.number)))
      .when(r.kind !== " ", (el) => el.child(div().absolute().left(GUTTER.sign).top(0).whitespace_nowrap().text_color(r.kind === "+" ? GREEN : RED).child(r.kind === "+" ? "+" : "−")))
      .child(div().absolute().left(GUTTER.text).top(0).whitespace_nowrap().text_color(C.black).child(r.text || " "));
  }

  // The panel under the title bar: the message's field and the Commit button.
  panel(w, front) {
    const can = Boolean(S.message.trim()) && Boolean(S.root) && S.files.length > 0 && !S.busy;
    const label = "Message:";
    const BUTTON = 64;
    const LABEL = textWidth(label) + 6;
    const fieldW = Math.max(60, w - 8 - LABEL - BUTTON - 8 - 8);
    // The field is one only in the front window's whole copy: a window behind is drawn in pieces, and
    // those show what has been typed.
    const text = front
      ? Input.new(this.input)
          .absolute()
          .left(3)
          .top(2)
          .w(fieldW - 8)
          .h(16)
          .bg("#00000000")
          .font_family(largeFamily())
          .text_size(12)
          .line_height("16px")
          .text_color(C.black)
      : charcoal(div()).absolute().left(5).top(2).w(fieldW - 10).overflow_hidden().whitespace_nowrap().text_color(C.g7).child(S.message || " ");
    return v_flex()
      .w(w)
      .h(PANEL)
      .flex_none()
      .child(div().h(1).flex_none().bg(C.white))
      .child(
        h_flex()
          .flex_1()
          .min_h(0)
          .items_start()
          .bg(C.g2)
          .child(charcoal(div()).w(LABEL).flex_none().ml(8).mt(6).whitespace_nowrap().text_color(C.black).child(label))
          .child(div().relative().w(fieldW).h(22).flex_none().mt(3).border(1).border_color(C.black).bg(C.white).overflow_hidden().child(text))
          .child(div().ml(8).mt(4).flex_none().child(pushButton("changes-commit", S.busy ? "Committing" : "Commit", { width: BUTTON, disabled: !can, onClick: () => (S.commit = true) }))),
      );
  }

  render() {
    shared(key("tick")); // drawn again when what the window shows changes
    const top = props()?.wm?.top !== false;
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && top;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const whole = sizeNow();
    const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
    const L = rows();
    const wide = Math.max(room.w, L.width);
    bar.set(L.height, room.h, room.h);
    across.set(L.width, Math.min(room.w, L.width), room.w);
    // The rows any part of which shows, each put where it stands less how far the list is scrolled.
    const from = bar.top;
    const shown = [];
    for (const r of L.rows) {
      if (r.y + r.h <= from) continue;
      if (r.y >= from + room.h) break;
      shown.push({ ...r, at: r.y - from });
    }
    const n = S.files.length;
    const add = S.files.reduce((t, f) => t + f.add, 0);
    const del = S.files.reduce((t, f) => t + f.del, 0);
    const name = S.root ? base(S.root) : "";
    const where = S.root ? `, in ${S.on ? S.root : tildePath(S.root, home())}${S.branch ? ` on ${S.branch}` : ""}` : "";
    const says = !S.read ? "Reading…" : S.error ? S.error : n === 0 ? `Nothing has changed${where}` : `${n}${S.more ? "+" : ""} file${n === 1 ? "" : "s"} changed${where}`;
    const strip = v_flex()
      .flex_none()
      .child(div().h(1).flex_none().bg(C.g5))
      .child(
        geneva(h_flex())
          .h(19)
          .flex_none()
          .justify_center()
          .items_start()
          .gap(10)
          .pt(4)
          .px(8)
          .bg(C.g2)
          .text_color(C.black)
          .child(div().min_w(0).truncate().child(says))
          .when(add > 0, (el) => el.child(div().flex_none().text_color(GREEN).child(`+${add}`)))
          .when(del > 0, (el) => el.child(div().flex_none().text_color(RED).child(`−${del}`))),
      )
      .child(div().h(1).flex_none().bg(C.g5));
    const list = div()
      .id("changes-list")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.g1)
      .font_family("Monaco Pixel 9")
      .text_size(9)
      .line_height(`${LINE}px`)
      .on_scroll_wheel((e, cx) => {
        const down = bar.wheeled(e, STEP, 1);
        const over = across.wheeled(e, 16, 1);
        if (down || over) cx.notify();
      })
      // A click on the bare list lets go of the chosen row.
      .on_click(() => {
        if (S.chosen === null) return;
        S.chosen = null;
        told();
      })
      .child(
        div()
          .absolute()
          .left(-across.top)
          .top(0)
          .w(wide)
          .h(room.h)
          .children(shown.map((r) => (r.kind === "file" ? this.fileRow(r, wide) : this.lineRow(r, wide)))),
      );
    // Along the foot: the bar that scrolls sideways, a black line, and the grow box, which sizes the window.
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(across.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("changes-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("changes-body")
        .child(this.panel(room.w + 1 + SCROLL_BAR, top))
        .child(strip)
        .child(h_flex().flex_none().child(list).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(bar.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
    );
    const bar_ = {
      id: "changes",
      title: name ? `Changes: ${name}` : "Changes",
      active,
      shaded: collapsed,
      onClose: () => {
        setShared(key("hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, NAME),
    };
    return (
      framedGrow(bar_, body)
        .w(whole.w)
        .on_size_change((s) => noteFloat(NAME, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
