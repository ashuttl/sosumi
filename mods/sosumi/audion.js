// Audion: Panic's MP3 player for Mac OS 8 and 9 (1999 to 2004), with the faces people made
// for it. A program of its own with one window, the control window, which is a face: a picture
// of any shape, with buttons, a display and two lines of text on it. While it is the front
// window the menu bar is Audion's and the application menu says Audion 3 (wm.js, menubar.js).
//
// A tribute, and not Panic's work: Audion is theirs, and each face is its maker's, who is named
// in the face's own words (Preferences shows them: audionprefs.js). Panic published every face in a form
// that can be read today, and that is what is drawn here (themes/sosumi/reference/audion has
// the format, the captures and where it all came from).
//
// What plays the music is cliamp, a player for the terminal that also runs with no screen of
// its own and takes commands (`cliamp --daemon`). Audion starts one if none is running, and
// stops the one it started when it quits. One that was already running is used as it is, and
// left running.
//
// Only what does something is live. A face has eleven buttons, and of them play (which is pause
// while it plays), stop, previous and next work, and close where a face has one. Preferences
// (audionprefs.js) chooses the face. The rest are
// drawn disabled, in the face's own picture of that, until what they bring up is built: the
// playlist, the Info window, the volume slider, the mode menu, and eject, which cliamp has no
// word for. A face with no picture of a button disabled shows it faint.
//
// Measured, from themes/sosumi/reference/audion/captures/playing-playlist-desktop-2x.png
// (Smoothface 2 playing): where a line of text stands in its rectangle (one px in from the
// left, its baseline ten px under the top, for Geneva 10), its colours, that the first line is
// the track's title, and that the second is NOT in the font the face names (Charcoal 10) but
// in a small monospaced one that Monaco 9 fits. The play button's place shows pause while
// playing. From tooltip-play-pause-2x.png: stopped, the digits are dark (the face's own
// picture of them shows) and previous, stop and next are disabled.
//
// From memory, not measured: what "All Info" in the second line says (the artist and the
// album here; the capture shows only its tail, "kbps"), how fast it scrolls, and that it
// leaves at the left before it comes in again at the right (the capture has it part way off
// the left with nothing following). Not built: the yellow tooltips, the face's hue
// adjustment, and clicking the time for a position slider.
//
// Dragged, the face itself follows the pointer, with no outline, as Andrew remembers Audion's doing
// (24 Nov; Audion's Preferences had "Live control window dragging" for it).
//
// Shared values:
//   sosumi.audion.hidden   false while Audion runs (as every window: wm.js)
//   sosumi.audion.at       where the control window is
//   sosumi.audion.face     the face, by its folder's name ("smoothface-2" until one is chosen)
//   sosumi.audion.now      what is playing, as last heard, less the time: for the menus
//   sosumi.audion.ours     true while the cliamp that runs is one Audion started
//   sosumi.audion.loud     the volume to go back to, while muted
// Commands ("sosumi.audion-<what>", heard by the menu bar's copy: audionCommand): start, play, stop,
// next, prev, mute, shuffle, repeat-all, repeat-one, open, quit, face-<a face's folder>, and
// open-<hex of a path>, a file or a folder to play (the mod's bin/audion sends it).

import { div, image } from "gpui-kit";
import { props, exec, pickFiles, appHome, readTextFile, shared, setShared, checking, run, window as appWindow } from "herdr";
import { alert, platform, geneva10Width, textWidth, keyOf } from "./kit.js";
import { floatHandle, noteFloat, liveDrags } from "./drag.js";

const NAME = "audion";
const K = "sosumi.audion";
export const DEFAULT_FACE = "smoothface-2";
// Where faces are, under Herdr's own folder (it draws only pictures from there): those that go with
// the mod, as Smoothface 2 and AudionEgg went with Audion 3, and any others, outside the mod.
export const FACE_FOLDERS = ["mods/sosumi/audion/faces", "audion-faces"];
const SOUNDS = ["mp3", "m4a", "aac", "flac", "wav", "aif", "aiff", "ogg", "opus"];
const QUIET = -50; // dB: cliamp's least
const SCROLL = 30; // px a second (from memory)
const POLL = 1000; // ms between asking cliamp what it is doing

