// The Appearance control panel: the look of things, and the picture on the
// desktop.
//
// Opened from the Control Panels folder (folder.js). It is a window like
// that one: it moves by its title bar (an outline follows: drag.js), rolls up
// from its collapse box or a double-click on the bar, and closes from its
// close box.
//
// Mac OS 9's had six tabs; this one has only the tabs that do something
// here: Appearance and Desktop. Both are measured from Mac OS 9 screenshots
// (reference/appearance-desktop-2x.png, appearance-tab-2x.png and the two
// of its pop-up menus open, kept with the fonts' sources): the window's
// 464 x 310 inside, the tabs and the pane under them, and where each thing
// in a tab stands.
//
// The Appearance tab has Mac OS 9's three pop-up menus, each doing here what
// it did there. Appearance, "for the overall look of menus, icons, windows,
// and controls", chooses among Herdr's layouts, of which this is one (under
// Mac OS 9's name for its own look, Apple sosumi). Highlight Color, "for
// selected text", and Variation, "for menus and controls", are kept and
// applied by kit.js. Its help button is left out: it would do nothing.
//
// Desktop works as Mac OS 9's did: the desktop is two layers. Under is the
// pattern, chosen from the list. Over it, if one has been placed, is a
// picture from a file. Click a pattern in the list and the little screen
// shows it; Place Picture... asks for a picture file of your own (and so does
// dropping one on the window), and the little screen shows that instead,
// over the pattern. The button is then Remove Picture, which takes the
// picture off again and leaves the pattern. A placed picture never joins the
// list. Nothing changes on the desktop until Set Desktop.
//
// What is different, and why:
// - Mac OS 9's patterns were small tiles repeated across the screen. Herdr
//   paints one colour or one picture behind a layout and repeats nothing.
//   So the list has Mac OS 9's 26 patterns of a single colour (SOLIDS), and
//   the tiled patterns that have been read from a capture (TILES in kit.js:
//   so far Mac OS Default, the desktop Mac OS 9 came with), which the
//   desktop's blocks draw themselves (desk.js). With them in the list are
//   Mac OS 9's own desktop pictures, which come with the mod: in Mac OS 9
//   those were files to be placed, and here they are a click away.
// - A placed picture always fills the screen, so the pattern under it does
//   not show until it is removed. The pop-up under the button (Position
//   Automatically, Tile, Center...) is left out, and so is the line Mac OS 9
//   showed then ("The pattern may be covered by the picture.") with its
//   caution icon, until that is measured from a capture.
// - Under each name Mac OS 9 gave the size of the tile or the file. Left out.
// - Place Picture... opens the file dialog of the Mac this runs on, not Mac
//   OS 9's: a mod cannot draw a dialog that sees the disk.
// - The list takes clicks, the wheel and its scroll bar, but not the
//   keyboard yet, so it has no ring around it: that ring meant the keys went
//   to the list.
//
// The desktop is the layout's own background (the root of layouts/*.json),
// so Set Desktop rewrites that file, as the View menu does for the terminal's
// font (setLook in kit.js).

import { div, image } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, run, exec, pickFiles, appHome, layout, layouts, nextCommand, window as appWindow } from "herdr";
import { alert, C, BEHIND, ASSETS, zoom, charcoal, geneva, icon, frameTop, frameLeft, frameRight, frameBottom, windowColors, cell, rest, line, look, tabDown, pressTab, textWidth, closeOverlay, shared, setShared, VARIATIONS, HIGHLIGHTS, variation, highlight, LAYOUT_NAMES, TILES, tileOf, tile, PATTERN, DEFAULT_PATTERN, themeParts, LARGE_FONTS, largeFont, VIEW_FONTS, viewsFont, SOUND_TRACKS, SOUND_KINDS, effect, smartScrolling, doubleCollapses } from "./kit.js";
import { Palette } from "./palette.js";
import { closedSince } from "./wm.js";
import { floatHandle, noteFloat } from "./drag.js";
import { pushButton, popupButton, openPopup, ListBox, ScrollBar, followBars, checkbox } from "./controls.js";
import { THEMES } from "./themes.js";
import { PATTERN_SOLIDS } from "./desktop-patterns.js";

// Where the desktop's pictures are, from Herdr's folder: each a file, and
// one of the same name in thumbs/ for the little screen. Mac OS 9's come with
// the mod, and are in the list. A picture someone places is copied into a
// folder beside the mods, not in this one, so that a new copy of the mod
// leaves it alone; Herdr paints only pictures in its own folder.
export const PICTURES = `${ASSETS}/desktop-pictures`;
const MINE = "desktop-pictures";

