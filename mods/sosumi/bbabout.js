// About BBEdit: the Apple menu's first item while BBEdit is in front. The box is BBEdit 5.1.1's own
// (reference/bbedit/about/): its picture, who made it, and under a line how much memory is in use. A
// click sets the credits rolling up, to the princes of insufficient light and the distinguished beta
// sites; they stop when the last of them reaches the top.
//
// Measured, from the box in Mac OS 9.0 in Infinite Mac, one px for one:
// - 414 x 318 in a black line. Inside the line #bbbbbb along the top and down the left, #999999 then
//   #555555 down the right and along the foot; white inside.
// - The credits show through a room 409 x 264, the box's top two px down. They are one picture, 409 x
//   696, put together from 190 frames of the box as it rolled (themes/sosumi/tools/bbedit_about.py):
//   every word and its place is BBEdit's. They roll 432 px in all, at 30 px a second (timed: 29.5).
// - A line of #808080, 394 px, 8 in; under it the two bars, 265 x 16 in a line of #777777, 105 px in,
//   7 and 27 px under the line: what is used in #777777 with its figure in white, what is free in the
//   highlight's pale blue (#ccccff) with its figure in black, and the share used at the right. The
//   words beside them are the capture's.
//
// What the bars say is ours, since a mod has no memory partition: BBEdit Memory is the document's size
// against the 256 K that can be changed here; System Memory is the Mac's own, in use and free.
// FROM MEMORY, not seen: that a second click puts the box away (the first was seen to start the credits).

import { div, image } from "gpui-kit";
import { props, exec, checking, window as appWindow } from "herdr";
import { C, ASSETS, geneva9, closeOverlay } from "./kit.js";
import { NOW } from "./bbstate.js";

const BOX = { w: 414, h: 318 };
const ROOM = { w: 409, h: 264 };
const CREDITS = { h: 696, roll: 432, speed: 30 };
const LINES = { light: "#bbbbbb", mid: "#999999", dark: "#555555" };
const LIMIT = 256; // K: what BBEdit changes here (bbedit.js)

/** How wide the box is, for whoever opens it. */
export const BB_ABOUT_WIDTH = BOX.w;

const k = (n) => `${Math.round(n)}K`;

