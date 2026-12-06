// Notifications: what Herdr, or any mod, posts with notify(). The layout
// names this mod as its "toast", so Herdr opens it, without a role, with
// props { title, body, level, icon, action: { name, args }, timeout,
// overlay }, in a strip of its own in a corner of the window. Mac OS 9 had no
// such strip. What it had is what is done here:
//
// - An agent that has finished, or needs you: nothing more is shown. The
//   application menu's diamond blinks for it, the palettes show it, and
//   Herdr plays its sound, as Mac OS flashed the application menu for a
//   program that wanted attention.
// - A machine that needs a login: an alert with the line to type and a button
//   that copies it (the same one its heading in the Spaces palette brings up).
// - Anything else (an error, a failure, news): an alert that says it, with
//   OK. One about something that failed wears the stop sign, a warning
//   the caution sign, anything else the note sign. If the notification goes somewhere when clicked, the alert has
//   Cancel, and its other button goes there.
//
// Herdr's strip is put away at once in every case.

import { div } from "gpui-kit";
import { props, closeOverlay } from "herdr";
import { alert } from "./kit.js";

// What the button that goes where the notification goes is called.
const GO = { "app.update": "Restart", "app.settings": "Settings", "app.whats_new": "Show", "app.check_updates": "Check" };
const LINES = 8; // the most lines of a notification's words an alert shows

/** Is this one of Herdr's notices that an agent finished or needs the person? */
function aboutAgent(p) {
  if (/ (has finished|needs you)$/.test(p.title ?? "")) return true;
  return /^(agent\.focus|pane\.focus|terminal\.show|terminal\.peek)$/.test(p.action?.name ?? "");
}

export default class Toast {
  init() {
    const p = props() ?? {};
    if (p.overlay) closeOverlay(p.overlay);
    if (aboutAgent(p)) return;
    const login = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run (hc machine login \1)$/.exec(p.body ?? "");
    if (login) return void alert({ message: `“${login[1]}” needs a login. Type this in a terminal on this computer:\n${login[2]}`, ok: "OK", cancel: false, copy: login[2] });
    const words = [p.title, p.body]
      .filter(Boolean)
      .join("\n")
      .split("\n")
      .filter((l) => l.trim());
    const message = (words.length > LINES ? [...words.slice(0, LINES - 1), "…"] : words).join("\n");
    if (!message) return;
    // Something that failed wears the stop sign, a warning the caution sign, and news the note sign.
    const sign = p.level === "error" ? "stop" : p.level === "warning" ? "caution" : "note";
    if (p.action?.name) alert({ message, sign, ok: GO[p.action.name] ?? "OK", run: [p.action.name, p.action.args ?? {}] });
    else alert({ message, sign, ok: "OK", cancel: false });
  }

  render() {
    return div();
  }
}