// ---- the player. Kept by the module, which every copy of the mod shares.

const now = { ok: false, state: "stopped", title: "", artist: "", album: "", stream: false, index: -1, total: 0, position: 0, duration: 0, volume: 0, shuffle: false, repeat: "Off", at: 0 };
let asked = 0; // when cliamp was last asked
let asking = false;
let starting = null;
let started = 0; // when starting began
// Everything that asks cliamp anything runs in the menu bar's copy of the mod, which is always there: the
// face's copies come and go as windows move (wm.js), and Herdr drops what a copy was waiting for when it
// closes, which would leave a question for ever unanswered. So the face sends commands
// ("sosumi.audion-<what>") and the bar's timer listens. Should one be dropped all the same, it is given up
// after a while (STALE).
const STALE = 8000;

/** What is playing, as last heard. `position` was so at `at` (ms). */
export const playing = () => now;
/** Is Audion running? Call from render. */
export const audionRuns = () => shared(`${K}.hidden`) === false;

const cliamp = (args, timeout = 5000) => exec("cliamp", args, { timeout }).catch((e) => ({ code: -1, stdout: "", stderr: String(e) }));

// A pause, in seconds. (A mod has no timer outside a view's own, so `sleep` is run.)
const wait = (s) => exec("sleep", [String(s)], { timeout: 5000 }).catch(() => null);

// Asks cliamp what it is doing. What the menus and the face's buttons go by is said in a shared value
// when it changes, so that every copy draws again; the time alone does not say it.
async function hear() {
  if (asking && Date.now() - asked < STALE) return;
  asking = true;
  asked = Date.now();
  try {
    const r = await cliamp(["status", "--json"], 4000);
    let s = null;
    if (r.code === 0) {
      try {
        s = JSON.parse(r.stdout);
      } catch {
        s = null;
      }
    }
    const t = s?.track ?? {};
    Object.assign(now, {
      ok: Boolean(s?.ok),
      state: s?.state ?? "stopped",
      title: t.title ?? "",
      artist: t.artist ?? "",
      album: t.album ?? "",
      stream: Boolean(t.stream),
      path: t.path ?? "",
      index: typeof s?.index === "number" ? s.index : -1,
      total: s?.total ?? 0,
      position: s?.position ?? 0,
      duration: s?.duration ?? 0,
      volume: typeof s?.volume === "number" ? s.volume : 0,
      shuffle: Boolean(s?.shuffle),
      repeat: s?.repeat ?? "Off",
      at: Date.now(),
    });
    const said = JSON.stringify([now.ok, now.state, now.title, now.artist, now.album, now.stream, now.index, now.total, now.volume, now.shuffle, now.repeat, now.path]);
    if (said !== hear.said) {
      hear.said = said;
      setShared(`${K}.now`, said);
    }
    // Its list, for the Control Strip's CD module: read again when the item playing or the list's length is another.
    const listed = JSON.stringify([now.ok, now.index, now.total, now.path]);
    if (listed !== hear.listed) {
      hear.listed = listed;
      void readQueue();
    }
  } finally {
    asking = false;
  }
}

// cliamp's list as last read: each item's name, the first QUEUE_MOST of them. The strip's menu shows it (strip.js).
const QUEUE_MOST = 30;
let queue = [];
/** The names of the items in cliamp's list, as last read, in order (no more than thirty). */
export const queueNow = () => queue;
async function readQueue() {
  const r = now.ok ? await cliamp(["remote", "call", "queue.list", "--params", JSON.stringify({ limit: QUEUE_MOST }), "--wait"], 8000) : null;
  let tracks = [];
  try {
    tracks = JSON.parse(r?.stdout ?? "null")?.job?.result?.tracks ?? [];
  } catch {}
  queue = tracks.map((t) => t.title || (t.path ?? "").split("/").pop() || "Untitled");
  setShared(`${K}.queue`, Date.now()); // drawn again
}

