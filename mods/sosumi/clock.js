// How the time and the date are written, and what the menu bar's clock shows: what the Date & Time
// control panel sets (datetime.js), and what the menu bar's clock, the Finder's lists and Note Info write
// by. Kept in one shared value ("sosumi.clock").
//
// Of Mac OS 9's Date & Time (reference/date-time-2x.png, time-formats-2x.png, clock-options-2x.png,
// date-formats-front-2x.png) this is what there is something here to do with: the menu bar clock on or
// off; a 12 or 24 hour clock; the time with seconds, with AM/PM, with the day of the week, with its
// separators flashing; the battery beside it; and how the date is written when the clock is clicked.
// The dates are Mac OS 9's own three ("Thursday, January 2, 1992", "Thu, Jan 2, 1992", "1/2/92"), the
// short one with the day first too, and one of ours: the year first, as files are named.

import { shared, setShared } from "herdr";

const KEY = "sosumi.clock";
const DEFAULTS = { on: true, hour24: false, seconds: false, ampm: true, weekday: false, flash: false, menuBattery: false, date: "abbrev" };

// As last set here: a shared value read back in a press can be an old one.
let set = null;

/** What is set now. Call from render (it reads the shared value, so what is drawn follows a change). */
export function clockPrefs() {
  const kept = shared(KEY);
  return { ...DEFAULTS, ...(kept && typeof kept === "object" ? kept : {}), ...(set ?? {}) };
}

/** Changes some of it. */
export function setClock(change) {
  const kept = shared(KEY);
  set = { ...DEFAULTS, ...(kept && typeof kept === "object" ? kept : {}), ...(set ?? {}), ...change };
  setShared(KEY, set);
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n) => String(n).padStart(2, "0");

/** The ways a date is written, in the order the control panel offers them. */
export const DATE_FORMATS = [
  { key: "long", write: (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` },
  { key: "abbrev", write: (d) => `${DAYS[d.getDay()].slice(0, 3)}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}` },
  { key: "mdy", write: (d) => `${d.getMonth() + 1}/${d.getDate()}/${two(d.getFullYear() % 100)}` },
  { key: "dmy", write: (d) => `${d.getDate()}/${d.getMonth() + 1}/${two(d.getFullYear() % 100)}` },
  { key: "ymd", write: (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` },
];

/** The date `d` as it is set to be written (or in the way `key`). */
export function dateText(d, p, key = p.date) {
  return (DATE_FORMATS.find((f) => f.key === key) ?? DATE_FORMATS[1]).write(d);
}

/**
 * The time `d` in pieces, as the menu bar writes it: [{ text, sep }], sep: one of the separators between
 * the hours, minutes and seconds (which flash). o: { seconds, weekday } to say otherwise than is set.
 */
export function timeParts(d, p, o = {}) {
  const seconds = o.seconds ?? p.seconds;
  const weekday = o.weekday ?? p.weekday;
  const h = d.getHours();
  const out = [];
  if (weekday) out.push({ text: `${DAYS[d.getDay()].slice(0, 3)} ` });
  out.push({ text: String(p.hour24 ? h : h % 12 || 12) }, { text: ":", sep: true }, { text: two(d.getMinutes()) });
  if (seconds) out.push({ text: ":", sep: true }, { text: two(d.getSeconds()) });
  if (!p.hour24 && p.ampm) out.push({ text: h < 12 ? " AM" : " PM" });
  return out;
}

/** The same as one string. */
export const timeText = (d, p, o) =>
  timeParts(d, p, o)
    .map((part) => part.text)
    .join("");
