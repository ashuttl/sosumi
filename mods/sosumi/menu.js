// A Platinum menu: props { items, owner, width, height, at, parent }. The row
// under the pointer is chosen; the button let go on it acts and closes. Menus hang from the
// menu bar's titles (owner) or pop up at the pointer.
//
// An item with a menu of its own ({ sub: [items] }) has an arrow at its right
// end, and its menu opens beside it while the pointer is on it: a menu of its
// own again, which knows the one it came from (parent). Measured, from the
// Finder's contextual menus (reference/desktop-context-menu-view-2x.png,
// -arrange-2x.png): the arrow, 6 x 11, two px down its row and ending six px
// before the menu's right bevel; the submenu's first item level with the item
// it came from; its left outline five px inside the menu's right one, or,
// where there is no room to the right, its right outline nine px inside the
// menu's left one. The item stays chosen while its menu is open.
//
// A chosen item does not cover the menu's bevel, as was drawn here before:
// the bevel shows through it, a step lighter at the left (and along the top
// of the first item) and a step darker at the right (measured in the same
// captures, for Lavender: #6666cc and #000088 on #333399; along the foot of
// the last item it is taken to be the same, NOT measured).
//
// A menu too tall for the screen ends at the screen's foot, and its last row is a small black triangle
// pointing down: the pointer on it, the items move up a row at a time, and a triangle pointing up takes
// the first row, which moves them back. As Mac OS did it; the triangles' shape and the pace are FROM
// MEMORY, not measured.
//
// Choosing, as Mac OS did it:
// - The button need not be let go where it was pressed. Press a title in the
//   menu bar, keep the button down, move to an item and let go: the item is
//   chosen. (So a row hears the button let go, not Herdr's "click", which
//   wants the press on the row too.) A menu that came up under the pointer,
//   as a pop-up menu button's does, would be chosen from by the very click
//   that brought it up: there the button let go within STICKY ms of the menu
//   opening is not a choice, and the menu stays up, as a quick click left
//   any menu up.
// - The chosen item flashes before the menu goes: FLASHES times off and on,
//   as the General Controls panel's Menu Blinking had it set (3, its
//   default). FROM MEMORY, not measured: how long each flash lasted.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, run } from "herdr";
import { front } from "./stickies.js";
import { C, MENU, SMALL_MENU, geneva, menuIcon, menuSize, withShortcuts, openMenu, zoom, charcoal, glyph, icon, programIcon, perform, closeOverlay, shared, setShared, menuOpens, menuShuts, menuChosen, menuTick } from "./kit.js";

const MOD_GLYPH = { cmd: "cmd", shift: "shift", opt: "opt", ctrl: "ctrl" };

// Measured with the rest of the menu (see MENU in kit.js).
const SEPARATOR = "#888888"; // a separator's dark line; a white one lies under it
const SHADOW = "#222222";
const SUB = { over: 5, overLeft: 9, arrow: { w: 6, h: 11, left: 3, top: 2 } };
const FLASHES = 3; // Menu Blinking's default
const FLASH = 50; // ms an item is off, and on again: FROM MEMORY
const ROLL = 45; // ms between rows while the pointer is on a too-tall menu's arrow: FROM MEMORY
const STICKY = 350; // ms: a button let go this soon after a pop-up came up under it is the click that brought it up

// The submenu open from each menu, by overlay id. Kept by the module, which every copy of the mod shares.
const subs = new Map(); // a menu's id -> { id: its submenu's, index: the item it came from }

export default class Menu {
  init() {
    this.at = -1;
    const p = props() ?? {};
    this.id = p.overlay;
    this.owner = p.owner ?? null;
    this.parent = p.parent ?? null;
    this.small = p.small === true; // a Control Strip module's menu (kit.js: SMALL_MENU)
    this.place = p.at ?? null; // where its top left is, in real pixels; without it there are no submenus
    this.items = p.items ?? [];
    this.width = p.width;
    this.opened = Date.now();
    this.full = p.full ?? p.height; // how tall all its items are; p.height is how much of that shows
    this.shown = p.height;
    this.scroll = 0; // px of the items above the menu's top
    this.rolling = 0; // -1 or 1 while the pointer is on an arrow
    this.flash = null; // while the chosen item flashes: { i: which, on: is it drawn chosen now }
    this.gone = false;
    // A press in a menu is not a press on the window under it (wm.js).
    if (this.id) menuOpens();
  }