/** Asks again if it is time to, while Audion runs. The menu bar's copy calls this as it ticks. */
export function listen() {
  if (shared(`${K}.hidden`) === false && Date.now() - asked >= POLL) void hear();
}

// Starts a cliamp with no screen if none answers, and waits for it. One started here starts empty, as
// Audion did (cliamp alone starts with its list of radio stations).
function start() {
  if (starting && Date.now() - started > 4 * STALE) starting = null;
  started = starting ? started : Date.now();
  starting ??= (async () => {
    try {
      await hear();
      if (now.ok) return true;
      const has = await exec("sh", ["-c", "command -v cliamp"], { timeout: 5000 }).catch(() => ({ code: 1 }));
      if (has.code !== 0) {
        alert({ message: `Audion cannot play anything: it plays through cliamp, which is not installed.\nInstall it (${platform() === "macos" ? "brew install cliamp" : "from your package manager, or github.com/bjarneo/cliamp"}), then open Audion again.`, ok: "OK", cancel: false, sign: "stop" });
        return false;
      }
      await exec("sh", ["-c", "nohup cliamp --daemon >/dev/null 2>&1 &"], { timeout: 5000 }).catch(() => null);
      for (let i = 0; i < 20 && !now.ok; i++) {
        await wait(0.2);
        await hear();
      }
      if (!now.ok) return false;
      setShared(`${K}.ours`, true);
      // Its radio stations arrive a moment after it answers: they are waited for, a second or two, and cleared.
      for (let i = 0; i < 8 && now.total === 0; i++) {
        await wait(0.25);
        await hear();
      }
      await cliamp(["remote", "call", "queue.clear", "--wait"]);
      await hear();
      return true;
    } finally {
      starting = null;
    }
  })();
  return starting;
}

// A command to cliamp, and then what it is doing now.
async function tell(...args) {
  if (!(await start())) return;
  await cliamp(args);
  await hear();
}

// The sound files to play for `path`: itself, or for a folder those in it, by name.
async function soundsAt(path) {
  const find = `if [ -d "$1" ]; then find "$1" -type f \\( ${SOUNDS.map((x) => `-iname '*.${x}'`).join(" -o ")} \\) | sort | head -500; else printf '%s\\n' "$1"; fi`;
  const r = await exec("sh", ["-c", find, "sh", path], { timeout: 20000 }).catch(() => ({ code: 1, stdout: "" }));
  return r.stdout.split("\n").filter(Boolean);
}

/** Is a file of this name one Audion plays? */
export const playsIn = (name) => SOUNDS.includes(String(name).split(".").pop().toLowerCase());

/** Plays these files or folders, in place of what was there: Audion's Open. */
export async function openSounds(paths) {
  const files = (await Promise.all(paths.map(soundsAt))).flat();
  if (!files.length || !(await start())) return;
  await cliamp(["stop"]);
  await cliamp(["remote", "call", "queue.clear", "--wait"]);
  for (const f of files) await cliamp(["queue", f]);
  await cliamp(["play"]);
  await hear();
}

// Open…: the Mac's own box, for sound files (as Place Picture asks for a picture: appearance.js).
async function askOpen() {
  // Off the Mac, the system's own file box as Herdr brings it up, which takes any file: what is not music
  // is passed over (soundsAt).
  if (platform() !== "macos") {
    const picked = await pickFiles({ prompt: "Play", multiple: true }).catch(() => null);
    if (picked?.length) await openSounds(picked);
    return;
  }
  const kinds = '{"public.audio"}';
  const script = `set out to ""\nrepeat with f in (choose file with prompt "Choose music to play:" of type ${kinds} with multiple selections allowed)\nset out to out & POSIX path of f & linefeed\nend repeat\nout`;
  const r = await exec("osascript", ["-e", "tell me to activate", "-e", script], { timeout: 600000 }).catch(() => ({ code: 1, stdout: "" }));
  const paths = r.code === 0 ? r.stdout.split("\n").filter(Boolean) : [];
  if (paths.length) await openSounds(paths);
}

