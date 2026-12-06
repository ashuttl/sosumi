// About This Computer: a window in the same measured frame as the tab's
// window (kit.js), laid out as Mac OS 9's was
// (reference/about-this-computer-2x.png, kept with the fonts' sources): a
// white panel with what this is, four lines about it, and a list of what is
// running with a memory bar beside each (controls.js).
//
// What the list means here: a row is a space. Its bar is as long as the
// space's share of terminals (the space with the most has the longest, as
// the program with the most memory had), and the filled part is the
// terminals in it that are at work now: an agent that is working, or a
// program that is neither an agent nor a shell. A shell at its prompt and an
// agent waiting to be told something are the part not in use. The number
// beside the bar is what the bar's length stands for. Clicking a space's row
// shows that space.
//
// Measured, in px from the content's top left: the panel (a sunken white
// field 90 tall, 4 in from the sides and the top), the four lines (Geneva 10,
// the label bold, capitals' tops at 104 and every 16 after, 8 in), the list
// (a black line at 167, rows 18 tall with a white line between; the icon 16
// in and 1 down, the name 41 in, the number ending at 247, the bar at 257 and
// 2 down, the longest bar 185). NOT as it was: the window is as tall as its
// list and as wide as the list without the scroll bar, with no grow box and
// no zoom box, since nothing here is sized or scrolled; the panel's mark is
// Herdr's own icon and its name in the logo's lettering (Apple Garamond,
// baked as a picture: tools/wordmark.py), where the Mac OS 9 logo was.
//
// It is one of the window manager's windows, as the folder windows are
// (wm.js): in front of the others or behind them, and brought to the front
// by a press. It moves by its title bar (an outline follows, and the window
// goes there on release: drag.js), rolls up from its collapse box or a
// double-click on the bar, and closes from its close box. Its state is kept
// as a folder window's is: "sosumi.about.hidden" (false while it is
// open), ".collapsed", ".at".

import { div, image } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, spaces, panes, agents, updates, run, window as appWindow } from "herdr";
import { C, ASSETS, geneva, geneva10Width, icon, bevel, framed, closeOverlay, shared, setShared } from "./kit.js";
import { memoryBar } from "./controls.js";
import { floatHandle, noteFloat } from "./drag.js";

const NAME = "about";
/** What the window holds, without its frame: the list's width in the capture, less the scroll bar. */
const INSIDE = 451;
/** The whole window, with its column of shadow. */
export const ABOUT_WIDTH = INSIDE + 13;
/** The longest bar, between its outlines; and the shortest drawn (both measured). */
const LONGEST = 181;
const SHORTEST = 11;
const key = (what) => `sosumi.${NAME}.${what}`;

/**
 * Geneva 10, bold the way QuickDraw made it: every letter drawn twice, one px apart, and one px wider for
 * it (so a bold word is longer than the plain one by its number of letters, as measured).
 */
const bold = (text) =>
  div()
    .flex()
    .flex_none()
    .children(
      [...text].map((ch) =>
        geneva(div())
          .relative()
          .flex_none()
          .w(geneva10Width(ch) + 1)
          .child(ch)
          .child(div().absolute().top(0).left(1).child(ch)),
      ),
    );
const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

export default class About {
  init() {
    this.id = props()?.overlay;
  }

  line(label, value) {
    return div().flex().h(16).flex_none().gap(8).child(bold(label)).child(geneva(div()).child(value));
  }

  row(s, it, most, last) {
    const length = Math.max(SHORTEST, Math.round((LONGEST * it.all) / most));
    const filled = it.all ? Math.round(((length - 1) * it.busy) / it.all) : 0;
    return v_flex()
      .id(`about-${s.id}`)
      .flex_none()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(() => run("space.select", { id: s.id }))
      .child(
        div()
          .relative()
          .h(18)
          .flex_none()
          .bg(s.active ? C.hilite : "#eeeeee")
          .child(div().absolute().left(16).top(1).child(icon("folder-sm", 16)))
          .child(geneva(div()).absolute().left(41).top(3).w(128).truncate().child(s.name))
          .child(geneva(div()).absolute().left(169).top(3).w(78).flex().justify_end().whitespace_nowrap().child(some(it.all, "terminal")))
          .child(div().absolute().left(257).top(2).child(memoryBar(length, Math.max(filled, it.busy ? 3 : 0)))),
      )
      .when(!last, (el) => el.child(div().h(1).flex_none().bg(C.white)));
  }

