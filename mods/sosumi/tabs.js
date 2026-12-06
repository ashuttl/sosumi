// The shown space's tabs, as a Mac OS 9 tab control inside the window: a
// row of tabs along the top of the pane they switch, the chosen one lighter
// and open to the pane below. Measured from the Appearance control panel:
// each tab is 21 px tall, with slanted ends (icons/tab-*.svg), on three rows
// of base line (black, gray, white) that the chosen tab interrupts.
//
// A tab's label is its name, or what runs in it if nobody named it. A
// diamond is its agents' state (orange working, blue finished, red blinking:
// waiting for you). Click shows a tab, double-click renames it, right-click
// is its menu. Drag a tab onto another to move it there, as Herdr's own tab
// strip lets them be put in order: a black line shows at the side of the tab
// it will go to, as in the Spaces palette. (Ours: a Mac OS 9 tab control's
// tabs stayed where they were.)
//
// Two things Mac OS 9's tab controls did not have, because Herdr's tabs come
// and go where a control panel's did not: the chosen tab ends in an x that
// closes it (an anachronism, chosen on purpose), and after the last tab is a short tab
// with a +, whose menu starts a terminal or any agent installed on the
// space's machine in a new tab.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, panes, run, home, knownAgents } from "herdr";
import { C, charcoal, glyph, icon, tabDown, pressTab, openMenu, popMenu, paneTitle, tabTitle, statusColor, shortcutFor, cell, rest, line, inFront, BEHIND, split, closeTab, askRename } from "./kit.js";

// The space above the tabs is 4 px: what the strip's 29 leave (layouts/sosumi.json). The Appearance
// control panel leaves ten; a terminal wants the room more than a control panel did.

function label(t, all) {
  if (t.named) return t.name;
  const mine = all.filter((p) => p.tab === t.id);
  return mine.length === 1 ? paneTitle(mine[0], home()) : tabTitle(t, all);
}

function keyName(t) {
  const s = shortcutFor(`tab.select:${t.index}`);
  if (!s) return null;
  const mods = { cmd: "Command", shift: "Shift", opt: "Option", ctrl: "Control" };
  return [...s.mods.map((m) => mods[m]), s.key].join("-");
}

const DRAG_LAPSE = 4000; // a drag with no move for this long was let go somewhere it could not be heard

export default class Tabs {
  init() {
    this.dragged = null; // the tab pressed, which a move onto another tab makes a drag
    this.over = null; // the tab the pointer is on meanwhile
    this.moved = 0;
  }

  // Lets go of a drag. Says whether there was one.
  release() {
    if (this.dragged === null) return false;
    this.dragged = null;
    this.over = null;
    return true;
  }

  // The three rows under a tab: plain base line, or, under the chosen tab, the pane's own gray coming up to meet it.
  base(on) {
    // In a window that is behind: one gray line, open under the chosen tab, over the plain face.
    if (!this.live)
      return v_flex()
        .flex_none()
        .child(on ? line(cell(1, BEHIND.line), rest(C.g1), cell(1, BEHIND.line)) : line(rest(BEHIND.line)))
        .child(line(rest(C.g1)))
        .child(line(rest(C.g1)));
    if (!on) return v_flex().flex_none().child(line(rest(C.black))).child(line(rest(C.g3))).child(line(rest(C.white)));
    return v_flex()
      .flex_none()
      .child(line(cell(1, C.black), cell(1, C.g3), cell(1, C.white), rest(C.g1), cell(1, C.g2), cell(1, C.g4), cell(1, C.black)))
      .child(line(cell(2, C.g3), rest(C.g1), cell(2, C.g3)))
      .child(line(cell(1, C.white), rest(C.g1), cell(1, C.white)));
  }