// Mac OS 9's patterns of a single colour, under its names for them: each a 16 x 16 tile there, every px
// the same, and a colour here. Twenty are read from its Appearance control panel's own file and are exact
// (desktop-patterns.js, written by tools/desktop_ppat.py from themes/sosumi/reference/appearance).
// Six of them (Blueberry, Grape, Gray Space, Lime, Strawberry, Tangerine) are in no list of the control
// panel's on that disk, but each is kept whole inside the themes that use it, and is read from there.
const SOLIDS = PATTERN_SOLIDS;
// What sips does on a Mac, by ImageMagick: $1 the picture, $2 the JPEG to make of it, $3 its small one, $4
// the longest side, $5 the small one's size. Leaves with 5 where there is no ImageMagick.
const MAGICK = `
im=$(command -v magick || command -v convert) || exit 5
"$im" "$1[0]" -auto-orient -resize "$4x$4>" -quality 90 "$2" || exit 1
"$im" "$1[0]" -auto-orient -resize "$5^" -gravity center -extent "$5" -quality 90 "$3" || exit 1
`;
const LONGEST = 3840; // a picture someone adds is brought down to this, its longer side
const THUMB = { w: 756, h: 544 }; // the little screen's 189 x 136, four times over
const FRAME = 13; // the window's left edge, and its right edge with the shadow
const WIDTH = 464; // the window's inside
// The tabs that do something here, in Mac OS 9's order (it had Themes, Appearance, Fonts, Desktop, Sound, Options).
// Of Mac OS 9's six tabs (Themes, Appearance, Fonts, Desktop, Sound, Options: reference/appearance/tab-*.png,
// from Mac OS 9.0.4 itself), all six, in its order.
const TABS = ["Themes", "Appearance", "Fonts", "Desktop", "Sound", "Options"];
const FIRST = "Desktop"; // the tab it opens on until another is chosen
// The Themes tab's list: two themes show, and the bar along its foot goes through the rest.
const themeBar = new ScrollBar("ap-themes", { across: true, proportional: true, step: 1 });
themeBar.onScroll = () => setShared(key("appearance", "changed"), Date.now());
// The Appearance tab: three pop-up menus, each with its name before it and a line about it under it.
const ROWS = { left: 119, top: 19, pitch: 41, width: 180 };
const FRAME_LEFT = 6; // the window's left edge
const ABOVE = 22 + 31 + 3; // over the pane's inside: the title bar, the tabs, the pane's top

const key = (name, what) => `sosumi.${name}.${what}`;

// A pattern is known by its colour ("#rrggbb"), for a tile by the tile's id ("tile:<name>"), or for a
// picture of the list's by its path from Herdr's folder; a placed picture by its path. A path has a
// slash in it, and neither a colour nor a tile's id has one.
const isPath = (id) => typeof id === "string" && id.includes("/");

/**
 * What the desktop shows: { pattern, picture }. Herdr paints one thing, the layout's background: the
 * placed picture if there is one, or else the pattern (for a tile, its field colour: the desktop's
 * blocks draw the tiles over it). Set Desktop also keeps the pattern in a shared value (PATTERN): under
 * a placed picture the pattern cannot be read from the layout, and a tile's field is a colour like any
 * other (Mac OS Default's is French Blue Dark). Until one has been set it is taken to be Mac OS
 * Default, the desktop Mac OS 9 came with. Call from render.
 */
function shown() {
  const bg = layout()?.background;
  const kept = shared(PATTERN) ?? DEFAULT_PATTERN;
  const image = bg && typeof bg === "object" && typeof bg.image === "string" ? bg.image : null;
  if (image?.startsWith(`${MINE}/`)) return { pattern: kept, picture: image };
  if (image) return { pattern: image, picture: null };
  const color = typeof bg === "string" ? bg.toLowerCase() : null;
  return { pattern: tileOf(kept)?.field === color ? kept : color, picture: null };
}
const stampOf = (d) => `${d.pattern}\n${d.picture}`;

const fileOf = (path) => String(path).split("/").pop() ?? "";
/** What a picture is called: its file's name, without the ending. */
const nameOf = (path) => fileOf(path).replace(/\.[^.]*$/, "");
/** The small copy of a picture, for the little screen. */
const thumbOf = (path) => `${path.slice(0, path.length - fileOf(path).length)}thumbs/${fileOf(path)}`;

/** Geneva 10, bold the way QuickDraw made it: drawn twice, one px apart. */
function bold(text) {
  return geneva(div()).relative().flex_none().child(text).child(div().absolute().top(0).left(1).child(text));
}

// What the panel shows is kept here, in the module, not in the window: the window manager opens a window
// again whenever it moves or another comes in front of it, and as pieces while it is behind, and each of
// those is a new copy of this role (wm.js). Kept in the copy, the list went back to where it had been when
// the panel was pressed to bring it forward, and a pattern chosen and not yet set was forgotten. A change
// is told to every copy by a shared value ("sosumi.appearance.changed"). The panel closed and opened
// again starts over, as a control panel did.
const S = {
  patterns: [], // the list, in its order: each { name, id } with a color, a tile (kit.js) or a path
  seen: undefined, // what the desktop showed last (stampOf)
  set: { pattern: null, picture: null }, // what is on the desktop
  chosen: null, // the pattern chosen in the list, and
  picture: null, // the picture placed over it, if any: both set on the desktop by Set Desktop
  sent: null, // what Set Desktop asked for, until the desktop shows it
  reveal: false, // the list is to be scrolled to the chosen pattern, once it is known
  used: 0, // when a copy last drew the panel
  theme: undefined, // the theme in force when the Themes tab was last drawn (its place in THEMES, or -1)
};
const list = new ListBox("ap-pictures", 8, 177);
list.onScroll = () => setShared(key("appearance", "changed"), Date.now());

