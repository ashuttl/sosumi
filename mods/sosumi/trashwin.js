// The Trash, open: a Finder window that lists the closed tabs in it.
//
// What is in the Trash, and what Put Away and Empty Trash do with it, is
// trash.js. This is its window, opened from the Trash on the desktop
// (desk.js): one of the Finder's, laid out as its list windows are (files.js,
// where the measurements are: the strip that counts the items, the headings,
// the rows, the two scroll bars and the grow box). It is sized from its grow
// box, moves by its title bar, rolls up, and shrinks back to the Trash when
// closed.
//
// A row is a closed tab, or a pane closed out of a tab that stayed. Name: what its tab was called, with the icon of what
// runs in it. Date Modified: when it was closed. Kind: what is running in it
// now and the space it came from, which is where Put Away sends it back to
// ("Claude Code in herdr-config"). Mac OS 9's list had Size before Kind; a tab
// has none, and the column is left out. A click on a heading sorts by it, and
// the button over the scroll bar turns the order round, as in a disk's
// window; it opens with the tab closed last on top.
//
// Put Away is in the Finder's File menu (menubar.js) and in a row's
// contextual menu. A double-click on a row brings up an alert, as it did
// for anything in the Trash, which could not be opened there; here the alert
// offers to put the tab away. That alert's words, and that a row's contextual
// menu held Put Away, are FROM MEMORY of Mac OS 9, turned to tabs. Empty
// Trash's own alert (askEmptyTrash), the Special menu with Empty Trash… first
// and the Trash's own contextual menu are after captures of Mac OS 9.0.4
// (reference/sweep/, 25 Nov 2026).
//
// What the window shows (the chosen row, the order, the bar) is kept here in
// the module, not in the window: the window manager opens a window again
// whenever it moves or another comes in front of it (wm.js).

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, window as appWindow } from "herdr";
import { C, geneva, icon, programIcon, framedGrow, growCorner, bevelButton, closeOverlay, shared, setShared, alert, popMenu, views } from "./kit.js";
import { ScrollBar, SCROLL_BAR, followBars } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { zoomBack } from "./desk.js";
import { sortBars } from "./files.js";
import { when } from "./noteinfo.js";
import { trashed, runningNow, trashBusy } from "./trash.js";

const NAME = "trash";
const TICK = "sosumi.trash.tick";
const key = (what) => `sosumi.${NAME}.${what}`;

// Name and Date Modified as wide as in a disk's window; Kind is ours.
const COLUMNS = [
  { key: "name", label: "Name", w: 262 },
  { key: "date", label: "Date Modified", w: 178 },
  { key: "kind", label: "Kind", w: 136 },
];
const LIST_WIDTH = COLUMNS.reduce((n, c) => n + c.w, 0);
const ROW = 19; // 18 px and the white line under it
const ROWS = 7; // how many show until the window is sized (ours)
const HEAD = 21;
const FRAME = 13;
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + 21 + HEAD + 1 + SCROLL_BAR + 7 };
const FIRST = { w: LIST_WIDTH + AROUND.w, h: ROWS * ROW + AROUND.h }; // desk.js: TRASH_SIZE
const LEAST = { w: AROUND.w + 180, h: AROUND.h + 3 * ROW };
const STEP = 16;
// What the empty Trash says of itself, and how wide its lines run at most (ours).
const EMPTY_WORDS = "The Trash is empty. If you close a tab or a pane while something is running in it, it comes here and keeps running. To get one back, select it and choose File > Put Away.";
const EMPTY_WIDTH = 300;

// What the window shows, for every copy of it.
const W = {
  chosen: null, // a closed tab's id
  sort: "date",
  reversed: false,
  cornerDown: false,
  bar: new ScrollBar("trash-bar", { proportional: true }),
  across: new ScrollBar("trash-across", { across: true, proportional: true, step: STEP }),
  tick: 0,
};
const told = () => setShared(TICK, ++W.tick);
W.bar.onScroll = told;
W.across.onScroll = told;

/** The closed tab chosen in the Trash's window (its id), if it is still in the Trash. */
export const trashChosen = () => (W.chosen && trashed().some((e) => e.id === W.chosen) ? W.chosen : null);

/** Chooses the `n`th thing in the Trash, the oldest being 1, as a click on its row does ("sosumi.trash-choose-N": for trying things by command). */
export function trashChoose(n) {
  W.chosen = trashed()[n - 1]?.id ?? null;
  told();
}

