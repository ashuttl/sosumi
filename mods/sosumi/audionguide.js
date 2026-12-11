// Audion's Stream Guide: a window in the manner of Audion's playlist window, for finding something to
// play among what cliamp can reach, and for keeping one's own stations.
//
// Audion 3 had a Stream Guide Window (Window menu, Command-G: reference/audion/captures/menu-window-2x.png).
// What was in it is NOT captured. This one is laid out after the playlist window, which is
// (reference/audion/captures/playing-playlist-desktop-2x.png): a strip under the title bar with the count
// in its middle and a white search field at its right, the column heads with # first on a gray ground,
// rows ruled apart, a small picture before each title. A playlist of Audion's could hold folders
// (Playlist > New Folder): here every source is a folder, opened by its triangle.
//
//   Now Playing      what cliamp has in its list now; a double-click plays that one
//   My Stations      one's own: kept by cliamp as its saved playlist "Stations", so cliamp itself has
//                    them too. Playlist > Add Currently Playing Item puts what is playing there; a
//                    right-click on any row adds it, or takes it away again.
//   Search Results   what the field found, in the source of the chosen row (Radio if that cannot be
//                    searched): type, and Return
//   and cliamp's own sources (cliamp radio, Radio, Local, Podcasts and whatever services are set up),
//   each with its playlists as folders in it.
//
// A double-click on a track in a source's playlist loads that playlist into cliamp and plays from there;
// on a station or a search result, it is played by itself. Folders are read when first opened.
//
// Ours, not measured: the columns after Title, the folders' and tracks' small pictures (the Finder's), and
// every word. The six picture buttons of the playlist's strip are left out.
//
// What the window shows is kept here in the module, not in the window: the window manager opens a window
// again whenever it moves or another comes in front of it (wm.js).

import { div } from "gpui-kit";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { props, checking, nextCommand, window as appWindow } from "herdr";
import { C, zoom, geneva, icon, framedGrow, growCorner, bevelButton, closeOverlay, shared, setShared, popMenu, keyOf } from "./kit.js";
import { ScrollBar, SCROLL_BAR, followBars } from "./controls.js";
import { floatHandle, floatGrowHandle, noteFloat } from "./drag.js";
import { cliampCall, cliampTrack, audionKey } from "./audion.js";

const NAME = "audion-guide";
const TICK = "sosumi.audion-guide.tick";
const key = (what) => `sosumi.${NAME}.${what}`;
const STATIONS = { provider: "local", playlist: "Stations" };

const COLUMNS = [
  { key: "n", label: "#", w: 36 },
  { key: "title", label: "Title", w: 262, least: 112 },
  { key: "artist", label: "Artist", w: 130, least: 48 },
  { key: "album", label: "Album", w: 120, least: 48 },
  { key: "kind", label: "Kind", w: 90, least: 48 },
];
const WIDEST = 800; // how wide a column can be dragged
const EDGE = 3; // px each side of a column's right edge that take hold of it
// The columns are sized as the Finder's are (files.js): a column's right edge, in the headings, is dragged,
// the column follows the pointer with no outline and those after it move along, and the widths are kept
// ("sosumi.audion-guide.cols", by key). The # column is not sized. The least widths are the Finder's.
let sizing = null; // an edge being dragged: { col, x: where the pointer went down (real pixels), w: the column's width then }
let live = null; // the widths while one is dragged, by key
function colsNow() {
  const kept = live ?? shared(key("cols")) ?? {};
  return COLUMNS.map((c) => (c.least ? { ...c, w: Math.max(c.least, Math.min(WIDEST, Math.round(Number(kept[c.key]) || c.w))) } : c));
}
function colMoved(e) {
  const g = sizing;
  if (!g) return;
  if (e.pressed_button !== "left") return colEnded();
  if (!e.position) return;
  const c = COLUMNS.find((c) => c.key === g.col);
  const wide = Math.max(c.least, Math.min(WIDEST, Math.round(g.w + (e.position.x - g.x) / zoom())));
  if (live?.[g.col] === wide) return;
  live = { ...Object.fromEntries(colsNow().map((c) => [c.key, c.w])), [g.col]: wide };
  told();
}
function colEnded() {
  if (!sizing) return;
  sizing = null;
  if (live) setShared(key("cols"), live);
  live = null;
  told();
}
const LIST_WIDTH = COLUMNS.reduce((n, c) => n + c.w, 0);
const ROW = 19;
const ROWS = 12;
const HEAD = 21;
const STRIP = 27;
const FRAME = 13;
const AROUND = { w: FRAME + 1 + SCROLL_BAR, h: 22 + STRIP + HEAD + 1 + SCROLL_BAR + 7 };
const FIRST = { w: LIST_WIDTH + AROUND.w, h: ROWS * ROW + AROUND.h };
const LEAST = { w: AROUND.w + 260, h: AROUND.h + 4 * ROW };
const STEP = 16;
const MOST = 300; // tracks read of one playlist