export default class Appearance extends Palette {
  constructor() {
    super("appearance", "Appearance", 0);
  }

  init(p, cx) {
    super.init(cx);
    // Closed since it was last drawn: it opens as it did the first time, on what the desktop shows.
    if (closedSince(this.name, S.used)) {
      S.seen = undefined;
      S.sent = null;
      list.scrollTo(0);
    }
    this.popups = [];
    this.front = (props() ?? {}).wm?.top === true;
    cx.spawn(async (cx) => {
      await this.load();
      cx.notify();
    });
    // "sosumi.ap-popup-0" (1, 2) brings up a pop-up menu of the Appearance tab without a pointer, where a
    // press on its button would: the window's place is known, and the button's place in it.
    cx.spawn(async () => {
      for (;;) {
        const c = await nextCommand();
        const i = c.startsWith("ap-popup-") ? Number(c.slice(9)) : -1;
        if (!this.front || !this.popups[i] || !this.spot) continue;
        const z = zoom();
        openPopup(this.popups[i], { x: this.spot.x + (FRAME_LEFT + 2 + ROWS.left) * z, y: this.spot.y + (ABOVE + ROWS.top + i * ROWS.pitch) * z });
      }
    });
  }

  /** Makes the list: the colours, the tiles, and the pictures that come with the mod (its folder is read), as one list by name. */
  async load() {
    const found = SOLIDS.map(([name, color]) => ({ name, id: color, color }));
    for (const tile of TILES) found.push({ name: tile.name, id: tile.id, tile });
    try {
      const r = await exec("ls", ["-1", `${appHome()}/${PICTURES}`]);
      if (r.code === 0) for (const f of r.stdout.split("\n")) if (/\.(jpe?g|png)$/i.test(f)) found.push({ name: nameOf(f), id: `${PICTURES}/${f}`, path: `${PICTURES}/${f}` });
    } catch (e) {
      console.log(`sosumi appearance: cannot list ${PICTURES}: ${e}`);
    }
    S.patterns = found.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  }

  // Something changed while nobody was pressing anything (a picture was placed): draw again. Every
  // copy of the panel reads this value, so each one draws.
  changed(cx) {
    setShared(key(this.name, "changed"), Date.now());
    cx.notify();
  }