const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** Special > Empty Trash…: asks first, as it did, saying what will be ended. */
export function askEmptyTrash() {
  const all = trashed();
  if (!all.length) return;
  const n = all.length;
  const names = [...new Set(all.flatMap((e) => e.terminals.map((t) => t.program).filter((p) => p && !p.shell).map((p) => p.name)))];
  // Tabs, panes, or (both) items, which is the word Mac OS 9's own alert used.
  const what = all.every((e) => e.pane) ? "pane" : all.some((e) => e.pane) ? "item" : "tab";
  // Mac OS 9's own sentence (reference/sweep/empty-trash-alert.png): "The Trash contains 2 items, which use
  // zero K of disk space. Are you sure you want to remove these items permanently?" Ours says what is
  // running where that said how much room they took.
  const running = names.length ? `, with ${listed(names)} still running in ${n === 1 ? "it" : "them"}` : "";
  alert({
    message: `The Trash contains ${n} closed ${what}${n === 1 ? "" : "s"}${running}. Are you sure you want to remove ${n === 1 ? "this item" : "these items"} permanently?`,
    ok: "OK",
    run: ["sosumi.trash-empty-now"],
  });
}

// A double-click on what is in the Trash: it cannot be opened there.
function askOpen(e) {
  alert({ message: `The ${e.pane ? "pane" : "tab"} “${e.name}” cannot be opened because it is in the Trash. To use it, put it away first.`, ok: "Put Away", run: ["sosumi.trash-put-away"] });
}

export default class TrashWindow {
  init(_p, cx) {
    this.id = props()?.overlay;
    // What a tab in the Trash is running can change unseen (a program ends): looked at again now and then.
    cx?.timer.every(1000, (cx) => {
      if (trashBusy() || trashed().length) cx.notify();
    });
  }

  heading(c) {
    const on = W.sort === c.key;
    const words = geneva(div()).text_color(C.black).whitespace_nowrap().child(c.label);
    // Inside its two lines of bevel: "Name" 43 px into its column, the others 8 px into theirs.
    const content = h_flex()
      .flex_1()
      .pl(c.key === "name" ? 41 : 6)
      .child(words);
    return bevelButton(`trash-head-${c.key}`, content.overflow_hidden(), on)
      .w(c.w)
      .h(HEAD)
      .flex_none()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(() => {
        if (W.sort === c.key) return;
        W.sort = c.key;
        told();
      });
  }

  row(r) {
    const e = r.entry;
    const chosen = W.chosen === e.id;
    const ground = (c) => (W.sort === c ? C.g2 : C.g1);
    const shell = !r.program || r.program.shell || !r.program.icon;
    // The icon of what runs in it (Herdr's own, as the Agents palette shows it), or the little terminal
    // window for a shell; chosen, it is darkened as the Finder darkened a chosen icon.
    const art = shell ? icon(chosen ? "term-sm-on" : "term-sm", 16) : programIcon(r.program, 16);
    let name = div().relative().w(COLUMNS[0].w).h_full().flex_none().overflow_hidden().bg(ground("name")).child(div().absolute().left(22).top(1).child(art));
    if (chosen && !shell) name = name.child(div().absolute().left(22).top(1).w(16).h(16).bg(C.black).opacity(0.5));
    name = name.child(
      geneva(div())
        .absolute()
        .left(22 + 16 + 2)
        .top(2)
        .px(2)
        .max_w(Math.max(0, COLUMNS[0].w - 40))
        .overflow_hidden()
        .whitespace_nowrap()
        .text_ellipsis_middle()
        .text_color(chosen ? C.white : C.black)
        .when(chosen, (el) => el.bg(C.black))
        .child(e.name),
    );
    const date = views(div()).w(COLUMNS[1].w).h_full().flex_none().overflow_hidden().whitespace_nowrap().pl(6).pt(2).bg(ground("date")).text_color(C.black).child(when(e.at));
    const kind = views(div()).w(COLUMNS[2].w).h_full().flex_none().overflow_hidden().whitespace_nowrap().pl(6).pt(2).bg(ground("kind")).text_color(C.black).child(r.kind);
    return v_flex()
      .id(`trash-row-${e.id}`)
      .h(ROW)
      .w_full()
      .flex_none()
      .child(h_flex().h(18).w_full().flex_none().child(name).child(date).child(kind).child(div().flex_1().min_w(0).h(18).bg(C.g1)))
      .child(div().h(1).flex_none().bg(C.white))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((ev, cx) => {
        cx.stop_propagation();
        W.chosen = e.id;
        this.picked = Date.now();
        if (ev.click_count >= 2) askOpen(e);
        told();
      })
      // Its contextual menu: the row is chosen, and Put Away is for it.
      .on_mouse_down("right", (ev, cx) => {
        cx.stop_propagation();
        W.chosen = e.id;
        told();
        popMenu([{ label: "Help", shortcut: null, act: { run: ["app.help"] } }, { sep: true }, { label: "Put Away", shortcut: null, act: { run: ["sosumi.trash-put-away"] } }], ev);
      });
  }