// The tree. A node: { id, label, folder, depth, open, state: null | "loading" | "loaded" | "failed", kids: [ids],
// read: async () => [nodes], track, play: async () => {...}, root }.
const G = {
  nodes: new Map(),
  roots: [],
  chosen: null,
  query: "",
  said: "",
  began: false,
  bar: new ScrollBar("guide-bar", { proportional: true }),
  across: new ScrollBar("guide-across", { across: true, proportional: true, step: STEP }),
  tick: 0,
};
const told = () => setShared(TICK, ++G.tick);
G.bar.onScroll = told;
G.across.onScroll = told;

const kindOf = (t) => {
  const m = t.provider_meta ?? {};
  if (m["radio.bitrate"]) return `${m["radio.bitrate"]} kbps ${m["radio.codec"] ?? ""}`.trim();
  return t.realtime ? "Station" : t.stream ? "Stream" : "File";
};
const where = (t) => {
  const m = t.provider_meta ?? {};
  return [m["radio.state"], m["radio.country"]].filter(Boolean).join(", ");
};

function put(node) {
  G.nodes.set(node.id, { open: false, state: null, kids: [], ...node });
  return node.id;
}
// A track's row under `parent`. play: what a double-click does.
function trackNode(parent, t, i, play) {
  return { id: `${parent.id}/${i}`, label: t.title || t.path || "Untitled", depth: parent.depth + 1, track: t, n: i + 1, artist: t.artist || where(t), album: t.album || "", kind: kindOf(t), root: parent.root, play };
}
const playAlone = (t) => () => cliampCall("track.play", { track: t });

function folderOfTracks(node, read, play) {
  return {
    ...node,
    folder: true,
    read: async (self) => {
      const r = await read();
      return (r?.tracks ?? []).map((t, i) => trackNode(self, t, i, play(t, i)));
    },
  };
}

function plant() {
  G.nodes.clear();
  const now = put(
    folderOfTracks({ id: "now", label: "Now Playing", depth: 0, root: "now" }, () => cliampCall("queue.list", { limit: MOST }), (_t, i) => () => cliampCall("queue.play", { index: i })),
  );
  // Until a first station is kept there is no such playlist, and cliamp says so as a failure: that is an
  // empty list, not a fault (a new person's My Stations read "cliamp did not answer": 7 Dec 2026).
  const stations = () =>
    cliampCall("provider.tracks", { ...STATIONS, limit: MOST }).catch((e) => {
      if (/no such file/i.test(String(e))) return { tracks: [] };
      throw e;
    });
  const mine = put(folderOfTracks({ id: "stations", label: "My Stations", depth: 0, root: "stations" }, stations, (t) => playAlone(t)));
  G.roots = [now, mine];
}

// cliamp's sources, each a folder of its playlists.
async function sources() {
  const r = await cliampCall("provider.list", {});
  for (const p of r?.providers ?? []) {
    const id = `p:${p.key}`;
    if (G.nodes.has(id)) continue;
    put({
      id,
      label: p.name,
      folder: true,
      depth: 0,
      root: id,
      provider: p.key,
      searchable: p.searchable === true,
      read: async (self) => {
        const lists = await cliampCall("provider.playlists", { provider: p.key, limit: MOST });
        return (lists?.playlists ?? []).map((pl) =>
          folderOfTracks(
            { id: `${id}/${pl.id}`, label: pl.name, depth: 1, root: id, artist: pl.track_count ? `${pl.track_count} items` : "" },
            () => cliampCall("provider.tracks", { provider: p.key, playlist: pl.id, limit: MOST }),
            // The whole playlist goes into cliamp's list, and it plays from this one.
            (_t, i) => async () => {
              await cliampCall("provider.load", { provider: p.key, playlist: pl.id, index: i });
              await cliampCall("queue.play", { index: i });
            },
          ),
        );
      },
    });
    G.roots.push(id);
  }
  told();
}