  /**
   * Places a picture file: it is copied into the folder beside the mods as a
   * JPEG no longer than LONGEST, with a small one cut to the little screen's
   * shape. Done with sips, which every Mac has. It is then the picture over
   * the pattern (of several files, the last), and is not in the list.
   */
  async place(paths) {
    const dir = `${appHome()}/${MINE}`;
    let last = null;
    try {
      await exec("mkdir", ["-p", `${dir}/thumbs`]);
      for (const src of paths) {
        const stem = nameOf(src);
        if (!stem) continue;
        if (appWindow()?.platform !== "macos") {
          // Off the Mac there is no sips: ImageMagick does the same two things, where it is installed.
          const r = await exec("sh", ["-c", MAGICK, "sh", src, `${dir}/${stem}.jpg`, `${dir}/thumbs/${stem}.jpg`, String(LONGEST), `${THUMB.w}x${THUMB.h}`], { timeout: 120000 });
          if (r.code === 5) {
            alert({ sign: "stop", message: "The picture could not be placed, because ImageMagick is not installed.\nIt is what makes a picture ready for the desktop on this computer. Install it (the package is usually “imagemagick”), then try again.", ok: "OK", cancel: false });
            break;
          }
          if (r.code === 0) last = `${MINE}/${stem}.jpg`;
          else alert({ sign: "caution", message: `“${src.split("/").pop()}” could not be placed, because it is not a picture ImageMagick can read.`, ok: "OK", cancel: false });
          continue;
        }
        const info = await exec("sips", ["-g", "pixelWidth", "-g", "pixelHeight", src]);
        const w = Number(/pixelWidth: (\d+)/.exec(info.stdout)?.[1]);
        const h = Number(/pixelHeight: (\d+)/.exec(info.stdout)?.[1]);
        if (!w || !h) continue; // not a picture
        const file = `${stem}.jpg`;
        const fit = Math.max(w, h) > LONGEST ? ["-Z", String(LONGEST)] : [];
        const full = await exec("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "90", ...fit, src, "--out", `${dir}/${file}`], { timeout: 120000 });
        if (full.code !== 0) continue;
        // Scaled to cover the little screen, then cut to it from the middle.
        const scale = Math.max(THUMB.w / w, THUMB.h / h);
        const thumb = `${dir}/thumbs/${file}`;
        await exec("sips", ["-s", "format", "jpeg", "-z", String(Math.max(THUMB.h, Math.round(h * scale))), String(Math.max(THUMB.w, Math.round(w * scale))), src, "--out", thumb], { timeout: 120000 });
        await exec("sips", ["-c", String(THUMB.h), String(THUMB.w), thumb]);
        last = `${MINE}/${file}`;
      }
    } catch (e) {
      console.log(`sosumi appearance: cannot place a picture: ${e}`);
    }
    if (last) S.picture = last;
  }

  /** Place Picture...: the Mac's own file dialog (elsewhere the system's, as Herdr brings it up), then place(). */
  async ask() {
    if (appWindow()?.platform !== "macos") {
      const picked = await pickFiles({ prompt: "Choose" });
      if (picked?.length) await this.place(picked.slice(0, 1));
      return;
    }
    // "tell me to activate" brings the dialog in front of Herdr; without it, it can open behind.
    const script = 'POSIX path of (choose file with prompt "Choose a picture for the desktop:" of type {"public.image"})';
    const r = await exec("osascript", ["-e", "tell me to activate", "-e", script], { timeout: 600000 });
    const path = r.code === 0 ? r.stdout.trim() : "";
    if (path) await this.place([path]);
  }

  // The pattern goes into its shared value and the layout's file is rewritten: two changes, which arrive
  // one after the other. Until the desktop shows what was asked for, render leaves the panel as it is.
  setDesktop() {
    const want = { pattern: S.chosen ?? C.desktop, picture: S.picture };
    S.set = want;
    S.chosen = want.pattern;
    S.sent = { stamp: stampOf(want), until: Date.now() + 3000 };
    setShared(PATTERN, want.pattern);
    const paint = want.picture ?? want.pattern;
    look({ background: isPath(paint) ? { image: paint, fit: "cover" } : (tileOf(paint)?.field ?? paint) });
  }

  // ---- the parts

  // The row of tabs, 31 px: ten px of the window's own gray, then the tabs, 21 px, four px in.
  // active: the window is in front. Behind another, a tab is flat: a gray line round one gray, its name gray
  // (measured for a tab at the back, reference/windows-behind-2x.png).
  tabs(at, active) {
    let row = div().absolute().left(4).top(10).flex().text_color(active ? C.black : BEHIND.text);
    TABS.forEach((label, i) => {
      const on = i === at;
      const fill = active ? (on ? C.g1 : C.g3) : on ? C.g1 : C.g2;
      const middle = v_flex()
        .flex_none()
        .w(textWidth(label))
        .child(div().h(1).flex_none().bg(active ? C.black : BEHIND.line))
        .child(div().h(1).flex_none().bg(active ? C.g3 : fill))
        .child(div().h(1).flex_none().bg(active ? (on ? C.white : C.g2) : fill))
        // A tab is exactly as wide as its name, so the name must not be made to wrap.
        .child(charcoal(div()).h(18).flex_none().bg(fill).whitespace_nowrap().child(label));
      // A press on a tab that is not in front brings it to the front. It is dark while the pointer is down
      // on it (in the front window; the chosen tab is as it is).
      const id = `ap-tab-${i}`;
      const pick = () => setShared(key(this.name, "pane"), label);
      const tab = div()
        .id(id)
        .relative()
        .flex()
        .flex_none()
        .child(icon(`${on ? "tab-left-on" : "tab-left"}${active ? "" : "-off"}`, 12, 21))
        .child(middle)
        .child(icon(`${on ? "tab-right-on" : "tab-right"}${active ? "" : "-off"}`, 11, 21))
        .when(this.down === id, (el) => el.child(tabDown(charcoal(div()).whitespace_nowrap().child(label))));
      row = row.child(active && !on ? pressTab(tab, this, id, pick) : tab.on_click(pick));
    });
    return div()
      .relative()
      .h(31)
      .w_full()
      .flex_none()
      .bg(C.g2)
      .child(div().absolute().top(0).left(0).right(0).child(line(rest(active ? C.white : C.g2), cell(1, C.g2))))
      .child(div().absolute().top(1).bottom(0).left(0).w(1).bg(active ? C.white : C.g2))
      .child(div().absolute().top(1).bottom(0).right(0).w(1).bg(active ? C.g5 : C.g2))
      .child(row);
  }

  // The pane's top three rows, which the chosen tab opens into. tab: where that tab starts, and how wide it is.
  paneTop(tab, active) {
    // Behind another window: one gray line, open under the chosen tab, and the pane's plain gray.
    if (!active)
      return v_flex()
        .flex_none()
        .child(line(cell(tab.x + 1, BEHIND.line), cell(tab.w - 2, C.g1), rest(BEHIND.line)))
        .child(line(rest(C.g1)))
        .child(line(rest(C.g1)));
    return v_flex()
      .flex_none()
      .child(line(cell(tab.x + 1, C.black), cell(1, C.g3), cell(1, C.white), cell(tab.w - 6, C.g1), cell(1, C.g2), cell(1, C.g4), rest(C.black)))
      .child(line(cell(tab.x + 2, C.g3), cell(tab.w - 4, C.g1), rest(C.g3), cell(1, C.g2)))
      .child(line(cell(1, C.g3), cell(tab.x, C.white), cell(tab.w - 2, C.g1), rest(C.white), cell(1, C.g1), cell(1, C.g6)));
  }

  // The Themes tab: Mac OS 9's themes, each a picture of itself with its name under it, two showing and a
  // scroll bar along the foot for the rest. A click on one sets it: its Variation, its Highlight Color and
  // its desktop (menubar.js: applyTheme). The one whose settings are the ones now in force is shown chosen,
  // and named under the list; with settings that are no theme's, none is.
  //
  // The themes, their pictures and what each sets are read from Mac OS 9's own theme files (themes.js, by
  // tools/themes_art.py). Measured from the panel in Mac OS 9.0.4 (reference/appearance/tab-themes.png):
  // the list, 394 x 173 in a black line, 31 px in from the window's left and 71 down from its top; each
  // theme's room 196 px wide and 157 tall, in the highlight colour when it is the chosen one; its picture,
  // 177 x 125, ten px in and six down; its name centred under it in Geneva; the bar across the foot;
  // "Current Theme:" 183 px under the list's top, the line of small print 19 px under that, and Save
  // Theme…, 104 px wide, at the right 230 px down.
  //
  // Not as it was: a theme's sound track is not taken up, and Save Theme… is always dimmed, as it was
  // until something had been changed: there is no saving a theme of one's own.
  themes(active) {
    const now = shown();
    const v = variation();
    const h = highlight();
    const parts = THEMES.map((t) => themeParts(t));
    const current = parts.findIndex((p) => p.variation.key === v.key && p.highlight.color === h.color && p.font === largeFont() && p.pattern === (now.picture ?? now.pattern));
    themeBar.set(THEMES.length, 2, 392);
    // The theme in force is brought into the list when the tab is first shown, and when it changes.
    if (S.theme !== current) {
      S.theme = current;
      if (current >= 0 && (current < themeBar.top || current > themeBar.top + 1)) themeBar.top = Math.max(0, Math.min(current, THEMES.length - 2));
    }
    const first = Math.max(0, Math.min(themeBar.top, THEMES.length - 2));
    let box = div().absolute().left(23).top(15).w(394).h(173).border(1).border_color(active ? C.black : BEHIND.line).bg(C.white);
    for (const k of [0, 1]) {
      const i = first + k;
      const t = THEMES[i];
      box = box.child(
        div()
          .id(`ap-theme-${i}`)
          .absolute()
          .left(k * 196)
          .top(0)
          .w(196)
          .h(157)
          .bg(i === current ? h.color : C.white)
          .child(image(`${ASSETS}/themes/${t.name}.png`).absolute().left(10).top(6).w(177).h(125))
          .child(geneva(div()).absolute().left(0).top(139).w(196).flex().justify_center().whitespace_nowrap().text_color(C.black).child(t.name))
          .when(active, (el) => el.on_mouse_down("left", () => run(`sosumi.theme-${i}`))),
      );
    }
    box = box.child(div().absolute().left(0).top(157).child(themeBar.render()));
    const pane = div()
      .relative()
      .flex_1()
      .min_w(0)
      .h_full()
      .bg(active ? C.g1 : C.g1)
      .text_color(active ? C.black : BEHIND.text)
      .child(box)
      .child(charcoal(div()).absolute().left(23).top(196).whitespace_nowrap().child(`Current Theme: ${current < 0 ? "Custom Theme" : THEMES[current].name}`))
      .child(geneva(div()).absolute().left(23).top(215).whitespace_nowrap().child("To create a new theme, modify the settings in the following sections."))
      .child(div().absolute().left(349).top(245).child(pushButton("ap-save-theme", "Save Theme\u2026", { width: 104, disabled: true })));
    return followBars(pane, themeBar);
  }

  // The Sound tab. Sound track: None, or Platinum Sounds, Mac OS 9's own (kit.js: effect, which says what
  // sounds and what does not). "Play sound effects for:" and its four check boxes, each of which turns one
  // kind of sound off; they are dimmed while there is no sound track, as they were.
  //
  // Measured from the tab in Mac OS 9.0.4 (reference/appearance/tab-sound.png): "Sound track:" 45 px in and
  // its pop-up, 170 wide, 127 px in, 18 down the pane; "Play sound effects for:" 55 down; the four check
  // boxes 77, 101, 124 and 147 down, their names in the small font.
  // The Options tab: Mac OS 9's two check boxes, laid out after the capture of the real tab
  // (reference/appearance/tab-options.png), with its own words. Both do what they say: Smart Scrolling in
  // every scroll bar the mod draws (controls.js), the other on every window's title bar (kit.js: frameTop).
  // Mac OS 9 came with the second off; here it is on until it is turned off, since these windows rolled
  // up at a double-click before there was a setting. Left out: the tab's help button.
  options(active) {
    const smart = smartScrolling();
    const rolls = doubleCollapses();
    const ink = active ? C.black : BEHIND.text;
    return div()
      .relative()
      .flex_1()
      .min_w(0)
      .bg(C.g1)
      .text_color(ink)
      .child(div().absolute().left(42).top(18).child(checkbox("ap-options-smart", "", { on: smart, disabled: !active, onClick: () => setShared("sosumi.options.smart", !smart) })))
      .child(charcoal(div()).absolute().left(58).top(16).whitespace_nowrap().child("Smart Scrolling"))
      .child(
        geneva(div())
          .absolute()
          .left(58)
          .top(32)
          .w(330)
          .line_height("13px")
          .child("Places both scroll arrows at the bottom and right ends of the scroll bars and sizes the scroll box according to the visible content of the window."),
      )
      .child(div().absolute().left(42).top(81).child(checkbox("ap-options-collapse", "", { on: rolls, disabled: !active, onClick: () => setShared("sosumi.options.collapse", !rolls) })))
      .child(charcoal(div()).absolute().left(58).top(79).whitespace_nowrap().child("Double-click title bar to collapse windows"));
  }

  sound(active) {
    const track = shared("sosumi.sound.track") === "Platinum Sounds" ? 1 : 0;
    const off = shared("sosumi.sound.off") ?? {};
    let pane = div()
      .relative()
      .flex_1()
      .min_w(0)
      .bg(C.g1)
      .text_color(active ? C.black : BEHIND.text)
      .child(charcoal(div()).absolute().left(45).top(20).whitespace_nowrap().child("Sound track:"))
      .child(
        div()
          .absolute()
          .left(127)
          .top(18)
          .child(popupButton("ap-sound-track", { width: 170, items: SOUND_TRACKS.map((label, i) => ({ label, act: { shared: ["sosumi.sound.track", i ? label : null] } })), at: track, behind: !active })),
      )
      .child(geneva(div()).absolute().left(45).top(55).whitespace_nowrap().text_color(track && active ? C.black : C.g7).child("Play sound effects for:"));
    SOUND_KINDS.forEach((k, i) => {
      const y = [77, 101, 124, 147][i];
      pane = pane
        .child(div().absolute().left(45).top(y).child(checkbox(`ap-sound-${k.key}`, "", { on: off[k.key] !== true, disabled: !track || !active, onClick: () => setShared("sosumi.sound.off", { ...off, [k.key]: off[k.key] !== true }) })))
        .child(geneva(div()).absolute().left(62).top(y).whitespace_nowrap().text_color(track && active ? C.black : C.g7).child(k.label));
    });
    return pane;
  }

  // The Fonts tab. Large System Font, "for menus and headings": Mac OS 9's seven, and all that the mod
  // draws in Charcoal is drawn in the one chosen (kit.js: largeFont). Small System Font, "for explanatory
  // text and labels": Geneva, the one choice there was. Views Font, "for lists and icons", and its size:
  // what a Finder list's rows and an icon's name are in (kit.js: viewsFont).
  //
  // Measured from the tab in Mac OS 9.0.4 (reference/appearance/tab-fonts.png): the three pop-ups 160 px
  // wide, 165 px in and 18, 64 and 110 down the pane; each one's name ending four px before it and its
  // line of small print under it; "Size:" and the size to the right of Views Font.
  //
  // Not as it was: the size is a pop-up of the sizes the font has (Mac OS 9's was a field with little
  // arrows, 9 to 24); "Smooth all fonts on screen" is left out, since nothing here is smoothed.
  fonts(active) {
    const large = largeFont();
    const v = viewsFont();
    const names = Object.keys(VIEW_FONTS);
    const near = (font) => (VIEW_FONTS[font].includes(v.size) ? v.size : VIEW_FONTS[font].reduce((a, b) => (Math.abs(b - v.size) < Math.abs(a - v.size) ? b : a)));
    const rows = [
      { name: "Large System Font:", about: "for menus and headings", items: LARGE_FONTS.map((f) => ({ label: f, act: { run: [`sosumi.font-large-${f}`] } })), at: LARGE_FONTS.indexOf(large) },
      { name: "Small System Font:", about: "for explanatory text and labels", items: [{ label: "Geneva", act: {} }], at: 0 },
      { name: "Views Font:", about: "for lists and icons", items: names.map((f) => ({ label: f, act: { shared: ["sosumi.font.views", { font: f, size: near(f) }] } })), at: names.indexOf(v.font) },
    ];
    let pane = div().relative().flex_1().min_w(0).bg(C.g1).text_color(active ? C.black : BEHIND.text);
    rows.forEach((r, i) => {
      const y = 18 + i * 46;
      pane = pane
        .child(charcoal(div()).absolute().left(0).top(y + 2).w(161).flex().justify_end().whitespace_nowrap().child(r.name))
        .child(div().absolute().left(165).top(y).child(popupButton(`ap-font-${i}`, { width: 160, items: r.items, at: r.at, behind: !active })))
        .child(geneva(div()).absolute().left(166).top(y + 21).whitespace_nowrap().child(r.about));
    });
    const sizes = VIEW_FONTS[v.font];
    return pane
      .child(charcoal(div()).absolute().left(337).top(112).whitespace_nowrap().child("Size:"))
      .child(div().absolute().left(373).top(110).child(popupButton("ap-font-size", { width: 60, menuWidth: 60, items: sizes.map((s) => ({ label: String(s), act: { shared: ["sosumi.font.views", { font: v.font, size: s }] } })), at: sizes.indexOf(v.size), behind: !active })));
  }

  // The Appearance tab. Appearance: Herdr's layouts, of which this is one (Mac OS 9 called its own "Apple
  // sosumi"). Highlight Color: for selected text. Variation: for menus and controls. (kit.js has the
  // colours and what follows them.)
  appearance(active) {
    const mac = appWindow()?.platform === "macos";
    const current = shared("layout");
    const names = layouts();
    const looks = names.map((n) => ({ label: n === "sosumi" ? "Apple platinum" : (LAYOUT_NAMES[n] ?? n), act: { run: ["layout.switch", { name: n }] } }));
    const h = highlight();
    const v = variation();
    const highlights = HIGHLIGHTS.map((c) => ({ label: c.label, swatch: c.color, act: { run: [`sosumi.highlight-${c.key}`] } }));
    // A colour of one's own is chosen with the Mac's colour picker, or on Linux with whatever the desktop
    // has for it (menubar.js: pickHighlight); its swatch is the colour chosen now.
    if (mac || appWindow()?.platform === "linux") highlights.push({ label: "Other\u2026", swatch: h.color, act: { run: ["sosumi.highlight-other"] } });
    const variations = VARIATIONS.map((c) => ({ label: c.label, swatch: c.color, act: { run: [`sosumi.variation-${c.key}`] } }));
    const rows = [
      { name: "Appearance:", about: "for the overall look of menus, icons, windows, and controls", items: looks, at: names.indexOf(current) },
      {
        name: "Highlight Color:",
        about: "for selected text",
        items: highlights,
        at: h.key === "other" ? (mac ? HIGHLIGHTS.length : -1) : HIGHLIGHTS.findIndex((c) => c.key === h.key),
        shown: h.key === "other" ? { label: "Other\u2026", swatch: h.color } : undefined,
      },
      { name: "Variation:", about: "for menus and controls", items: variations, at: VARIATIONS.findIndex((c) => c.key === v.key) },
    ];
    let pane = div().relative().flex_1().min_w(0).bg(C.g1).text_color(active ? C.black : BEHIND.text);
    this.popups = [];
    rows.forEach((r, i) => {
      const y = ROWS.top + i * ROWS.pitch;
      const popup = { width: ROWS.width, items: r.items, at: r.at, shown: r.shown, behind: !active };
      this.popups[i] = popup;
      pane = pane
        .child(charcoal(div()).absolute().left(0).top(y + 2).w(ROWS.left - 5).flex().justify_end().whitespace_nowrap().child(r.name))
        .child(div().absolute().left(ROWS.left).top(y).child(popupButton(`ap-popup-${i}`, popup)))
        .child(geneva(div()).absolute().left(ROWS.left + 1).top(y + 21).whitespace_nowrap().child(r.about));
    });
    return pane;
  }

  // The little screen, in a monitor's frame: the pattern, and over it the placed picture if there is one.
  // A tile is shown at its real size, as Mac OS 9 showed a pattern, and starts where Mac OS 9 started it:
  // four px above the little screen's top, at its left edge (measured: in reference/desktop-mac-os-default-2x.png
  // the little screen agrees with the tile laid so on every px but the six in its two rounded bottom corners).
  screen(pattern) {
    const over = S.picture ?? pattern?.path;
    const t = over ? null : pattern?.tile;
    let ground = div().absolute().left(1).top(5).w(189).h(136).overflow_hidden().bg(pattern?.color ?? t?.field ?? C.desktop);
    if (t) for (let y = -4; y < 136; y += t.size) for (let x = 0; x < 189; x += t.size) ground = ground.child(tile(t, x, y));
    return div()
      .absolute()
      .left(25)
      .top(20)
      .w(191)
      .h(142)
      .child(ground)
      .when(Boolean(over), (el) => el.child(image(thumbOf(over)).absolute().left(1).top(5).w(189).h(136)))
      .child(icon("preview-well", 191, 142).absolute().left(0).top(0));
  }

  // A line under the little screen: what it is in bold, then its name.
  named(what, name, top) {
    return div().absolute().left(24).top(top).flex().child(bold(what)).child(geneva(div()).absolute().left(54).top(0).w(140).truncate().child(name));
  }

  desktop(active) {
    const at = S.patterns.findIndex((p) => p.id === S.chosen);
    const names = list.render(
      S.patterns.map((p) => p.name),
      at,
      (i) => {
        S.chosen = S.patterns[i].id;
      },
    );
    // The button under "Picture:" places a picture, or once one is placed, removes it. (On a Mac by its own
    // file dialog and sips; elsewhere by the system's file box and ImageMagick: place.)
    const placing = true;
    let pane = div()
      .relative()
      .flex_1()
      .min_w(0)
      .bg(C.g1)
      // Behind another window the names are gray and the buttons flat, as ones that cannot be pressed are.
      .text_color(active ? C.black : BEHIND.text)
      .child(this.screen(S.patterns[at]))
      .child(this.named("Pattern:", S.patterns[at]?.name ?? "", 167))
      .child(charcoal(div()).absolute().left(239).top(15).child("Patterns:"))
      .child(div().absolute().left(238).top(32).child(names))
      .child(
        div()
          .absolute()
          .left(365)
          .top(245)
          .child(
            pushButton("ap-set", "Set Desktop", {
              disabled: (S.chosen === S.set.pattern && S.picture === S.set.picture) || !active,
              onClick: (_e, cx) => {
                this.setDesktop();
                cx.notify();
              },
            }),
          ),
      );
    if (placing)
      pane = pane
        .child(this.named("Picture:", S.picture ? nameOf(S.picture) : "None", 196))
        .child(charcoal(div()).absolute().left(239).top(166).child("Picture:"))
        .child(
          div()
            .absolute()
            .left(238)
            .top(186)
            .child(
              S.picture
                ? pushButton("ap-remove", "Remove Picture", {
                    width: 194,
                    disabled: !active,
                    onClick: (_e, cx) => {
                      S.picture = null;
                      cx.notify();
                    },
                  })
                : pushButton("ap-place", "Place Picture…", {
                    width: 194,
                    disabled: !active,
                    onClick: (_e, cx) => {
                      cx.spawn(async (cx) => {
                        await this.ask();
                        this.changed(cx);
                      });
                    },
                  }),
            ),
        );
    return pane;
  }

  render() {
    // Drawn in front or behind with the rest of Herdr, as its main window is.
    // In front only as the front window of all (wm.js), and only while Herdr itself is in front.
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const P = windowColors(active);
    const collapsed = shared(key(this.name, "collapsed")) === true;
    const roll = () => setShared(key(this.name, "collapsed"), !collapsed);
    shared(key(this.name, "changed")); // read so that changed() draws this again
    S.used = Date.now();
    this.spot = shared(key(this.name, "at")) ?? null; // where the window is, for a pop-up menu brought up by command
    // The desktop may have been set from elsewhere (another copy of this panel, the file itself).
    const now = shown();
    const stamp = stampOf(now);
    if (stamp !== S.seen) {
      S.seen = stamp;
      // Our own Set Desktop arrives as two changes: between them the desktop shows neither what it did nor
      // what was asked for, and the panel waits.
      const waiting = S.sent && stamp !== S.sent.stamp && Date.now() < S.sent.until;
      if (!waiting) {
        S.sent = null;
        S.set = now;
        S.chosen = now.pattern;
        S.picture = now.picture;
        S.reveal = true;
      }
    }
    if (S.reveal && S.patterns.length) {
      list.count = S.patterns.length;
      list.reveal(S.patterns.findIndex((p) => p.id === S.chosen));
      S.reveal = false;
    }
    const bar = floatHandle(
      frameTop({
        id: "ap",
        title: this.title,
        active,
        shaded: collapsed,
        onClose: () => {
          setShared(key(this.name, "hidden"), true);
          closeOverlay(this.id);
        },
        onCollapse: roll,
        onDouble: roll,
      }),
      this.name,
    );
    let win = v_flex()
      .id("ap-window")
      .w(WIDTH + FRAME)
      .child(bar);
    if (!collapsed) {
      // The tab chosen, by its name ("sosumi.appearance.pane"; before there were three it was kept by number,
      // "…tab": 0 was Appearance).
      const kept = shared(key(this.name, "pane")) ?? (shared(key(this.name, "tab")) === 0 ? "Appearance" : FIRST);
      const at = Math.max(0, TABS.indexOf(kept));
      const wide = (label) => 12 + textWidth(label) + 11;
      const tab = { x: 4 + TABS.slice(0, at).reduce((n, label) => n + wide(label), 0), w: wide(TABS[at]) };
      const inside = v_flex()
        .id("ap-inside")
        .flex_1()
        .min_w(0)
        .child(this.tabs(at, active))
        .child(this.paneTop(tab, active))
        .child(div().flex().h(274).flex_none().child(cell(1, active ? C.g3 : C.g1)).child(cell(1, active ? C.white : C.g1)).child(TABS[at] === "Themes" ? this.themes(active) : TABS[at] === "Appearance" ? this.appearance(active) : TABS[at] === "Fonts" ? this.fonts(active) : TABS[at] === "Sound" ? this.sound(active) : TABS[at] === "Options" ? this.options(active) : this.desktop(active)).child(cell(1, active ? C.g4 : C.g1)).child(cell(1, active ? C.g6 : C.g1)))
        .child(line(cell(1, active ? C.g3 : C.g1), cell(1, C.g1), rest(active ? C.g4 : C.g1), cell(1, active ? C.g6 : C.g1)))
        .child(line(cell(1, C.g2), rest(active ? C.g6 : C.g2)))
        // A picture file dropped anywhere on the window is placed, as Place Picture... would.
        .on_drop((e, cx) => {
          const paths = e.paths ?? [];
          if (!paths.length) return;
          cx.spawn(async (cx) => {
            await this.place(paths);
            this.changed(cx);
          });
        });
      win = win.child(div().flex().w_full().child(frameLeft(P)).child(inside).child(frameRight(P))).child(frameBottom(P));
    }
    return (
      list
        .follow(win)
        .on_size_change((s) => noteFloat(this.name, s))
        // Only the title bar moves the window: a press anywhere else stays here, so Herdr does not drag it itself.
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    );
  }
}