  render() {
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const up = updates();
    const all = spaces();
    // A space's terminals, and those of them at work: a working agent, or a program that is neither agent nor shell.
    const atWork = (p) => (p.program?.agent || p.status ? p.status === "working" : !p.program?.shell);
    const ps = panes().filter((p) => p.terminal);
    const counts = all.map((s) => {
      const mine = ps.filter((p) => s.tabs.some((t) => t.id === p.tab));
      return { all: mine.length, busy: mine.filter(atWork).length };
    });
    const most = Math.max(1, ...counts.map((c) => c.all));
    const tabs = all.reduce((n, s) => n + s.tabs.length, 0);
    const terminals = counts.reduce((n, c) => n + c.all, 0);
    const busy = counts.reduce((n, c) => n + c.busy, 0);
    // The mark, placed as the Mac OS 9 logo was: a picture 76 px tall, 7 down; 14 px on, the name with its
    // capitals 57 px tall standing on a line 74 down; the two centred in the panel's 439 px. Both files have
    // 2 px clear all round (the icon is cut from the app's own; tools/wordmark.py bakes the name).
    const mark = div()
      .relative()
      .h(90)
      // The icon and the name as one picture on Mac OS 9's pixel grid, as its own logo was: smoothed, but
      // each px of it one px of the screen (tools/about_mark.py makes it from herdr-logo.png and herdr-wordmark.png).
      .child(image(`${ASSETS}/icons/herdr-mark.png`).absolute().left(93).top(5).w(254).h(80));
    const panel = bevel("#888888", C.white, div().border(1).border_color(C.black).bg(C.white).child(mark));
    const lines = v_flex()
      .h(68)
      .flex_none()
      .pt(4)
      .pl(3)
      .child(this.line("Version:", `Herdr ${up?.app?.version ?? "?"}, in Sosumi`))
      .child(this.line("Core:", `herdr-core ${up?.core?.version ?? "?"}`))
      .child(this.line("Spaces:", `${all.length}, with ${some(tabs, "tab")}`))
      .child(
        // The last line's right-hand end, where Mac OS 9 had "™ & © Apple Computer, Inc. 1983-1999": here it
        // says this is nobody's product, and a press on it opens the mod's Read Me (menubar.js: "read-me").
        div()
          .flex()
          .justify_between()
          .pr(5)
          .child(this.line("Terminals:", `${terminals}, ${busy} at work (${some(agents().length, "agent")})`))
          .child(
            geneva(div())
              .id("about-read-me")
              .h(16)
              .flex_none()
              .whitespace_nowrap()
              .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
              .on_click(() => run("sosumi.read-me"))
              .child("A fan’s tribute, not Apple’s: see Read Me"),
          ),
      );
    const about = bevel(C.white, "#aaaaaa", v_flex().bg("#dddddd").pt(3).px(3).child(panel).child(lines));
    const list = v_flex()
      .border_t(1)
      .border_color(C.black)
      .children(all.map((s, i) => this.row(s, counts[i], most, i === all.length - 1)));
    const body = v_flex().id("about").bg("#dddddd").text_color(C.black).child(about).child(list);
    const top = {
      id: "about",
      title: "About This Computer",
      active,
      shaded: collapsed,
      onClose: () => {
        setShared(key("hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (bar) => floatHandle(bar, NAME),
    };
    return (
      framed(top, body)
        .w(ABOUT_WIDTH)
        .on_size_change((s) => noteFloat(NAME, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