async function open(id, again = false) {
  const node = G.nodes.get(id);
  if (!node?.folder) return;
  node.open = true;
  if (node.state === "loading" || (node.state === "loaded" && !again)) return told();
  node.state = "loading";
  told();
  try {
    const kids = await node.read(node);
    for (const k of node.kids) forget(k);
    node.kids = kids.map(put);
    node.state = "loaded";
  } catch (e) {
    node.state = "failed";
    console.log(`sosumi audion guide: ${id}: ${e}`);
  }
  told();
}
function forget(id) {
  for (const k of G.nodes.get(id)?.kids ?? []) forget(k);
  G.nodes.delete(id);
}
function shut(id) {
  const node = G.nodes.get(id);
  if (node) node.open = false;
  told();
}

// The rows showing, in order.
function rows() {
  const out = [];
  const walk = (id) => {
    const node = G.nodes.get(id);
    if (!node) return;
    out.push(node);
    if (!node.folder || !node.open) return;
    if (node.state === "loading" && !node.kids.length) out.push({ id: `${id}/…`, label: "Reading…", depth: node.depth + 1, dim: true });
    else if (node.state === "failed") out.push({ id: `${id}/!`, label: "The list could not be loaded", depth: node.depth + 1, dim: true });
    else if (node.state === "loaded" && !node.kids.length) out.push({ id: `${id}/0`, label: "Nothing here", depth: node.depth + 1, dim: true });
    node.kids.forEach(walk);
  };
  G.roots.forEach(walk);
  return out;
}

async function play(node) {
  if (!node?.play) return;
  G.said = "";
  try {
    await node.play();
    const now = G.nodes.get("now");
    if (now?.open) await open("now", true);
  } catch (e) {
    G.said = "It could not be played";
    console.log(`sosumi audion guide: play: ${e}`);
  }
  told();
}

// The field's Return: the chosen row's source is searched, if it can be; Radio if not.
async function search(query) {
  const q = query.trim();
  if (!q) return;
  const chosen = G.nodes.get(G.chosen);
  const root = G.nodes.get(chosen?.root);
  const source = root?.searchable ? root : (G.nodes.get("p:radio") ?? [...G.nodes.values()].find((n) => n.searchable));
  if (!source) return;
  forget("found");
  put(folderOfTracks({ id: "found", label: `Search Results: “${q}” in ${source.label}`, depth: 0, root: "found" }, () => cliampCall("provider.search", { provider: source.provider, query: q, limit: 100 }), (t) => playAlone(t)));
  if (!G.roots.includes("found")) G.roots.splice(2, 0, "found");
  G.chosen = "found";
  await open("found", true);
}

/** Puts a track among My Stations, making cliamp's "Stations" playlist the first time. */
async function keep(track) {
  if (!track?.path) return;
  await cliampCall("playlist.create", STATIONS).catch(() => null);
  await cliampCall("playlist.add", { ...STATIONS, track });
  await open("stations", true);
}
async function unkeep(node) {
  await cliampCall("playlist.remove", { ...STATIONS, index: node.n - 1 });
  await open("stations", true);
}

/**
 * For the Playlist menu (menubar.js), which is drawn by another copy of the mod than the windows are and
 * does not share what is kept here: "guide-add-playing" is Add Currently Playing Item, "guide-refresh" is
 * Refresh. Each does its work with cliamp and then counts "…reread" on, which the window sees.
 */
export function guideCommand(c) {
  const fail = (e) => console.log(`sosumi audion guide: ${c} failed: ${e}`);
  const reread = () => setShared(key("reread"), Date.now());
  if (c === "guide-refresh") return reread();
  if (c === "guide-add-playing")
    return void cliampTrack()
      .then(async (t) => {
        if (!t?.path) return;
        await cliampCall("playlist.create", STATIONS).catch(() => null);
        await cliampCall("playlist.add", { ...STATIONS, track: t });
        reread();
      })
      .catch(fail);
}