  render() {
    shared(TICK); // drawn again when what the window shows changes
    const { bar, across } = W;
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const rows = trashed().map((entry) => {
      const now = runningNow(entry);
      return { entry, program: now.program, kind: `${listed(now.names) || "Terminal"} in ${entry.spaceName || "a space"}` };
    });
    const by = { name: (a, b) => a.entry.name.localeCompare(b.entry.name, undefined, { sensitivity: "base" }), date: (a, b) => b.entry.at - a.entry.at, kind: (a, b) => a.kind.localeCompare(b.kind, undefined, { sensitivity: "base" }) || b.entry.at - a.entry.at }[W.sort];
    rows.sort(by);
    if (W.reversed) rows.reverse();
    const kept = shared(key("size"));
    const whole = { w: Math.max(LEAST.w, Math.round(kept?.w ?? FIRST.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? FIRST.h)) };
    const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
    const wide = Math.max(room.w, LIST_WIDTH);
    bar.set(rows.length, Math.max(1, Math.floor(room.h / ROW)), room.h);
    across.set(LIST_WIDTH, Math.min(room.w, LIST_WIDTH), room.w);
    const shown = rows.slice(bar.top, bar.top + Math.ceil(room.h / ROW));
    const n = rows.length;
    const strip = v_flex()
      .flex_none()
      .child(div().h(1).flex_none().bg(C.white))
      .child(
        geneva(div())
          .h(19)
          .flex_none()
          .flex()
          .justify_center()
          .pt(4)
          .px(8)
          .bg(C.g2)
          .text_color(C.black)
          .child(div().truncate().child(`${n} item${n === 1 ? "" : "s"}`)),
      )
      .child(div().h(1).flex_none().bg(C.g5));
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
              .children(COLUMNS.map((c) => this.heading(c)))
              .when(wide > LIST_WIDTH, (el) =>
                el.child(
                  bevelButton("trash-head-rest", div(), false)
                    .w(wide - LIST_WIDTH)
                    .h(HEAD)
                    .flex_none(),
                ),
              ),
          ),
      )
      // Over the scroll bar, the button that turns the order round (files.js).
      .child(
        div()
          .id("trash-head-corner")
          .relative()
          .w(1 + SCROLL_BAR)
          .h(HEAD)
          .flex_none()
          .child(bevelButton("trash-head-corner-face", div(), W.cornerDown).size_full())
          .children(sortBars(W.reversed, W.cornerDown))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            W.cornerDown = true;
            told();
          })
          .on_click(() => {
            W.reversed = !W.reversed;
            told();
          }),
      );
    const list = div()
      .id("trash-list")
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
      // A click on the bare list lets go of the chosen row (a row's own click comes here too: skip that one).
      .on_click(() => {
        if (Date.now() - (this.picked ?? 0) < 100 || W.chosen === null) return;
        W.chosen = null;
        told();
      })
      .on_window_mouse_up("left", () => {
        if (!W.cornerDown) return;
        W.cornerDown = false;
        told();
      })
      .child(
        v_flex()
          .absolute()
          .left(-across.top)
          .top(0)
          .w(wide)
          .children(shown.map((r) => this.row(r))),
      )
      // Empty, it says what would be here (Andrew, 24 Nov: "a little bit of helper text to tell you what
      // would show up there"). Ours: Mac OS 9's empty Trash was a bare window.
      .when(n === 0, (el) =>
        el.child(
          v_flex()
            .absolute()
            .left(0)
            .top(0)
            .w(room.w)
            .h(room.h)
            .items_center()
            .justify_center()
            .px(12)
            .child(geneva(div()).w(Math.min(room.w - 24, EMPTY_WIDTH)).text_center().text_color(C.g7).child(EMPTY_WORDS)),
        ),
      );
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(across.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("trash-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("trash-body")
        .child(strip)
        .child(heads)
        .child(h_flex().flex_none().child(list).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(bar.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
    );
    const top = {
      id: "trash",
      title: "Trash",
      active,
      shaded: collapsed,
      // Closed, it shrinks back to the Trash on the desktop (zoomrects.js).
      onClose: () => {
        zoomBack(NAME);
        setShared(key("hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, NAME),
    };
    return framedGrow(top, body)
      .id("trash-window")
      .w(whole.w)
      .on_size_change((s) => noteFloat(NAME, s))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