/**
 * One of cliamp's remote operations (`cliamp remote call`), and what it answers: for the Stream Guide
 * (audionguide.js). Throws if cliamp does not answer or says no.
 */
export async function cliampCall(op, params = {}) {
  const r = await cliamp(["remote", "call", op, "--params", JSON.stringify(params), "--wait"], 30000);
  let said = null;
  try {
    said = JSON.parse(r.stdout);
  } catch {}
  const result = said?.job?.result;
  if (!said?.ok || said.job?.state !== "succeeded" || result?.ok === false) throw new Error(`${op}: ${said?.error?.message ?? said?.job?.error ?? r.stderr ?? "no answer"}`);
  hear().catch(() => null); // what plays may have changed
  return result;
}
/** The track cliamp has now, as cliamp gives it (title, path and the rest), or null. */
export async function cliampTrack() {
  const r = await cliamp(["status", "--json"], 4000);
  try {
    const t = JSON.parse(r.stdout)?.track;
    return t?.path ? t : null;
  } catch {
    return null;
  }
}

// Quit: the music stops, the cliamp Audion started goes, and the window closes.
async function quit() {
  setShared(`${K}.hidden`, true);
  setShared(`${K}-prefs.hidden`, true); // its Preferences go with it
  setShared(`${K}-guide.hidden`, true); // and its Stream Guide
  if (!now.ok) return;
  await cliamp(["stop"]);
  if (shared(`${K}.ours`) === true) {
    setShared(`${K}.ours`, false);
    await exec("sh", ["-c", 'kill -INT "$(cat "$HOME/.config/cliamp/cliamp.sock.pid")"'], { timeout: 5000 }).catch(() => null);
  }
  await hear();
}

/** Does what a menu, a key or a button of the face asks ("play", "stop", "next", ...). Not from render. */
export function audionCommand(c) {
  const fail = (e) => console.log(`sosumi audion: ${c} failed: ${e}`);
  // The face has opened: a cliamp is found or started. (Not while the mod is only being checked.)
  if (c === "start") return void (checking() ? null : start().catch(fail));
  if (c === "play") return void tell(now.state === "stopped" ? "play" : "toggle").catch(fail);
  if (c === "stop") return void tell("stop").catch(fail);
  if (c === "next") return void tell("next").catch(fail);
  if (c === "prev") return void tell("prev").catch(fail);
  if (c === "shuffle") return void tell("shuffle", now.shuffle ? "off" : "on").catch(fail);
  // Repeat Playlist and Repeat Item: each is on or off, and cliamp repeats all, one or nothing.
  if (c === "repeat-all") return void tell("repeat", now.repeat === "All" ? "off" : "all").catch(fail);
  if (c === "repeat-one") return void tell("repeat", now.repeat === "One" ? "off" : "one").catch(fail);
  // Mute: cliamp has none, so the volume goes to its least and back to where it was.
  if (c === "mute") {
    const loud = shared(`${K}.loud`);
    if (typeof loud === "number") {
      setShared(`${K}.loud`, null);
      return void tell("volume", String(loud)).catch(fail);
    }
    setShared(`${K}.loud`, now.volume);
    return void tell("volume", String(QUIET)).catch(fail);
  }
  // An item of the list, by its place in it, from the strip's menu.
  if (/^track-\d+$/.test(c)) return void cliampCall("queue.play", { index: Number(c.slice(6)) }).catch(fail);
  if (c === "open") return void askOpen().catch(fail);
  if (c === "quit" || c === "close") return void quit().catch(fail);
  // A face chosen, by its folder's name.
  if (c.startsWith("face-")) return void setShared(`${K}.face`, c.slice(5));
  if (c.startsWith("open-")) {
    const path = decodeURIComponent(c.slice(5).replace(/../g, "%$&"));
    setShared(`${K}.hidden`, false);
    return void openSounds([path]).catch(fail);
  }
}