// What a row's contextual menu asks, and for a key or a trial without a pointer: "audion-guide-play-<id>",
// "-keep-<id>", "-unkeep-<id>", "-open-<id>", "-shut-<id>", "-search-<words>". Heard by the windows
// themselves (every showing of the window hears each: the first to hear it does it).
function rowCommand(c) {
  const stamp = `${c}@${Math.floor(Date.now() / 400)}`;
  if (G.heard === stamp) return;
  G.heard = stamp;
  const fail = (e) => console.log(`sosumi audion guide: ${c} failed: ${e}`);
  const rest = (word) => (c.startsWith(word) ? c.slice(word.length) : null);
  let id;
  if ((id = rest("audion-guide-play-")) !== null) play(G.nodes.get(id)).catch(fail);
  else if ((id = rest("audion-guide-keep-")) !== null) keep(G.nodes.get(id)?.track).catch(fail);
  else if ((id = rest("audion-guide-unkeep-")) !== null) G.nodes.get(id) && unkeep(G.nodes.get(id)).catch(fail);
  else if ((id = rest("audion-guide-open-")) !== null) open(id).catch(fail);
  else if ((id = rest("audion-guide-shut-")) !== null) shut(id);
  else if ((id = rest("audion-guide-search-")) !== null) search(id).catch(fail);
}

export default class AudionGuide {
  init(_p, cx) {
    this.id = props()?.overlay;
    if (!cx || checking()) return;
    // The keys are the window's while it is in front, for the keys of Audion's menus (audionKey).
    this.handle = cx.focus_handle();
    if (props()?.wm?.top === true) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    if (!G.began) {
      G.began = true;
      plant();
      sources().catch((e) => console.log(`sosumi audion guide: sources: ${e}`));
      open("stations").catch(() => null);
    }
    cx.spawn(async () => {
      for (;;) {
        const c = await nextCommand();
        if (c.startsWith("audion-guide-")) rowCommand(c);
      }
    });
    this.input = InputState.new({ value: G.query });
    this.input.on("change", () => {
      G.query = this.input.value();
    });
    this.input.on("submit", () => search(G.query).catch((e) => console.log(`sosumi audion guide: search: ${e}`)));
  }

  heading(c) {
    const words = geneva(div()).text_color(C.black).whitespace_nowrap().child(c.label);
    const content = h_flex()
      .flex_1()
      .when(c.key === "n", (el) => el.justify_end().pr(8))
      .when(c.key !== "n", (el) => el.pl(c.key === "title" ? 41 : 6))
      .child(words);
    return bevelButton(`guide-head-${c.key}`, content.overflow_hidden(), c.key === "n")
      .w(c.w)
      .h(HEAD)
      .flex_none();
  }