  // The overlay is going (a choice, Esc, a click beside it): let go of the title.
  close() {
    this.gone = true;
    if (this.id) menuShuts();
    // Its submenu goes with it. And if this is a submenu that its own menu did not put away (a choice in
    // it, Esc, a press beside it), that menu goes too: menus are put away together.
    this.shutSub();
    if (this.parent && subs.get(this.parent)?.id === this.id) {
      subs.delete(this.parent);
      closeOverlay(this.parent);
    }
    const open = shared("sosumi.menu");
    if (open && open.id === this.id) {
      setShared("sosumi.menu", null);
      setShared("sosumi.menu.shut", { owner: open.owner, at: Date.now() });
    }
    // A menu takes the keys while it is open. If a note is the front window, they go back to it.
    if (front()) run("sosumi.sticky-focus");
    // Or to the Calculator, if that is the front window (it listens only then).
    else {
      run("sosumi.calc-focus");
      run("sosumi.puzzle-focus"); // or to the Puzzle
      run("sosumi.text-focus"); // or to SimpleText's text, likewise
      run("sosumi.pv-focus"); // or to PictureViewer's front picture
      run("sosumi.ar-focus"); // or to Acrobat Reader's front document
    }
  }

  choose(it, cx, i = this.items.indexOf(it)) {
    if (i >= 0 && this.covered(i)) return;
    // An item with a menu of its own is not chosen, its menu is: unless it does something itself, as a
    // folder in the Apple menu did (chosen, it opened; its menu listed what was in it).
    if (!it || it.disabled || it.sep || (it.sub && !it.act) || this.flash) return;
    const done = () => {
      if (this.gone) return; // put away while it flashed (Esc, a press beside it): nothing is chosen
      this.shutSub();
      closeOverlay(this.id); // (a submenu takes its menu with it: close)
      perform(it.act);
    };
    if (!cx?.timer) return done();
    // It flashes first: off and on, FLASHES times, and then the menu goes. Nothing else is heard meanwhile.
    this.shutSub();
    // (`i` is given by the row: the items a row is drawn from are not the same objects as this.items.)
    menuChosen();
    this.flash = { i, on: false };
    let left = FLASHES * 2 - 1;
    const step = (cx) => {
      if (this.gone) return;
      if (left <= 0) return done();
      left -= 1;
      this.flash.on = !this.flash.on;
      cx.notify();
      cx.timer.after(FLASH, step);
    };
    cx.notify();
    cx.timer.after(FLASH, step);
  }

  // The button let go on the item `it`: it is chosen, unless this is the end of the click that brought the
  // menu up under the pointer (see the top of this file). A menu hung from a title in the menu bar is not
  // under the pointer as it opens, so there the button let go on an item is always a choice.
  release(it, cx, i) {
    if (this.covered(i)) return;
    if (!this.owner && !this.parent && Date.now() - this.opened < STICKY) return;
    this.choose(it, cx, i);
  }

  // How much further the items can move up.
  more() {
    return Math.max(0, this.full - this.shown - this.scroll);
  }

  // Is the item `i` under one of the arrows (or out of sight)?
  covered(i) {
    if (this.full <= this.shown) return false;
    const it = this.items[i];
    const top = this.topOf(i) - this.scroll;
    const tall = it?.sep ? MENU.sep : this.small ? SMALL_MENU.row : menuIcon(it ?? {}) ? MENU.iconRow : MENU.row;
    return (this.scroll > 0 && top < MENU.frame + MENU.row) || (this.more() > 0 && top + tall > this.shown - MENU.frame - MENU.row);
  }

  // The pointer is on an arrow: the items move a row at a time until it leaves or there are no more.
  roll(way, cx) {
    if (this.flash || this.rolling === way) return;
    this.rolling = way;
    this.at = -1;
    this.shutSub();
    const step = (cx) => {
      if (this.gone || this.rolling !== way) return;
      const to = Math.max(0, Math.min(this.full - this.shown, this.scroll + way * MENU.row));
      if (to === this.scroll) return void (this.rolling = 0);
      this.scroll = to;
      cx.notify();
      cx.timer.after(ROLL, step);
    };
    step(cx);
  }

  // An arrow's row, at the menu's top (way -1) or foot (1).
  arrow(way) {
    let tri = v_flex().items_center();
    for (let n = 0; n < 6; n++) tri = tri.child(div().h(1).w(way > 0 ? 11 - 2 * n : 1 + 2 * n).flex_none().bg(C.black));
    let el = div()
      .id(`menu-arrow-${way}`)
      .absolute()
      .left(0)
      .right(0)
      .h(MENU.row)
      .bg(C.g2)
      .flex()
      .items_center()
      .justify_center()
      .on_mouse_move((_e, cx) => this.roll(way, cx))
      .on_hover((over) => {
        if (!over && this.rolling === way) this.rolling = 0;
      })
      .child(tri);
    return way > 0 ? el.bottom(0) : el.top(0);
  }

