// The Date & Time control panel: how the menu bar's clock writes the time, and the date it shows
// when it is clicked. It is not Mac OS 9's whole panel, only as much of it as there is something here
// to do with, laid out in its manner; clock.js says which of its settings those are.
//
// Mac OS 9's had the date and the time in fields to set them by, a button under each for a box of
// formats, and under those its time zone, its time server and the menu bar clock with a box of options
// (reference/date-time-2x.png, time-formats-2x.png, clock-options-2x.png, date-formats-front-2x.png).
// Here the clock cannot be set, so: under Current Date a pop-up menu that shows today's date as it is
// written and offers the other ways of writing it; under Current Time the time as the menu bar shows
// it, and the 12 or 24 hour clock from the Time Formats box; then the Menu Bar Display Format group of
// the Clock Options box, less what does nothing here (a colour, chimes, a font); and the menu bar
// clock on or off, as it stood at the panel's foot. A change is made at once, as a control panel's was.
//
// Measured, from those captures: the group boxes, the field, the checkboxes and radio buttons
// (controls.js); a group's line 11 px in from the window's inside and 16 px down it, the next group's
// line 15 px under the last one's; what is in a group 14 px under its line (checkboxes ten, 20 px from
// one to the next); "Menu Bar Clock" eight px under the last group, its radio buttons 19 px under its
// capitals and 37 px further in. Ours: which controls stand in which group, and so the window's height.

import { div } from "gpui-kit";
import { props, window as appWindow } from "herdr";
import { C, charcoal, framed, closeOverlay, shared, setShared } from "./kit.js";
import { checkbox, radio, groupBox, field, popupButton } from "./controls.js";
import { floatHandle, noteFloat } from "./drag.js";
import { clockPrefs, setClock, DATE_FORMATS, dateText, timeText } from "./clock.js";

const NAME = "date-time";
const key = (what) => `sosumi.${NAME}.${what}`;
const INSIDE = { w: 362, h: 312 }; // inside its one px of bevel
/** The whole window, with its column of shadow. */
export const DATE_TIME_WIDTH = INSIDE.w + 2 + 13;
const GROUP = { x: 11, w: 342 };
const POPUP_WIDTH = 250;

export default class DateTime {
  init(_p, cx) {
    this.id = props()?.overlay;
    // The time it shows goes on.
    cx?.timer.every(1000, (cx) => cx.notify());
  }

  render() {
    // Drawn in front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const p = clockPrefs();
    const now = new Date();
    const at = (x, y, el) => div().absolute().left(x).top(y).child(el);
    const behind = !active;
    const check = (id, label, what, y, disabled = false) =>
      at(21, y, checkbox(`dt-${id}`, label, { on: p[what] === true, disabled, behind, onClick: (_e, cx) => (setClock({ [what]: p[what] !== true }), cx.notify()) }));
    const pick = (id, label, on, change, x, y) => at(x, y, radio(`dt-${id}`, label, { on, behind, onClick: (_e, cx) => (setClock(change), cx.notify()) }));
    const formats = DATE_FORMATS.map((f) => ({ label: f.write(now), act: { run: [`sosumi.clock-date-${f.key}`] } }));
    const inside = div()
      .relative()
      .w(INSIDE.w)
      .h(INSIDE.h)
      .bg(C.g2)
      // Current Date: today, as it is written, and the other ways of writing it.
      .child(at(GROUP.x, 16, groupBox("Current Date", GROUP.w, 48)))
      .child(at(34, 30, popupButton("dt-date", { width: POPUP_WIDTH, items: formats, at: Math.max(0, DATE_FORMATS.findIndex((f) => f.key === p.date)), behind })))
      // Current Time: as the menu bar shows it, and the clock it is told by.
      .child(at(GROUP.x, 78, groupBox("Current Time", GROUP.w, 53)))
      .child(at(34, 92, field(106, timeText(now, p, { seconds: true, weekday: false }))))
      .child(pick("12", "12 hour", !p.hour24, { hour24: false }, 160, 98))
      .child(pick("24", "24 hour", p.hour24, { hour24: true }, 240, 98))
      // What the clock in the menu bar shows.
      .child(at(GROUP.x, 145, groupBox("Menu Bar Display Format", GROUP.w, 116)))
      .child(check("seconds", "Display the time with seconds", "seconds", 155))
      // AM and PM are a 12 hour clock's.
      .child(check("ampm", "Append AM/PM to the time", "ampm", 175, p.hour24))
      .child(check("weekday", "Show the day of the week", "weekday", 195))
      .child(check("flash", "Flash the time separators", "flash", 215))
      // The battery is in the Control Strip, as it was (strip.js): this puts it beside the clock as well.
      .child(check("battery", "Show the battery here too", "menuBattery", 235))
      .child(at(22, 265, charcoal(div()).whitespace_nowrap().text_color(behind ? C.g7 : C.black).child("Menu Bar Clock")))
      .child(pick("on", "On", p.on, { on: true }, 59, 287))
      .child(pick("off", "Off", !p.on, { on: false }, 108, 287));
    // The window's inside has a px of bevel round it: white over it and down its left, gray under it and down its right.
    const body = div().id("date-time").border_t(1).border_l(1).border_color(C.white).child(div().border_b(1).border_r(1).border_color("#aaaaaa").child(inside));
    const top = {
      id: "dt",
      title: "Date & Time",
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
        .w(DATE_TIME_WIDTH)
        .on_size_change((s) => noteFloat(NAME, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