// The keys Audion's menus name beside their items: every one of them does its item, in whichever of
// Audion's windows has the keys (the face, the Stream Guide, Preferences). A key shown in a menu and
// not here would be a hint of nothing (Andrew, 25 Nov: Command-G was shown and did nothing).
const KEYS = {
  "cmd-`": "audion-play",
  "cmd-t": "audion-stop",
  "cmd-]": "audion-next",
  "cmd-[": "audion-prev",
  "cmd--": "audion-mute",
  "cmd-o": "audion-open",
  "cmd-r": "audion-repeat-one",
  "alt-cmd-r": "audion-repeat-all",
  "cmd-;": "open-audion-prefs", // Preferences…
  "cmd-g": "audion-guide", // Window > Stream Guide Window
  "cmd-shift-g": "audion-guide-refresh", // Playlist > Refresh
  "shift-cmd-g": "audion-guide-refresh",
};
/** Does what the key of `e` is for in Audion's menus, and says whether it was one of them. (Command-W is each window's own.) */
export function audionKey(e) {
  const c = KEYS[keyOf(e)];
  if (c) run(`sosumi.${c}`);
  return Boolean(c);
}

/** Is the sound muted (Control > Mute)? Call from render. */
export const muted = () => typeof shared(`${K}.loud`) === "number";

// ---- faces

const faces = {}; // each face read so far, by its folder's name: face.json and { dir }; null for one not found
const reading = {};

/** The face to show, by its folder's name. Call from render. */
export const faceId = () => String(shared(`${K}.face`) ?? DEFAULT_FACE);

// Reads a face, from the mod's own or the others'.
function readFace(id, cx) {
  if (id in faces || reading[id]) return;
  reading[id] = true;
  cx.spawn(async (cx) => {
    let face = null;
    for (const folder of FACE_FOLDERS) {
      const text = await readTextFile(`${appHome()}/${folder}/${id}/face.json`).catch(() => null);
      if (!text) continue;
      try {
        face = { ...JSON.parse(text), dir: `${folder}/${id}` };
        break;
      } catch (e) {
        console.log(`sosumi audion: cannot read the face ${id}: ${e}`);
      }
    }
    faces[id] = face;
    delete reading[id];
    // Every copy draws again: the window manager's too, which cuts the windows behind by the face's shape.
    setShared(`${K}.read`, Date.now());
    cx.notify();
  });
}

/** What the face that is showing covers, as rectangles in px from its top left, or nothing yet (wm.js). */
export function faceShape() {
  return (faces[faceId()] ?? faces[DEFAULT_FACE])?.shape ?? null;
}

// The font a line is set in, of those the mod has: [family, size, line height, how far under the line's
// top its capitals stand, how wide a string is]. Geneva, Monaco and Charcoal are the mod's pixel fonts;
// Chicago is drawn in Charcoal, its successor; any other in Geneva. Charcoal 10 is drawn in Monaco 9, as
// Audion 3 drew Smoothface 2's second line (measured; why is not known).
const mono = (advance) => (s) => String(s).length * advance;
function fontFor(t) {
  const name = String(t.font).toLowerCase();
  const size = Number(t.size) || 10;
  if (name === "monaco" || (name === "charcoal" && size < 12)) return size >= 12 ? ["Monaco Pixel 12", 12, 16, 12, mono(7)] : size >= 10 && name === "monaco" ? ["Monaco Pixel 10", 10, 13, 10, mono(6)] : ["Monaco Pixel 9", 9, 12, 8, mono(6)];
  if (name === "charcoal" || name === "chicago") return ["Charcoal Pixel 12", 12, 16, 12, textWidth];
  if (size >= 12) return ["Geneva Pixel 12", 12, 16, 12, (s) => geneva10Width(s) * 1.2];
  if (size <= 9) return ["Geneva Pixel 9", 9, 10, 8, (s) => geneva10Width(s) * 0.9];
  return ["Geneva Pixel 10", 10, 13, 9, geneva10Width];
}

// The second the digits should show now.
const secondNow = () => Math.floor(Math.max(0, now.state === "playing" ? Math.min(now.position + (Date.now() - now.at) / 1000, now.duration || Infinity) : now.position));