  shutSub() {
    const sub = subs.get(this.id);
    if (!sub) return;
    subs.delete(this.id);
    closeOverlay(sub.id);
  }

  // How far down the menu the item `i` starts, the outline counted.
  topOf(i) {
    let y = MENU.frame;
    for (const it of this.items.slice(0, i)) y += it.sep ? MENU.sep : this.small ? SMALL_MENU.row : menuIcon(it) ? MENU.iconRow : MENU.row;
    return y;
  }

  // The menu of the item `i`, beside it: to the right, or to the left where the screen ends.
  openSub(i) {
    const it = this.items[i];
    if (!it?.sub || it.disabled || !this.place || !this.id) return;
    const z = zoom();
    const view = window.viewport_size();
    const { w, h } = menuSize(withShortcuts(it.sub));
    // (Herdr keeps a pop-up a little way inside its window: a menu asked for at the screen's very edge, as
    // the Apple menu is in full screen, stands a few px right of `place`, and its submenu that much left of
    // where it should. Left so, 2026-11-22: close enough.)
    let x = this.place.x + (this.width - 1 - SUB.over) * z;
    if (x + (w + 1) * z > view.width) x = Math.max(0, this.place.x + (SUB.overLeft - (w - 1)) * z);
    const y = Math.max(0, Math.min(this.place.y + (this.topOf(i) - this.scroll - 1) * z, view.height - (h + 1) * z));
    subs.set(this.id, { id: openMenu(it.sub, { x, y }, { parent: this.id }), index: i });
  }

  // The pointer is on the item `i`: it is chosen, and a submenu open from another item goes.
  over(i, cx) {
    if (this.flash || this.covered(i)) return;
    this.rolling = 0; // off the arrow and on an item (the arrow is not always told that the pointer left)
    const sub = subs.get(this.id);
    if (this.at === i && (!this.items[i]?.sub || sub?.index === i)) return;
    if (this.at !== i && i >= 0 && this.items[i] && !this.items[i].sep && !this.items[i].disabled) menuTick();
    this.at = i;
    if (sub && sub.index !== i) this.shutSub();
    if (!subs.has(this.id)) this.openSub(i);
    cx.notify();
  }

  shortcut(s, fg) {
    let el = h_flex().flex_none().items_center().gap(1);
    for (const m of s.mods) el = el.child(glyph(MOD_GLYPH[m], 9, 9, fg));
    return el.child(div().child(s.key));
  }