  tab(t, all, at, tabs) {
    const on = t.active;
    const color = statusColor(t.status);
    const key = keyName(t);
    // In a window that is behind, a tab is flat: a gray line round one gray, its name gray (measured for a
    // tab at the back, reference/windows-behind-2x.png; the chosen tab is taken to be the pane's gray).
    const live = this.live;
    const fill = live ? (on ? C.g1 : C.g3) : on ? C.g1 : C.g2;
    // As tall as the ends beside it (21 px), its face taking what the three lines leave: the lines and an
    // 18 px face, each rounded for itself, can come a pixel short of that (kit.js, "whole pixels").
    const middle = v_flex()
      .flex_none()
      .h(21)
      .child(div().h(1).flex_none().bg(live ? C.black : BEHIND.line))
      .child(div().h(1).flex_none().bg(live ? C.g3 : fill))
      .child(div().h(1).flex_none().bg(live ? (on ? C.white : C.g2) : fill))
      .child(
        h_flex()
          .flex_1()
          .min_h(0)
          .items_start()
          .gap(5)
          .pl(3)
          .pr(4)
          .bg(fill)
          .text_color(live ? C.black : BEHIND.text)
          .child(div().max_w(240).truncate().child(label(t, all)))
          .when(Boolean(color), (el) =>
            el.child(div().mt(5).child(glyph("diamond", 7, 7, color).when(t.status === "blocked", (g) => g.loop("opacity", { from: 0.1, to: 1, period: 900 })))),
          )
          .when(on, (el) => el.child(this.closeMark(t))),
      );
    // Dark while the pointer is down on it: a tab that is not the chosen one, while the window is in front.
    const id = `tab-${t.id}`;
    const down = () =>
      tabDown(
        h_flex()
          .items_start()
          .gap(5)
          .pl(3)
          .pr(4)
          .child(div().max_w(240).truncate().child(label(t, all)))
          .when(Boolean(color), (el) => el.child(div().mt(5).child(glyph("diamond", 7, 7, color)))),
      );
    const pick = (e) => {
      if (e.click_count >= 2) askRename("tab", t.id);
      else run("tab.select", { id: t.id });
    };
    let el = v_flex()
      .id(id)
      .relative()
      .flex_none()
      .child(h_flex().h(21).flex_none().items_start().child(icon(`${on ? "tab-left-on" : "tab-left"}${live ? "" : "-off"}`, 12, 21)).child(middle).child(icon(`${on ? "tab-right-on" : "tab-right"}${live ? "" : "-off"}`, 11, 21)))
      .child(this.base(on))
      .when(this.down === id, (el) => el.child(down()))
      .on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        popMenu(
          [
            { label: "Rename…", act: { rename: ["tab", t.id] }, shortcut: null },
            { sep: true },
            { label: "Close Tab", act: { closeTab: t.id }, shortcut: null },
          ],
          e,
        );
      });
    // A press on a tab that is not in front is heard by its press and its release, each for itself (as
    // pressTab in kit.js: dark while the pointer is down on it, let go when the pointer is dragged off it).
    // A press on any tab may also become a drag: let go on another tab, it is moved to where that one is.
    const press = live && !on;
    el = el
      .on_mouse_down("left", (_e, cx) => {
        this.dragged = t.id;
        this.over = t.id;
        this.moved = Date.now();
        // (The chosen tab is not drawn again for its press: a click whose press drew the window again is not reported.)
        if (!press) return;
        this.down = id;
        cx.notify();
      })
      .on_mouse_move((_e, cx) => {
        if (this.dragged === null) return;
        const now = Date.now();
        // Let go outside the tabs, where no release is heard: the next move over a tab is not a drag.
        if (now - this.moved > DRAG_LAPSE) {
          this.release();
          cx.notify();
          return;
        }
        this.moved = now;
        if (this.over === t.id) return;
        this.over = t.id;
        cx.notify();
      })
      .on_mouse_up("left", (e, cx) => {
        const moving = this.dragged;
        const over = this.over;
        const was = this.release();
        if (this.down === id) {
          this.down = null;
          cx.notify();
          pick(e);
          return;
        }
        if (was && moving !== t.id && over === t.id) run("tab.move", { id: moving, index: at + 1 });
        if (was && over !== moving) cx.notify();
      })
      .on_hover((hovered, cx) => {
        if (hovered || this.down !== id) return;
        this.down = null;
        cx.notify();
      });
    if (!press) el = el.on_click(pick);
    // Where the dragged tab will go: a black line two px thick, at the side of this tab it comes from.
    const from = this.dragged === null ? -1 : tabs.findIndex((x) => x.id === this.dragged);
    if (from >= 0 && from !== at && this.over === t.id) el = el.child(div().absolute().top(0).w(2).h(21).bg(C.black).when(from < at, (mark) => mark.right(0)).when(from > at, (mark) => mark.left(0)));
    if (key) el = el.tooltip(key);
    return el;
  }

  // The x at the end of the chosen tab: closes the tab. It darkens under the pointer and while pressed.
  closeMark(t) {
    return div()
      .id(`tab-close-${t.id}`)
      .flex_none()
      .mt(3)
      .w(11)
      .h(11)
      .flex()
      .items_center()
      .justify_center()
      .tooltip("Close tab")
      .hover((s) => s.bg(C.g3))
      .active((s) => s.bg(C.g5))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        cx.stop_propagation();
        closeTab(t.id);
      })
      .child(glyph("close-x", 7, 7, this.live ? C.black : C.disabled));
  }

  // The + tab: what a new tab can start, as a menu at the pointer.
  plus() {
    const live = this.live;
    const middle = v_flex()
      .flex_none()
      .h(21)
      .child(div().h(1).flex_none().bg(live ? C.black : BEHIND.line))
      .child(div().h(1).flex_none().bg(live ? C.g3 : C.g2))
      .child(div().h(1).flex_none().bg(C.g2))
      .child(div().flex_1().min_h(0).px(1).pt(5).bg(live ? C.g3 : C.g2).child(glyph("plus", 7, 7, live ? C.black : C.disabled)));
    const tab = v_flex()
      .id("tab-new")
      .relative()
      .flex_none()
      .tooltip("New tab")
      .child(h_flex().h(21).flex_none().items_start().child(icon(live ? "tab-left" : "tab-left-off", 12, 21)).child(middle).child(icon(live ? "tab-right" : "tab-right-off", 11, 21)))
      .child(this.base(false))
      .when(this.down === "tab-new", (el) => el.child(tabDown(div().px(1).pt(5).child(glyph("plus", 7, 7, C.white)))));
    const menu = (_e, cx) => {
        const machine = spaces().find((s) => s.active)?.machine ?? null;
        cx.spawn(async () => {
          let list = [];
          try {
            list = (await knownAgents({ on: machine })).filter((a) => a.installed);
          } catch {}
          openMenu([
            { label: "New Terminal", act: { run: ["tab.new"] } },
            ...(list.length ? [{ sep: true }] : []),
            ...list.map((a) => ({ label: a.name, program: a, act: { run: ["tab.new", { argv: a.run }] }, shortcut: null })),
          ]);
        });
    };
    return live ? pressTab(tab, this, "tab-new", menu) : tab.on_click(menu);
  }

  render() {
    // The tabs are the main window's: flat and gray while another window is in front of it.
    this.live = inFront("main");
    const all = panes();
    const tabs = spaces().find((s) => s.active)?.tabs ?? [];
    // While the tab is split, the window's inside line is one px further in than its edges' (kit.js), and
    // this strip carries it down its own first and last px. The tabs stay where they are: the space before
    // the first is a px less.
    const inset = split();
    const gap = (grow) => {
      const col = v_flex().child(div().h(21).flex_none()).child(this.base(false));
      return grow ? col.flex_1().min_w(0) : col.w(inset ? 3 : 4).flex_none();
    };
    const side = () =>
      div()
        .w(1)
        .h_full()
        .flex_none()
        .bg(this.live ? C.black : BEHIND.line);
    const strip = charcoal(v_flex())
      .bg(C.g2)
      .child(div().h(1).flex_none().bg(this.live ? C.white : C.g2))
      // The room above the tabs takes what the rest leaves of the strip, so that the tabs' last line is the
      // strip's last, whatever the rounding (kit.js, "whole pixels").
      .child(div().flex_1().min_h(0))
      .child(
        h_flex()
          .flex_none()
          .items_start()
          .child(gap(false))
          .children(tabs.map((t, i) => this.tab(t, all, i, tabs)))
          .child(this.plus())
          .child(gap(true)),
      );
    if (!inset) return strip.id("tabs").size_full();
    return div().id("tabs").flex().size_full().child(side()).child(strip.flex_1().min_w(0).h_full()).child(side());
  }
}