export default class BBAbout {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.at = 0; // how far the credits have rolled, px
    this.since = null; // when they were set rolling
    this.system = null; // { used, free } in K
    if (!cx || checking()) return;
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(250, () => this.handle.focus());
    cx.timer.every(33, (cx) => {
      if (this.since === null || this.at >= CREDITS.roll) return;
      this.at = Math.min(CREDITS.roll, Math.floor(((Date.now() - this.since) * CREDITS.speed) / 1000));
      cx.notify();
    });
    cx.spawn(async (cx) => {
      try {
        // Linux says it all in one file, in K: what is there, and what could be had ("available").
        if (appWindow()?.platform === "linux") {
          const m = await exec("sh", ["-c", "cat /proc/meminfo"], { timeout: 5000 });
          const k = (name) => Number(new RegExp(`^${name}:\\s+(\\d+)`, "m").exec(m.stdout)?.[1] ?? 0);
          const all = k("MemTotal");
          const spare = k("MemAvailable") || k("MemFree");
          if (m.code === 0 && all > 0) this.system = { used: Math.max(0, all - spare), free: spare };
          cx.notify();
          return;
        }
        const r = await exec("sh", ["-c", "sysctl -n hw.memsize; vm_stat"], { timeout: 5000 });
        if (r.code !== 0) return;
        const total = Number(r.stdout.split("\n")[0]) / 1024;
        const page = Number(/page size of (\d+)/.exec(r.stdout)?.[1] ?? 4096) / 1024;
        const pages = (name) => Number(new RegExp(`${name}:\\s+(\\d+)`).exec(r.stdout)?.[1] ?? 0);
        const free = (pages("Pages free") + pages("Pages inactive") + pages("Pages speculative")) * page;
        if (total > 0) this.system = { used: Math.max(0, total - free), free };
        cx.notify();
      } catch {}
    });
  }

  // One bar: what is used and what is free, each with its figure in its middle, and the share used after it.
  bar(y, used, free) {
    const all = used + free;
    const share = all > 0 ? used / all : 0;
    const wide = 263; // inside the line
    const u = Math.max(0, Math.min(wide, Math.round(wide * share)));
    const word = (text, x, w, color) =>
      geneva9(div()).absolute().left(x).top(1).w(w).h(14).flex().justify_center().overflow_hidden().whitespace_nowrap().text_color(color).child(text);
    return div()
      .absolute()
      .left(105)
      .top(y)
      .w(304)
      .h(16)
      .bg(C.white)
      .child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(265)
          .h(16)
          .bg("#777777")
          .child(
            div()
              .absolute()
              .left(1 + u)
              .top(1)
              .w(wide - u)
              .h(14)
              .bg("#ccccff"),
          )
          .child(u > 30 ? word(k(used), 1, u, C.white) : div())
          .child(wide - u > 30 ? word(k(free), 1 + u, wide - u, C.black) : div()),
      )
      .child(geneva9(div()).absolute().left(272).top(1).whitespace_nowrap().text_color(C.black).child(`${Math.round(share * 100)}%`));
  }

  render() {
    const doc = Math.min(LIMIT, (NOW.size ?? 0) / 1024);
    const inside = div()
      .absolute()
      .left(1)
      .top(1)
      .w(BOX.w - 2)
      .h(BOX.h - 2)
      .bg(C.white)
      .child(div().absolute().left(0).top(0).right(0).h(1).bg(LINES.light))
      .child(div().absolute().left(0).top(0).bottom(0).w(1).bg(LINES.light))
      .child(div().absolute().right(1).top(1).bottom(1).w(1).bg(LINES.mid))
      .child(div().absolute().left(1).right(1).bottom(1).h(1).bg(LINES.mid))
      .child(div().absolute().right(0).top(0).bottom(0).w(1).bg(LINES.dark))
      .child(div().absolute().left(1).right(0).bottom(0).h(1).bg(LINES.dark))
      // The credits, seen through their room.
      .child(
        div()
          .absolute()
          .left(1)
          .top(1)
          .w(ROOM.w)
          .h(ROOM.h)
          .overflow_hidden()
          .child(image(`${ASSETS}/icons/bbedit-credits.png`).absolute().left(0).top(-this.at).w(ROOM.w).h(CREDITS.h))
          // Until they roll, only the first page shows: what comes next is not drawn under it (as in the
          // capture, where the room's last 17 px are white until the first step).
          .when(this.since === null, (el) => el.child(div().absolute().left(0).top(247).w(ROOM.w).h(ROOM.h - 247).bg(C.white))),
      )
      .child(div().absolute().left(9).top(265).w(394).h(1).bg("#808080"))
      .child(
        div()
          .absolute()
          .left(1)
          .top(266)
          .w(ROOM.w)
          .h(48)
          .child(image(`${ASSETS}/icons/bbedit-about-foot.png`).absolute().left(0).top(0).w(ROOM.w).h(48))
          .child(this.bar(7, doc, LIMIT - doc))
          .child(this.system ? this.bar(27, this.system.used, this.system.free) : this.bar(27, 0, 1)),
      );
    return div()
      .id("bb-about")
      .relative()
      .w(BOX.w)
      .h(BOX.h)
      .bg(C.black)
      .track_focus(this.handle)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        // The first click sets the credits rolling; the next puts the box away.
        if (this.since === null) {
          this.since = Date.now();
          cx.notify();
        } else closeOverlay(this.id);
      })
      .on_key_down((e, cx) => {
        if (e.key !== "escape" && e.key !== "enter") return;
        closeOverlay(this.id);
        cx.stop_propagation();
      })
      .child(inside);
  }
}