  row(it, i) {
    // A separator runs from edge to edge inside the outline, over the bevel.
    if (it.sep) return v_flex().h(MENU.sep).w_full().flex_none().pt(2).child(div().h(1).flex_none().bg(SEPARATOR)).child(div().h(1).flex_none().bg(C.white));
    // The item whose submenu is open stays chosen, wherever the pointer is.
    const sub = subs.get(this.id);
    const on = (this.flash ? i === this.flash.i && this.flash.on : sub ? i === sub.index : i === this.at) && !it.disabled;
    const last = this.items.length - 1;
    const pictured = menuIcon(it);
    const fg = it.disabled ? C.disabled : on ? C.selectText : C.black;
    // A small menu's row: the bullet of what is chosen now, and the name, in Geneva 10.
    if (this.small)
      return geneva(h_flex())
        .id(`mi-${i}`)
        .relative()
        .h(SMALL_MENU.row)
        .w_full()
        .flex_none()
        .items_start()
        .text_color(fg)
        .when(on, (e) => e.bg(C.select))
        .on_mouse_move((_e, cx) => this.over(i, cx))
        .on_mouse_up("left", (_e, cx) => this.release(it, cx, i))
        .on_click((_e, cx) => this.choose(it, cx, i))
        .child(div().w(SMALL_MENU.lead).h_full().flex_none().pl(2).pt(4).when(Boolean(it.checked), (e) => e.child(glyph("bullet", 5, 5, fg))))
        .child(div().flex_1().min_w(0).whitespace_nowrap().child(it.label))
        .child(div().w(SMALL_MENU.tail).flex_none());
    const mark = it.checked ? glyph("check", 9, 6, fg) : it.mark === "diamond" ? glyph("diamond", 7, 7, on ? fg : (it.markColor ?? fg)) : null;
    let lead = div().w(MENU.lead).flex_none().flex().items_center().justify_center();
    if (mark) lead = lead.child(mark);
    let el = h_flex()
      .id(`mi-${i}`)
      .h(pictured ? MENU.iconRow : MENU.row)
      .w_full()
      .flex_none()
      .items_center()
      .relative()
      .text_color(fg)
      .when(on, (e) =>
        e
          .bg(C.select)
          // The bevel, showing through.
          .child(div().absolute().left(0).top(0).bottom(0).w(1).bg(C.hiliteDark))
          .child(div().absolute().right(0).top(i === 0 ? 1 : 0).bottom(0).w(1).bg(C.selectDark))
          .when(i === 0, (e) => e.child(div().absolute().left(0).right(1).top(0).h(1).bg(C.hiliteDark)))
          .when(i === last, (e) => e.child(div().absolute().left(1).right(0).bottom(0).h(1).bg(C.selectDark))),
      )
      .on_mouse_move((_e, cx) => this.over(i, cx))
      .on_mouse_up("left", (_e, cx) => this.release(it, cx, i))
      // (Herdr's click is kept beside it: a press and a release on the row is a choice whenever it comes,
      // and whichever of the two is heard second finds the item flashing already and does nothing.)
      .on_click((_e, cx) => this.choose(it, cx, i))
      // An item that has a menu of its own and also does something (a folder in the Apple menu) is chosen
      // by the press itself: with its menu open, the press puts that menu away, and this one with it,
      // before the button is let go, so the click is never heard.
      .when(Boolean(it.sub && it.act && !it.disabled), (e) =>
        e.on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          this.choose(it); // at once, without the flash: the menu is on its way out already
        }),
      )
      .child(lead);
    // An icon starts two px left of where a name without one does.
    if (pictured) el = el.child(it.program !== undefined ? programIcon(it.program, MENU.icon) : icon(it.icon, MENU.icon)).child(div().w(MENU.iconGap).flex_none());
    // A colour's swatch (a pop-up menu of colours): 21 x 12 in a black line, one px down from the row's top,
    // right after the check mark's room, and five px before the name (measured: appearance-highlight-menu-2x.png).
    else if (it.swatch) el = el.child(div().w(21).h(12).flex_none().mt(-2).border(1).border_color(C.black).bg(it.swatch)).child(div().w(5).flex_none());
    else el = el.child(div().w(MENU.indent).flex_none());
    el = el.child(div().flex_1().min_w(0).truncate().child(it.label));
    if (it.shortcut) el = el.child(this.shortcut(it.shortcut, fg));
    if (it.sub) return el.child(div().w(MENU.tail).h_full().flex_none().pl(SUB.arrow.left).pt(SUB.arrow.top).child(glyph("submenu", SUB.arrow.w, SUB.arrow.h, fg)));
    return el.child(div().w(MENU.tail).flex_none());
  }

  render() {
    const p = props() ?? {};
    const items = p.items ?? [];
    const list = charcoal(v_flex())
      .id("menu-list")
      .absolute()
      .top(-this.scroll)
      .left(0)
      .w_full()
      .h(this.full - 2 * MENU.frame)
      .on_hover((over, cx) => {
        if (!over) this.rolling = 0;
        if (over || this.at < 0 || this.flash) return;
        this.at = -1;
        cx.notify();
        // (With a submenu open its item stays chosen: row.)
      })
      .children(items.map((it, i) => this.row(it, i)));
    return div()
      .id("menu")
      .relative()
      // Its own size, not the overlay's: everything inside is placed
      // absolutely, so there is no content to size it otherwise.
      .w(p.width + 1)
      .h(p.height + 1)
      // Platinum's shadow: one dark line down the right and along the bottom, starting two px in.
      .child(div().absolute().left(2).top(2).right(0).bottom(0).bg(SHADOW))
      .child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(p.width)
          .h(p.height)
          .border(1)
          .border_color(C.black)
          .bg(C.g2)
          .child(
            // The bevel lies under the items, not around them: the first and
            // last items reach the outline, and a chosen item or a separator
            // covers the bevel from edge to edge. White along the top and
            // left, shade along the right and bottom; the two corners where
            // they would meet are left as face.
            div()
              .relative()
              .size_full()
              .child(div().absolute().top(0).left(0).right(1).h(1).bg(C.white))
              .child(div().absolute().top(0).left(0).bottom(1).w(1).bg(C.white))
              .child(div().absolute().top(1).right(0).bottom(0).w(1).bg(C.g6))
              .child(div().absolute().left(1).right(0).bottom(0).h(1).bg(C.g6))
              .overflow_hidden()
              .child(list)
              .children([...(this.scroll > 0 ? [this.arrow(-1)] : []), ...(this.more() > 0 ? [this.arrow(1)] : [])]),
          ),
      );
  }
}
