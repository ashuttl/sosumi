// The bar along the bottom of the window, where Mac OS 9 windows had their
// scroll bar and, at its right end, the grow box. Herdr scrolls its
// terminals itself, so the bar carries other things. At the left, where
// document windows kept their view controls, two buttons split the focused
// pane: a new terminal to its right, or below it. Then what Herdr's own
// status bar says: which machine the space is on and how its agents are
// doing, and at the right, where the focused terminal is (its folder and
// git branch).
//
// The bar is as tall as a Mac OS 9 scroll bar: a black line, and 14 px.
//
// The grow box is real: drag it to size the window (see drag.js). It is 15
// px square and, as in Mac OS, has no cursor or tooltip of its own. Its
// bitmap is from a ClarisWorks document window in a Mac OS 9 screenshot.
// As in Mac OS 9 it is part of the window's border and lies over the line
// round the window's inside, so only its top left 14 px are in this bar: its
// last column and row are drawn by the window's edges (kit.js has how).

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, panes, agents, run, home } from "herdr";
import { C, geneva9, icon, glyph, tildePath, inFront, BEHIND, split, GROW_BOX } from "./kit.js";
import { handle } from "./drag.js";

function tally(list) {
  const n = (s) => list.filter((a) => a.status === s).length;
  const parts = [];
  if (n("blocked")) parts.push(`${n("blocked")} waiting for you`);
  if (n("done")) parts.push(`${n("done")} finished`);
  if (n("working")) parts.push(`${n("working")} working`);
  if (n("idle")) parts.push(`${n("idle")} idle`);
  return parts.join(", ");
}

export default class Status {
  init() {}

  // One of the small buttons at the bar's left end, where Mac OS 9 document
  // windows kept their view controls: flat, lit from the top left, darker
  // while pressed, with a black line after it.
  control(id, art, tooltip, onClick) {
    return h_flex()
      .flex_none()
      .h_full()
      .child(
        div()
          .id(id)
          .flex_none()
          .w(17)
          .h_full()
          .flex()
          .items_center()
          .justify_center()
          .border_t(1)
          .border_l(1)
          .border_color(C.white)
          .tooltip(tooltip)
          .active((s) => s.bg(C.g6))
          .on_click(() => onClick())
          .child(glyph(art, 9, 7, C.black)),
      )
      .child(div().w(1).h_full().bg(C.black));
  }

  render() {
    const space = spaces().find((s) => s.active);
    const mine = panes().filter((p) => space?.tabs.some((t) => t.id === p.tab));
    const pane = mine.find((p) => p.focused);
    const here = agents().filter((a) => a.space === space?.id);
    const left = [space ? space.machine || "This Computer" : null, tally(here) || null].filter(Boolean).join("  ·  ");
    const right = pane?.cwd ? [tildePath(pane.cwd, home()), pane.branch].filter(Boolean).join("  ·  ") : "";
    // While the tab is split the panes above have a black line of their own, one px further in than the
    // window's edges' (kit.js). So the line over the strip is the strip's gray instead (one line, not two),
    // and the strip carries the panes' left line on down its own first px.
    const inset = split();
    const strip = v_flex()
      .child(div().h(1).flex_none().bg(inset ? C.g3 : C.black))
      .child(
        // What the line leaves of the strip's 15 px: 14, to the display's pixel (kit.js, "whole pixels").
        h_flex()
          .flex_1()
          .min_h(0)
          .items_start()
          .bg(C.g3)
          .child(this.control("split-right", "split-right", "Split the focused pane: new terminal to its right", () => run("pane.split", { direction: "right" })))
          .child(this.control("split-down", "split-down", "Split the focused pane: new terminal below it", () => run("pane.split", { direction: "down" })))
          .child(
            geneva9(h_flex())
              .flex_1()
              .min_w(0)
              .h_full()
              .items_center()
              .gap(12)
              .px(6)
              .border_t(1)
              .border_color(C.white)
              // Gray while the window is behind another.
              .text_color(inFront("main") ? C.black : BEHIND.text)
              .child(div().flex_1().min_w(0).truncate().child(left))
              .child(div().flex_none().max_w(420).truncate().text_color(inFront("main") ? C.g8 : BEHIND.text).child(right)),
          )
          .child(div().w(1).h_full().flex_none().bg(C.black))
          .child(
            handle(
              div()
                .id("grow")
                .relative()
                .flex_none()
                .w(GROW_BOX - 1)
                .h(GROW_BOX - 1)
                .overflow_hidden(),
              "grow",
            ).child(icon("grow", GROW_BOX, GROW_BOX).absolute().left(0).top(0)),
          ),
      );
    if (!inset) return strip.id("status").size_full();
    return div()
      .id("status")
      .flex()
      .size_full()
      .child(
        div()
          .w(1)
          .h_full()
          .flex_none()
          .bg(inFront("main") ? C.black : BEHIND.line),
      )
      .child(strip.flex_1().min_w(0).h_full());
  }
}