  row(r, playingPath) {
    const chosen = G.chosen === r.id;
    const isPlaying = Boolean(r.track?.path) && r.track.path === playingPath;
    const cellOf = (c, text, more) =>
      geneva(div())
        .w(c.w)
        .h_full()
        .flex_none()
        .overflow_hidden()
        .whitespace_nowrap()
        .pl(6)
        .pt(2)
        .bg(C.g1)
        .text_color(r.dim ? C.g7 : C.black)
        .when(Boolean(more), (el) => more(el))
        .child(text ?? "");
    const indent = 16 * (r.depth ?? 0);
    const COLS = this.cols;
    let title = div().relative().w(COLS[1].w).h_full().flex_none().overflow_hidden().bg(C.g1);
    if (r.folder)
      title = title.child(
        div()
          .id(`guide-tri-${r.id}`)
          .absolute()
          .left(4 + indent)
          .top(0)
          .w(16)
          .h(18)
          .child(r.open ? icon("triangle-down", 12, 7).absolute().left(0).top(7) : icon("triangle-right", 7, 12).absolute().left(4).top(3))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => {
            cx.stop_propagation();
            if (r.open) shut(r.id);
            else open(r.id).catch(() => null);
          }),
      );
    if (!r.dim) title = title.child(div().absolute().left(22 + indent).top(1).child(icon(r.folder ? "folder-sm" : "list-document", 16)));
    title = title.child(
      geneva(div())
        .absolute()
        .left(22 + indent + (r.dim ? 0 : 18))
        .top(2)
        .px(2)
        .max_w(Math.max(0, COLS[1].w - 42 - indent))
        .overflow_hidden()
        .whitespace_nowrap()
        .text_ellipsis_middle()
        .text_color(chosen ? C.white : r.dim ? C.g7 : C.black)
        .when(chosen, (el) => el.bg(C.black))
        .child(r.label),
    );
    // # stands on gray, set right; the one playing has an arrow before its number.
    const n = geneva(div())
      .relative()
      .w(COLS[0].w)
      .h_full()
      .flex_none()
      .overflow_hidden()
      .bg(C.g2)
      .text_color(C.black)
      .child(div().absolute().right(8).top(2).child(r.n ? String(r.n) : ""))
      .when(isPlaying, (el) => el.child(div().absolute().left(4).top(4).child(icon("arrow-right", 5, 9))));
    return v_flex()
      .id(`guide-row-${r.id}`)
      .h(ROW)
      .w_full()
      .flex_none()
      .child(
        h_flex()
          .h(18)
          .w_full()
          .flex_none()
          .child(n)
          .child(title)
          .child(cellOf(COLS[2], r.artist))
          .child(cellOf(COLS[3], r.album))
          .child(cellOf(COLS[4], r.kind))
          .child(div().flex_1().min_w(0).h(18).bg(C.g1)),
      )
      .child(div().h(1).flex_none().bg(C.white))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((ev, cx) => {
        cx.stop_propagation();
        if (r.dim) return;
        G.chosen = r.id;
        this.picked = Date.now();
        if (ev.click_count >= 2) {
          if (r.folder) (r.open ? shut(r.id) : open(r.id).catch(() => null));
          else play(r);
        }
        told();
      })
      .on_mouse_down("right", (ev, cx) => {
        cx.stop_propagation();
        if (r.dim || !r.track) return;
        G.chosen = r.id;
        told();
        const mine = r.root === "stations";
        popMenu(
          [
            { label: "Play", shortcut: null, act: { run: [`sosumi.audion-guide-play-${r.id}`] } },
            { sep: true },
            mine ? { label: "Remove from My Stations", shortcut: null, act: { run: [`sosumi.audion-guide-unkeep-${r.id}`] } } : { label: "Add to My Stations", shortcut: null, act: { run: [`sosumi.audion-guide-keep-${r.id}`] } },
          ],
          ev,
        );
      });
  }

  render() {
    shared(TICK);
    // The Playlist menu has changed something (guideCommand): the open folders are read again.
    const reread = shared(key("reread")) ?? 0;
    if (G.began && reread !== G.reread) {
      const first = G.reread === undefined;
      G.reread = reread;
      if (!first) for (const n of [...G.nodes.values()]) if (n.folder && n.open) open(n.id, true).catch(() => null);
    }
    // What plays now, as the menu bar's copy of the mod last heard it (audion.js: the path is the last thing said).
    let playingPath = null;
    try {
      playingPath = JSON.parse(shared("sosumi.audion.now") ?? "[]")[11] || null;
    } catch {}
    const { bar, across } = G;
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const collapsed = shared(key("collapsed")) === true;
    const roll = () => setShared(key("collapsed"), !collapsed);
    const all = rows();
    const kept = shared(key("size"));
    const whole = { w: Math.max(LEAST.w, Math.round(kept?.w ?? FIRST.w)), h: Math.max(LEAST.h, Math.round(kept?.h ?? FIRST.h)) };
    const room = { w: whole.w - AROUND.w, h: whole.h - AROUND.h };
    const cols = (this.cols = colsNow());
    const listWidth = cols.reduce((n, c) => n + c.w, 0);
    const wide = Math.max(room.w, listWidth);
    bar.set(all.length, Math.max(1, Math.floor(room.h / ROW)), room.h);
    across.set(listWidth, Math.min(room.w, listWidth), room.w);
    const shown = all.slice(bar.top, bar.top + Math.ceil(room.h / ROW));
    const tracks = all.filter((r) => r.track).length;
    const FIELD = 132;
    const strip = v_flex()
      .flex_none()
      .child(div().h(1).flex_none().bg(C.white))
      .child(
        div()
          .relative()
          .h(STRIP - 2)
          .flex_none()
          .bg(C.g2)
          .child(geneva(div()).absolute().left(0).top(7).w(room.w + 1 + SCROLL_BAR).flex().justify_center().text_color(C.black).child(div().truncate().child(G.said || `${tracks} item${tracks === 1 ? "" : "s"}`)))
          .when(Boolean(this.input), (el) =>
            el.child(
              div()
                .absolute()
                .right(5)
                .top(3)
                .w(FIELD)
                .h(19)
                .border(1)
                .border_color(C.black)
                .bg(C.white)
                .overflow_hidden()
                .on_mouse_down("left", (_e, cx) => {
                  cx.stop_propagation();
                  this.input.focus();
                })
                .child(Input.new(this.input).absolute().left(3).top(2).w(FIELD - 8).h(13).bg("#00000000").font_family("Geneva Pixel 10").text_size(10).line_height("13px").text_color(C.black)),
            ),
          ),
      )
      .child(div().h(1).flex_none().bg(C.g5));
    const heads = h_flex()
      .flex_none()
      .child(
        div()
          .relative()
          .w(room.w)
          .h(HEAD)
          .flex_none()
          .overflow_hidden()
          .child(
            h_flex()
              .absolute()
              .left(-across.top)
              .top(0)
              .w(wide)
              .h(HEAD)
              .children(cols.map((c) => this.heading(c)))
              .when(wide > listWidth, (el) =>
                el.child(
                  bevelButton("guide-head-rest", div(), false)
                    .w(wide - listWidth)
                    .h(HEAD)
                    .flex_none(),
                ),
              ),
          )
          // Each column's right edge takes hold of it (colMoved), but the # column's.
          .children(
            cols.map((c, i) => {
              if (!c.least) return null;
              const edge = cols.slice(0, i + 1).reduce((n, c) => n + c.w, 0) - across.top;
              return div()
                .id(`guide-edge-${c.key}`)
                .absolute()
                .left(edge - EDGE)
                .top(0)
                .w(2 * EDGE)
                .h(HEAD)
                .cursor_col_resize()
                .on_mouse_down("left", (e, cx) => {
                  cx.stop_propagation();
                  if (e.position) sizing = { col: c.key, x: e.position.x, w: c.w };
                })
                .on_click((_e, cx) => cx.stop_propagation());
            }).filter(Boolean),
          ),
      )
      .child(
        bevelButton("guide-head-corner", div(), false)
          .w(1 + SCROLL_BAR)
          .h(HEAD)
          .flex_none(),
      );
    const list = div()
      .id("guide-list")
      .relative()
      .w(room.w)
      .h(room.h)
      .flex_none()
      .overflow_hidden()
      .bg(C.g1)
      .on_scroll_wheel((e, cx) => {
        const down = bar.wheeled(e, ROW);
        const over = across.wheeled(e, STEP, 1);
        if (down || over) cx.notify();
      })
      .on_window_mouse_move((e) => colMoved(e))
      .on_window_mouse_up("left", () => colEnded())
      .on_click(() => {
        if (Date.now() - (this.picked ?? 0) < 100 || G.chosen === null) return;
        G.chosen = null;
        told();
      })
      // The # column's gray runs down under the rows, as in the playlist window.
      .child(div().absolute().left(-across.top).top(0).w(cols[0].w).h(room.h).bg(C.g2))
      .child(
        v_flex()
          .absolute()
          .left(-across.top)
          .top(0)
          .w(wide)
          .children(shown.map((r) => this.row(r, playingPath))),
      );
    const foot = h_flex()
      .h(SCROLL_BAR)
      .flex_none()
      .child(across.render())
      .child(div().w(1).h(SCROLL_BAR).flex_none().bg(C.black))
      .child(floatGrowHandle(growCorner("guide-grow"), NAME, LEAST, 7, true));
    const body = followBars(
      v_flex()
        .id("guide-body")
        .child(strip)
        .child(heads)
        .child(h_flex().flex_none().child(list).child(div().w(1).h(room.h).flex_none().bg(C.black)).child(bar.render()))
        .child(div().h(1).flex_none().bg(C.black))
        .child(foot),
      bar,
      across,
    );
    const top = {
      id: "audion-guide",
      title: "Stream Guide",
      active,
      shaded: collapsed,
      onClose: () => {
        setShared(key("hidden"), true);
        closeOverlay(this.id);
      },
      onCollapse: roll,
      onDouble: roll,
      grab: (b) => floatHandle(b, NAME),
    };
    return framedGrow(top, body)
      .id("guide-window")
      .w(whole.w)
      .on_size_change((s) => noteFloat(NAME, s))
      .when(Boolean(this.handle), (el) =>
        el.track_focus(this.handle).on_key_down((e, cx) => {
          // Command-W closes this window; the rest are the keys of Audion's menus.
          if (keyOf(e) === "cmd-w") top.onClose();
          else if (!audionKey(e)) return;
          cx.stop_propagation();
        }),
      )
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
