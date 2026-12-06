// Zoom rectangles: what Mac OS drew when an icon was opened. The outline of
// a window grows from the icon to where the window will be, and then the
// window is there; closed, it shrinks back to the icon.
//
// Measured from a screen recording of a disk opened and closed in Mac OS 9
// (reference/zoom-rects-open-frames.png, video/zoom-rects-open.mp4): six
// outlines, one more in each frame of the recording (a sixtieth of a second
// apart there), each staying once drawn; then all go and the window is
// shown. Each outline is between the icon's square and the window's
// rectangle, and each is the square root of two times as far along as the
// one before, the sixth being that much short of the window itself. The
// lines are one px, gray on the recording (Mac OS drew them with its gray
// pattern, every other dot): here they are the dotted line every outline of
// ours is (drag.js).
//
// Opened as an overlay of its own with props { from, to, shrink, act }:
// rectangles { x, y, w, h } in the units Herdr's zoom multiplies; shrink:
// from the window back to the icon; act: what to do when it is over (as a
// menu item's act: perform in kit.js), which is how the window is opened
// only once the outlines have reached it.

import { div } from "gpui-kit";
import { props, openOverlay } from "herdr";
import { perform, closeOverlay } from "./kit.js";
import { dottedRect } from "./drag.js";

const STEPS = 6;
const EVERY = 17; // ms from one outline to the next: a frame of the recording

/** Draws the outlines from `from` to `to` (or back, with shrink), then does `act`. */
export function zoomRects(from, to, act = null, shrink = false) {
  openOverlay({ mod: "sosumi", kind: "window", frame: "none", width: 1, height: 1, at: { x: 0, y: 0 }, props: { role: "zoom-rects", from, to, shrink, act } });
}

export default class ZoomRects {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.shown = 1;
    this.over = false;
    cx.timer.every(EVERY, (cx) => {
      if (this.over) return;
      this.shown += 1;
      if (this.shown > STEPS) {
        this.over = true;
        closeOverlay(this.id);
        perform(p.act);
        return;
      }
      cx.notify();
    });
  }

  render() {
    const p = props() ?? {};
    if (!p.from || !p.to || this.over) return div();
    const at = (n) => {
      // The nth outline, counted from the icon: 2 to the power of half of (n - 7) of the way to the window.
      const f = Math.pow(2, (n - STEPS - 1) / 2);
      const mix = (a, b) => Math.round(a + (b - a) * f);
      return { x: mix(p.from.x, p.to.x), y: mix(p.from.y, p.to.y), w: Math.max(2, mix(p.from.w, p.to.w)), h: Math.max(2, mix(p.from.h, p.to.h)) };
    };
    const rects = [];
    for (let i = 1; i <= Math.min(this.shown, STEPS); i++) {
      const r = at(p.shrink ? STEPS + 1 - i : i);
      rects.push(...dottedRect(r.x, r.y, r.w, r.h));
    }
    return div().id("zoom-rects").relative().w(1).h(1).children(rects);
  }
}
