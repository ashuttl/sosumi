// The battery, in the menu bar beside the clock: how full it is, and a bolt
// while the computer runs from its power adapter.
//
// Not measured, and not Mac OS 9's: there the battery was in the Control
// Strip (the Battery Monitor module), not the menu bar. It is in the strip
// here too now (strip.js), and this one shows only if asked for in Date &
// Time ("menuBattery": off until chosen). The drawing here is our own, in the kit's colours:
// the level is drawn as a progress bar is, in the Appearance variation.
//
// What is so comes from the system, asked now and then (macOS: `pmset -g
// batt`; Linux: /sys/class/power_supply); Herdr has no battery of its own to
// ask. A computer without a battery shows nothing.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { exec } from "herdr";
import { C, cell, clear, rowTall, shared, setShared } from "./kit.js";

/** The shared value: true while the percentage is written beside the battery. */
const WRITTEN = "sosumi.battery.written";
/** At or under this, away from the adapter, the level is drawn in red. */
const LOW = 10;

// 6 x 9, a row to a string.
const BOLT = ["....##", "...##.", "..##..", ".##...", "######", "...##.", "..##..", ".##...", "##...."];

/**
 * What `pmset -g batt` says, or null when there is no battery in it:
 *   Now drawing from 'AC Power'
 *    -InternalBattery-0 (id=1234567)	91%; charging; 0:42 remaining present: true
 * -> { percent, state, adapter, remaining }. state is macOS's own word
 * ("charging", "discharging", "charged", "finishing charge", "AC attached; not
 * charging"); remaining is "h:mm" (to empty, or to full while charging), or
 * null while macOS has no estimate.
 */
export function parseBattery(text) {
  const row = String(text ?? "").split("\n").find((l) => l.includes("InternalBattery"));
  const m = row?.match(/(\d+)%;\s*(.*?)\s*present:/);
  if (!m) return null;
  const parts = m[2].split(";").map((s) => s.trim()).filter(Boolean);
  const time = parts.length && /remaining|estimate/.test(parts[parts.length - 1]) ? parts.pop() : "";
  const remaining = time.match(/(\d+:\d+)\s+remaining/)?.[1] ?? null;
  return {
    percent: Math.max(0, Math.min(100, Number(m[1]))),
    state: parts.join("; "),
    adapter: /drawing from 'AC Power'/.test(text),
    // "0:00 remaining" is what macOS writes for a moment after the adapter goes in or out.
    remaining: remaining === "0:00" ? null : remaining,
  };
}

// The last reading, for the Control Strip's Battery Monitor (strip.js): kept here in the module, which every
// copy of the mod shares. The menu bar's copy asks (menubar.js).
let latest = null;
/** The battery as last read, or null: { percent, state, adapter, remaining, watts }. */
export const batteryNow = () => latest;
export function keepBattery(b) {
  latest = b;
}

// Linux keeps each power supply as a folder of small files (/sys/class/power_supply): this prints the
// uevent file of each, which has them all as NAME=value lines, one supply after another.
const SUPPLIES = 'for f in /sys/class/power_supply/*/uevent; do [ -r "$f" ] && { echo "== $f"; cat "$f"; }; done 2>/dev/null; exit 0';