// The scrolling line's crossing: what it says, when it set out from the right, and how long it takes.
// Kept by the module, so that a copy of the window opened part way through (wm.js) takes it up where it is.
const marquee = { key: "", began: 0, ms: 0 };

export default class Audion {
  init(_p, cx) {
    const p = props() ?? {};
    this.front = p.wm?.top === true;
    this.lit = null; // the button drawn as pressed
    this.over = null; // the button the pointer is on
    this.held = 0;
    this.handle = cx.focus_handle();
    if (this.front) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    if (!checking()) run("sosumi.audion-start");
    // Its pictures may not have been shown before: draw again once they are loaded.
    for (const ms of [150, 500, 1500, 4000]) cx.timer.after(ms, (cx) => cx.notify());
    // Where the window was when this copy of it opened: after a drag, a copy still at the old place stays
    // clear until the window manager has put one at the new (render).
    this.at0 = JSON.stringify(shared(`${K}.at`) ?? null);
    this.sec = -1; // the second the digits show
    this.cycle = 0; // the crossing of the scrolling line this copy is showing (marquee.began)
    this.go = false; // has it been sent on its way?
    this.n = 0;
    // What moves is drawn again only when it has something new to show: the digits when the second
    // changes, a stream's animation at its own pace, a pressed button. The scrolling line is moved by
    // Herdr itself (render), and wants this only to be sent off and to begin again. (It used to be
    // drawn again ten times a second, three px a time, which jerked: 24 Nov.)
    cx.timer.every(50, (cx) => {
      // A button let go somewhere else is not heard: it does not stay pressed.
      if (this.lit && Date.now() - this.held > 5000) {
        this.lit = null;
        return cx.notify();
      }
      const going = now.ok && now.state !== "stopped";
      // The scrolling line is sent on its way before anything else here can end the tick. This used to
      // come after the stream's line below, which ends every tick while a stream plays: the line was
      // then never sent, and was instead put where it should be twenty times a second, each time with
      // the whole of the time left to get there. It lagged far behind and gathered speed as that time
      // ran out: 5 px a second at the start of a crossing, over 100 at its end (measured, 6 Dec 2026).
      if (going && this.cycle && !this.go) {
        this.go = true;
        return cx.notify();
      }
      if (going && secondNow() !== this.sec) return cx.notify();
      if (going && now.stream) return cx.notify();
      if (going && marquee.key && Date.now() - marquee.began >= marquee.ms) return cx.notify();
      const let_go = shared(`${K}.dragging`);
      if (typeof let_go === "number" && Date.now() - let_go < 1200) cx.notify();
    });
  }