const clock = (hours) => {
  if (!(hours > 0) || hours > 99) return null;
  const minutes = Math.round(hours * 60);
  return minutes > 0 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}` : null;
};

/**
 * What Linux says of its power supplies (SUPPLIES), as parseBattery gives it, with the watts: null when
 * there is no battery among them. The state is put in macOS's words, which the rest of the mod reads.
 * A mouse's or a headset's battery is a supply too ("Device" scope) and is passed over.
 *
 * The kernel tells the battery's charge either as charge (µAh, with the current in µA) or as energy (µWh,
 * with the power in µW), by the maker's choice: the time is the one over the other in both. The watts are
 * what goes out of the battery, so they are known only away from the adapter: while it is in, what the
 * battery is told is how fast it fills, not what the computer uses.
 */
export function parseSupplies(text) {
  const supplies = String(text ?? "")
    .split(/^== .*$/m)
    .map((part) => Object.fromEntries(part.split("\n").map((l) => l.match(/^POWER_SUPPLY_([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()])));
  const bat = supplies.find((s) => s.TYPE === "Battery" && s.SCOPE !== "Device" && s.PRESENT !== "0" && (s.CAPACITY !== undefined || s.CHARGE_NOW !== undefined || s.ENERGY_NOW !== undefined));
  if (!bat) return null;
  const n = (k) => (bat[k] !== undefined && bat[k] !== "" && Number.isFinite(Number(bat[k])) ? Number(bat[k]) : null);
  const now = n("CHARGE_NOW") ?? n("ENERGY_NOW");
  const full = n("CHARGE_FULL") ?? n("ENERGY_FULL");
  const rate = Math.abs((n("CHARGE_NOW") !== null ? n("CURRENT_NOW") : n("POWER_NOW")) ?? 0);
  const percent = n("CAPACITY") ?? (now !== null && full ? (now / full) * 100 : null);
  if (percent === null) return null;
  const status = (bat.STATUS ?? "").toLowerCase();
  const mains = supplies.filter((s) => s.TYPE === "Mains" || (s.TYPE ?? "").startsWith("USB"));
  const adapter = status === "discharging" ? false : mains.some((s) => s.ONLINE === "1") || status === "charging" || status === "full" || status === "not charging";
  const state = status === "charging" ? "charging" : status === "full" ? "charged" : status === "discharging" ? "discharging" : status === "not charging" ? "AC attached; not charging" : adapter ? "charged" : "discharging";
  let remaining = null;
  if (rate > 0 && now !== null) {
    if (state === "discharging") remaining = clock(now / rate);
    else if (state === "charging" && full !== null) remaining = clock((full - now) / rate);
  }
  let watts = null;
  if (state === "discharging") {
    const power = n("POWER_NOW") ?? (n("CURRENT_NOW") !== null && n("VOLTAGE_NOW") !== null ? (n("CURRENT_NOW") * n("VOLTAGE_NOW")) / 1e6 : null);
    if (power !== null && power > 0) watts = Math.round(Math.abs(power) / 1e5) / 10;
  }
  return { percent: Math.max(0, Math.min(100, Math.round(percent))), state, adapter, remaining, watts };
}

/**
 * Asks the system: macOS by `pmset`, Linux by its power supplies' files. Null where there is no battery, or
 * nothing to ask (Windows). watts: what the computer is using now: on a Mac from the battery's own
 * telemetry (`ioreg`: SystemLoad, in milliwatts); on Linux what is going out of the battery, so only away
 * from the adapter; null where that is not told.
 */
export async function readBattery(platform = "macos") {
  if (platform === "linux") {
    try {
      const r = await exec("sh", ["-c", SUPPLIES], { timeout: 5000 });
      return parseSupplies(r.stdout);
    } catch {
      return null;
    }
  }
  if (platform !== "macos") return null;
  try {
    const r = await exec("pmset", ["-g", "batt"], { timeout: 5000 });
    const b = r.code === 0 ? parseBattery(r.stdout) : null;
    if (!b) return null;
    b.watts = null;
    try {
      const io = await exec("ioreg", ["-rn", "AppleSmartBattery"], { timeout: 5000 });
      const load = io.code === 0 ? io.stdout.match(/"SystemLoad"=(\d+)/) : null;
      if (load) b.watts = Math.round(Number(load[1]) / 100) / 10;
    } catch {}
    return b;
  } catch {
    return null;
  }
}

/** Are two readings the same to look at? (So the bar is drawn again only when they are not.) */
export function sameBattery(a, b) {
  if (!a || !b) return a === b;
  // The watts are told to a tenth, and matter only as the gauge's seven places: so to the nearest two.
  const coarse = (w) => (w === null || w === undefined ? null : Math.round(w / 2));
  return a.percent === b.percent && a.state === b.state && a.adapter === b.adapter && a.remaining === b.remaining && coarse(a.watts) === coarse(b.watts);
}

/** In words, for the pointer resting on it: "91%, charging, 0:42 until full". */
function words(b) {
  const parts = [`${b.percent}%`];
  if (b.state) parts.push(b.state);
  if (b.remaining) parts.push(b.state === "charging" ? `${b.remaining} until full` : `${b.remaining} remaining`);
  return parts.join(", ");
}

// A drawing from rows of "#" and ".", each run of "#" a cell of `color`.
function pixels(rows, color) {
  return v_flex()
    .flex_none()
    .children(rows.map((row, i) => div().flex().h(rowTall(i)).flex_none().children((row.match(/#+|\.+/g) ?? []).map((run) => (run[0] === "#" ? cell(run.length, color) : clear(run.length))))));
}

// 18 x 9: a black outline around a white field, the level in it a px in from the outline, and the cap.
function cellArt(b) {
  const low = !b.adapter && b.percent <= LOW;
  const level = b.percent > 0 ? Math.max(1, Math.round((b.percent / 100) * 12)) : 0;
  return h_flex()
    .flex_none()
    .items_center()
    .child(
      div()
        .flex_none()
        .w(16)
        .h(9)
        .p(1)
        .bg(C.black)
        .child(div().size_full().p(1).bg(C.white).child(div().w(level).h(5).bg(low ? C.blocked : C.hiliteDark))),
    )
    .child(div().flex_none().w(2).h(5).bg(C.black));
}

/**
 * The battery for the menu bar: nothing for no reading. A press writes the
 * percentage beside it, or takes it away again.
 */
export function battery(b) {
  if (!b) return null;
  const written = shared(WRITTEN) === true;
  return h_flex()
    .id("mb-battery")
    .h_full()
    .flex_none()
    .items_center()
    .gap(3)
    .pl(8)
    .tooltip(words(b))
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click(() => setShared(WRITTEN, !written))
    .when(b.adapter, (el) => el.child(pixels(BOLT, C.black)))
    .child(cellArt(b))
    .when(written, (el) => el.child(div().pl(2).child(`${b.percent}%`)));
}