  render(cx) {
    const id = faceId();
    readFace(id, cx);
    if (faces[id] === null) readFace(DEFAULT_FACE, cx);
    const face = faces[id] ?? faces[DEFAULT_FACE];
    if (!face) return div().w(8).h(8);
    // While it is dragged, the face that follows the pointer is another copy (drag.js: liveDrags), and
    // this one is clear. Let go, a copy that opened where the window was stays clear, for the moment
    // until the window manager has opened one where it is now.
    const dragging = shared(`${K}.dragging`);
    if (!this.dragged && (dragging === true || (typeof dragging === "number" && Date.now() - dragging < 1000 && JSON.stringify(shared(`${K}.at`) ?? null) !== this.at0)))
      return div().w(face.w).h(face.h).on_size_change((size) => noteFloat(NAME, size));
    shared(`${K}.now`); // drawn again when what is playing changes
    const front = this.front && appWindow()?.active !== false;
    // A picture of the face's, in its place. Its file has a margin all round that repeats its edge, and it
    // is shown through a window of its own size: Herdr darkens the outer px of a picture it scales.
    const m = face.margin ?? 0;
    const pic = (file, at) =>
      div()
        .absolute()
        .left(at.x)
        .top(at.y)
        .w(at.w)
        .h(at.h)
        .overflow_hidden()
        .child(
          image(`${face.dir}/${file}`)
            .absolute()
            .left(-m)
            .top(-m)
            .w(at.w + 2 * m)
            .h(at.h + 2 * m),
        );
    const all = { x: 0, y: 0, w: face.w, h: face.h };
    const s = now;
    const going = s.ok && s.state !== "stopped";

    let el = div()
      .id(NAME)
      .relative()
      .w(face.w)
      .h(face.h)
      .track_focus(this.handle)
      .child(pic(!front && face.inactive ? "inactive.png" : "base.png", all));

    // The indicators: what kind of sound it is, and whether it plays.
    const lights = { mp3: going && !s.stream, net: going && s.stream, cd: false, cddb: false, "play-indicator": s.ok && s.state === "playing", "pause-indicator": s.ok && s.state === "paused" };
    for (const [name, at] of Object.entries(face.indicators)) el = el.child(pic(lights[name] ? `${name}-on.png` : `${name}.png`, at));

    // The digits, while something plays: the time as mm:ss, and the track's place in what is playing.
    // Stopped, the face's own picture of them shows.
    if (going) {
      const sec = secondNow();
      this.sec = sec;
      const min = Math.floor(sec / 60) % 100;
      const time = [Math.floor(min / 10), min % 10, Math.floor((sec % 60) / 10), sec % 10];
      time.forEach((d, i) => {
        const at = face.digits[`t${i + 1}`];
        if (at) el = el.child(pic(`t${i + 1}-${d}.png`, at));
      });
      const n = (s.index + 1) % 100;
      [Math.floor(n / 10), n % 10].forEach((d, i) => {
        const at = face.digits[`k${i + 1}`];
        if (at && s.index >= 0) el = el.child(pic(`k${i + 1}-${d}.png`, at));
      });
    }

    // A stream playing: the face's animation for it, a frame every so many sixtieths of a second.
    const anim = going && s.stream ? face.anims.streaming : null;
    if (anim) el = el.child(pic(`streaming-${Math.floor(Date.now() / (1000 / 60) / anim.delay) % anim.frames}.png`, anim));

    // The two lines: the track's title, and under it the rest, which scrolls. A face with one line has the title.
    if (going) {
      const rest = [s.artist, s.album].filter(Boolean).join(" - ");
      const lines = face.text.artist ? [[face.text.artist, s.title, false], ...(face.text.album ? [[face.text.album, rest, true]] : [])] : face.text.album ? [[face.text.album, s.title, false]] : [];
      for (const [t, words, scrolls] of lines) {
        if (!words) continue;
        const [family, size, line, drop, width] = fontFor(t);
        // The foot of its capitals is ten px under the rectangle's top, for a font of ten points or less
        // (measured, for Geneva 10 and for the Monaco 9 line); taken to be its size under it for a larger one.
        const foot = size <= 10 ? 10 : size;
        // A scrolling line comes in at the right, crosses, and leaves at the left before it comes in again.
        // Herdr moves it (a transition, which runs without this being drawn again): the line is put where
        // it has got to, and at the timer's next tick is sent to the far end, to arrive when it is due.
        const wide = width(words);
        let x = 0;
        let ms = 0;
        if (scrolls) {
          const key = `${id}|${words}`;
          const whole = ((t.w + wide) / SCROLL) * 1000;
          if (marquee.key !== key || Date.now() - marquee.began >= whole) Object.assign(marquee, { key, began: Date.now(), ms: whole });
          const gone = Date.now() - marquee.began;
          if (this.cycle !== marquee.began) {
            this.cycle = marquee.began;
            this.go = false;
            this.n += 1;
          }
          x = this.go ? -wide : t.w - (gone / 1000) * SCROLL;
          // How long the rest of the crossing takes is worked out once, as the line is sent off, and given
          // unchanged each time this is drawn again while it crosses.
          if (!this.go) this.ms = 0;
          else if (!this.ms) this.ms = Math.max(100, whole - gone);
          ms = this.ms || Math.max(100, whole - gone);
        }
        // A face of our own may ask for a line in the middle of its rectangle (Brushed Metal's title).
        else if (t.center && wide < t.w) x = (t.w - wide) / 2;
        el = el.child(
          div()
            .absolute()
            .left(t.x)
            .top(t.y)
            .w(t.w)
            .h(t.h)
            .overflow_hidden()
            .child(
              div()
                .id(scrolls ? `audion-line-${this.n}` : "audion-title")
                .absolute()
                .left(Math.round(x))
                .when(scrolls, (d) => d.transition("left", { duration: ms, easing: "linear" }))
                .top(foot - drop)
                .font_family(family)
                .text_size(size)
                .line_height(`${line}px`)
                .whitespace_nowrap()
                .text_color(t.color)
                .child(words),
            ),
        );
      }
    }

    // A face of our own may have a knob that crosses a rectangle as the track plays (Brushed Metal's
    // bar: the format has no word for one). A stream has no length, and no knob.
    if (going && face.progress && s.duration > 0) {
      const g = face.progress;
      const [kw, kh] = g.knob;
      const far = Math.min(1, secondNow() / s.duration);
      el = el.child(pic("progress-knob.png", { x: g.x + Math.round(far * (g.w - kw)), y: g.y + Math.round((g.h - kh) / 2), w: kw, h: kh }));
    }

    // A press on the face that no button takes moves the window (an outline follows: drag.js).
    // The face itself follows the pointer, as Audion's did, with no outline (drag.js: liveDrags).
    if (!this.dragged) el = el.child(floatHandle(div().id("audion-drag").absolute().left(0).top(0).w(face.w).h(face.h), NAME, 0, 0));

    // The buttons. Which work now, and what each does; the rest are drawn disabled.
    const does = {
      play: s.ok && s.total > 0 && "play",
      pause: "play",
      stop: going && "stop",
      rw: going && s.total > 1 && "prev",
      ff: going && s.total > 1 && "next",
      close: "quit",
      menu: "guide", // the playlist button: the Stream Guide, which is laid out as the playlist window was (audionguide.js)
    };
    for (const [name, at] of Object.entries(face.buttons)) {
      // Play and pause share a place: pause is there while it plays.
      if (name === (s.ok && s.state === "playing" ? "play" : "pause")) continue;
      const act = does[name] || null;
      const state = !act ? "disabled" : this.lit === name ? "active" : this.over === name ? "hover" : "";
      const has = !state || at.states.includes(state);
      let b = pic(has && state ? `${name}-${state}.png` : `${name}.png`, at);
      if (!act && !has) b = b.opacity(0.5);
      el = el.child(b);
      if (!act) continue;
      el = el.child(
        div()
          .id(`audion-${name}`)
          .absolute()
          .left(at.x)
          .top(at.y)
          .w(at.w)
          .h(at.h)
          .on_hover((over, cx) => {
            if (over) this.over = name;
            else if (this.over === name) this.over = null;
            if (!over && this.lit === name) this.lit = null; // dragged off it: let go, and nothing done
            cx.notify();
          })
          // A press shows at once and is remembered until the release; let go on the button, it does its work.
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            this.lit = name;
            this.held = Date.now();
            this.handle.focus();
            cx.notify();
          })
          .on_mouse_up("left", (_e, cx) => {
            cx.stop_propagation();
            const pressed = this.lit === name;
            this.lit = null;
            if (pressed) run(`sosumi.audion-${act}`);
            cx.notify();
          }),
      );
    }

    return el
      .on_size_change((size) => noteFloat(NAME, size))
      .on_mouse_up("left", (_e, cx) => {
        this.lit = null;
        cx.notify();
      })
      .on_key_down((e, cx) => {
        // The keys Audion's menus name, and Space for Play / Pause, as its Interface preferences had it.
        if (keyOf(e) === "space") run("sosumi.audion-play");
        else if (keyOf(e) === "cmd-w") run("sosumi.audion-close"); // the face closed, Audion quits
        else if (!audionKey(e)) return;
        cx.stop_propagation();
        cx.notify();
      });
  }
}

// The face that follows the pointer while the window is dragged: a copy of the window, drawn as the front one.
liveDrags[NAME] = (cx) => {
  const face = new Audion();
  face.dragged = true;
  face.init(null, cx);
  face.front = true;
  return face;
};
