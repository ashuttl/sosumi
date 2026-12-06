// Sosumi's drawing kit: the Mac OS 8/9 grays, bevels, window widgets,
// title bars, and the helpers that open menus, shared by every role.
//
// Pixels: everything is drawn in whole layout px at zoom 1, and the pixel
// fonts are used only at their native sizes (Charcoal 12, Geneva 10), so the
// look is crisp where one px is a whole number of the display's pixels and
// soft in between ("whole pixels", below, keeps lines and drawings made of
// lines whole there too).

import { div, svg, image } from "gpui-kit";
import { ART } from "./icon-sizes.js";
import { h_flex, v_flex } from "gpui-base";
import { exec, openOverlay, closeOverlay, run, shared, setShared, keys, layout, settings, spaces, panes, appHome, readTextFile, writeTextFile, window as appWindow, checking } from "herdr";
import { PATTERN_TILES, PATTERN_SOLIDS } from "./desktop-patterns.js";
import { CHARCOAL_WIDTHS, GENEVA10_WIDTHS, NOTE_FONT_WIDTHS } from "./metrics.js";
import { SYSTEM_FONT_WIDTHS } from "./system-fonts.js";
import { PLATINUM } from "./sounds.js";
import { openFinderWindow } from "./finderwin.js";
import { trashTab, trashPane } from "./trash.js";

export const C = {
  white: "#ffffff",
  g1: "#eeeeee",
  g2: "#dddddd",
  g3: "#cccccc",
  g4: "#bbbbbb",
  g5: "#aaaaaa",
  g6: "#999999",
  g7: "#777777",
  g8: "#555555",
  g9: "#333333",
  black: "#000000",
  selectText: "#ffffff",
  disabled: "#888888",
  desktop: "#63639c", // Mac OS 9's default desktop
  label: "#d0d0e1", // behind an icon's name
  working: "#f5821f",
  blocked: "#dd0806",
  done: "#0000d4",
};

// ---- the Appearance control panel's colours
//
// Two of them, as in Mac OS 9 (appearance.js has the controls). The Variation
// is "for menus and controls": the colour of a chosen menu item, a scroll
// bar's thumb, a progress bar. The Highlight Color is "for selected text":
// what is selected in a list, on a note, in a terminal. Each is kept in a
// shared value ("sosumi.variation", "sosumi.highlight": a key from these
// tables, or for a highlight colour of one's own, "#rrggbb"), and Herdr's own
// colours are made to follow by the layout's file (accentColors).
//
// Measured: every swatch, from the two pop-up menus in Mac OS 9 screenshots
// (reference/appearance-variation-menu-2x.png, appearance-highlight-menu-2x.png).
// A variation's swatch is its middle shade. Lavender's other shades are
// measured too (a chosen menu item is the swatch darker by 0x33, a scroll
// thumb also uses it lighter by 0x33 and 0x66); the other variations' shades
// are worked out from their swatches the same way, and are NOT measured.

export const VARIATIONS = [
  { key: "azul", label: "Azul", color: "#6786b7" },
  { key: "bondi", label: "Bondi", color: "#2f8f91" },
  { key: "copper", label: "Copper", color: "#cc6633" },
  { key: "crimson", label: "Crimson", color: "#cc3333" },
  { key: "emerald", label: "Emerald", color: "#339966" },
  { key: "french-blue", label: "French Blue", color: "#666699" },
  { key: "gold", label: "Gold", color: "#999900" },
  { key: "ivy", label: "Ivy", color: "#336633" },
  { key: "lavender", label: "Lavender", color: "#6666cc" },
  { key: "magenta", label: "Magenta", color: "#993399" },
  { key: "nutmeg", label: "Nutmeg", color: "#996633" },
  { key: "pistachio", label: "Pistachio", color: "#b5e041" },
  { key: "plum", label: "Plum", color: "#996699" },
  { key: "poppy", label: "Poppy", color: "#f36f19" },
  { key: "rose", label: "Rose", color: "#996666" },
  { key: "sapphire", label: "Sapphire", color: "#3366ff" },
  { key: "silver", label: "Silver", color: "#777777" },
  { key: "sunny", label: "Sunny", color: "#e6c144" },
  { key: "teal", label: "Teal", color: "#477979" },
  { key: "turquoise", label: "Turquoise", color: "#0099cc" },
  { key: "bw", label: "Black & White", color: "#000000" },
];
export const HIGHLIGHTS = [
  { key: "azul", label: "Azul", color: "#99ccff" },
  { key: "bondi", label: "Bondi", color: "#99ffff" },
  { key: "green", label: "Green", color: "#ccff66" },
  { key: "plum", label: "Plum", color: "#ffccff" },
  { key: "poppy", label: "Poppy", color: "#ffcc66" },
  { key: "purple", label: "Purple", color: "#ccccff" },
  { key: "teal", label: "Teal", color: "#ccffff" },
  { key: "yellow", label: "Yellow", color: "#ffff99" },
  { key: "gray", label: "Gray", color: "#cccccc" },
];

/** `color`, each part lighter (or darker) by `by`. */
export function shade(color, by) {
  return `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(color.slice(i, i + 2), 16) + by)).toString(16).padStart(2, "0")).join("")}`;
}

/** The variation with this key (Lavender for one that is not there), with its darker shade. */
export function variationOf(key) {
  const v = VARIATIONS.find((it) => it.key === key) ?? VARIATIONS.find((it) => it.key === "lavender");
  // darker: the right bevel of a chosen menu item. Lavender's is measured (menu.js); the others' are worked out, and NOT measured.
  const dark = shade(v.color, -0x33);
  return { ...v, dark, darker: v.key === "lavender" ? "#000088" : shade(dark, -0x33) };
}
/** The highlight colour with this key, or for "#rrggbb" that colour ("Other..."); Purple for one that is not there. */
export function highlightOf(key) {
  if (typeof key === "string" && /^#[0-9a-f]{6}$/i.test(key)) return { key: "other", label: "Other\u2026", color: key.toLowerCase() };
  return HIGHLIGHTS.find((it) => it.key === key) ?? HIGHLIGHTS.find((it) => it.key === "purple");
}
/** The variation and the highlight colour chosen now. Call from render. */
export const variation = () => variationOf(shared("sosumi.variation"));
export const highlight = () => highlightOf(shared("sosumi.highlight"));

// The colours that follow them, read as they are drawn with.
Object.defineProperties(C, {
  select: { get: () => variation().dark, enumerable: true }, // a chosen menu item
  selectDark: { get: () => variation().darker, enumerable: true }, // the bevel at its right
  hiliteDark: { get: () => variation().color, enumerable: true }, // a progress bar
  hilite: { get: () => highlight().color, enumerable: true }, // what is selected in a list
});

/**
 * Herdr's own colours for a variation and a highlight colour, as the layout's
 * "colors" (which override the theme's): the selection in a terminal and a
 * text field, and the accent Herdr draws its own controls in. On the dark
 * terminal the highlight colour is deepened, since the text selected there
 * is light. Nothing (the theme's own) for Lavender and Purple.
 */
export function accentColors(theme, v, h) {
  if (v.key === "lavender" && h.key === "purple") return undefined;
  const deep = `#${[1, 3, 5].map((i) => Math.round(parseInt(h.color.slice(i, i + 2), 16) * 0.4).toString(16).padStart(2, "0")).join("")}`;
  return { selection: theme === "sosumi-dark" ? deep : h.color, selected: h.color, accent: v.dark, solid: v.dark, ring: v.dark };
}

/** What each layout is called. In the Appearance control panel this one goes by Mac OS 9's name for its own look. */
export const LAYOUT_NAMES = { main: "Herdr", terminals: "Terminals", win98: "Herdr 98", sosumi: "Sosumi" };

export const CHARCOAL = "Charcoal Pixel 12";
export const GENEVA = "Geneva Pixel 10";
// Geneva 10 slanted as QuickDraw slanted it, for an alias's name (tools/bake_pixel_font.py --italic).
export const GENEVA_ITALIC = "Geneva Pixel 10 Italic";
export const ASSETS = "mods/sosumi";

// ---- desktop patterns that are a tile
//
// Mac OS 9 covered the desktop with a pattern: a small tile repeated from the
// screen's top left corner. Herdr paints one colour or one picture behind a
// layout and repeats nothing, so the desktop's blocks draw the tiles
// themselves (desk.js), over the layout's background, which is the tile's
// field colour. The Appearance control panel lists them (appearance.js) and
// keeps the chosen pattern in a shared value.
//
// Mac OS Default is the desktop Mac OS 9 came with, and so the one this
// layout comes with: until a pattern has been set (nothing is kept in the
// shared value), the pattern is taken to be that one, and a layout whose
// background is its field colour shows it. Its tile is read pixel
// for pixel from a capture of that desktop (reference/desktop-mac-os-default-2x.png,
// by tools/desktop_pattern.py): every copy of the tile on that desktop agrees.
//
// Herdr softens the outer edge of a picture it scales, which showed as a dark
// hairline where two tiles met. So a tile's art is the tile and one px more
// all round (TILE_MARGIN, as the tool writes it), and tile() shows it through
// a window of the tile's own size, which cuts the soft edge off.
//
// The rest of Mac OS 9's patterns that are pictures (Bossanova, Bubbles, Candy Bar, Diagonals, Peanuts, Rio,
// Ripple, Waves: twenty-four) are read straight out of its Appearance control panel's file, where each is a
// 128 px tile under its name (desktop-patterns.js, written by tools/desktop_ppat.py, which says why they
// are PNGs of six px to one where Mac OS Default's is an SVG). Mac OS Default read
// that way, from the System file, is the tile read from the capture, px for px.
export const TILES = [
  { name: "Mac OS Default", id: "tile:Mac OS Default", art: `${ASSETS}/desktop-patterns/Mac OS Default.svg`, size: 128, field: "#63639c" },
  ...PATTERN_TILES.map((t) => ({ name: t.name, id: `tile:${t.name}`, art: `${ASSETS}/desktop-patterns/${t.name}.png`, size: t.size, field: t.field })),
];
export const tileOf = (id) => TILES.find((t) => t.id === id) ?? null;
const TILE_MARGIN = 1;

/** One tile of pattern `t`, its top left at (x, y) in the element it is put in. */
export function tile(t, x, y) {
  const whole = t.size + 2 * TILE_MARGIN;
  return div().absolute().left(x).top(y).w(t.size).h(t.size).overflow_hidden().child(image(t.art).absolute().left(-TILE_MARGIN).top(-TILE_MARGIN).w(whole).h(whole));
}
/**
 * What one of Mac OS 9's themes (themes.js) comes to here: its Variation and Highlight Color as this mod
 * has them (a highlight that is none of the nine named ones is a colour of its own, as "Other…" makes), the
 * desktop's pattern as the Appearance control panel keeps it (a tile's id, a colour, or a picture's path:
 * a theme with a desktop picture shows the picture), and the layout's background for that.
 */
export function themeParts(t) {
  const v = VARIATIONS.find((x) => x.label === t.variation) ?? variationOf("lavender");
  const h = HIGHLIGHTS.find((x) => x.color === t.highlight) ?? highlightOf(t.highlight);
  const solid = PATTERN_SOLIDS.find(([name]) => name === t.pattern)?.[1];
  const pattern = t.picture ? `${ASSETS}/desktop-pictures/${t.picture}.jpg` : tileOf(`tile:${t.pattern}`) ? `tile:${t.pattern}` : (solid ?? C.desktop);
  return { variation: v, highlight: h, font: LARGE_FONTS.includes(t.font) ? t.font : "Charcoal", pattern, background: t.picture ? { image: pattern, fit: "cover" } : (tileOf(pattern)?.field ?? pattern) };
}
export const PATTERN = "sosumi.appearance.pattern"; // the shared value: the pattern Set Desktop set
export const DEFAULT_PATTERN = "tile:Mac OS Default"; // what it is taken to be until one is set

/**
 * The tile the desktop is covered with, or null: the pattern that was set,
 * if it is a tile and the layout's background is still that tile's field
 * (a picture placed over the pattern, or a desktop set some other way,
 * covers it). Call from render.
 */
export function desktopTile() {
  const t = tileOf(shared(PATTERN) ?? DEFAULT_PATTERN);
  const bg = layout()?.background;
  return t && typeof bg === "string" && bg.toLowerCase() === t.field ? t : null;
}

// What is hidden at the top of this computer's disk, for a disk's window and the Save box: a shell script
// that writes a line for each name there, "<flags in hex><tab><name>", where flags & 0x8000 means hidden.
// On a Mac those are the file's own flags, and 0x8000 is the Finder's "hidden" (bin, cores, dev, etc,
// private, usr and the like). Linux marks nothing, so there it is by rule, to leave what a person keeps
// things in or goes looking in (etc, home, mnt, opt, usr; nix where there is one): hidden are a link to
// somewhere else (bin, lib and sbin, which are usr's), what this person may not open (boot, root), what is
// not on a disk at all (dev, proc, run, sys, tmp), and lost+found, srv, swap and var. Ours: no Finder
// ever said.
export const TOP_HIDDEN = `cd / || exit 0
case "$(uname)" in
  Darwin) stat -f '%Xf%t%N' -- * 2>/dev/null ;;
  Linux)
    for f in *; do
      h=0
      if [ -L "$f" ] || [ ! -r "$f" ] || { [ -d "$f" ] && [ ! -x "$f" ]; }; then h=8000; fi
      case "$(stat -f -c %T -- "$f" 2>/dev/null)" in tmpfs|proc|sysfs|devtmpfs|ramfs|msdos|vfat) h=8000 ;; esac
      case "$f" in boot|efi|lost+found|srv|swap|var) h=8000 ;; esac
      printf '%s\\t%s\\n' "$h" "$f"
    done ;;
esac
exit 0`;

/** The system Herdr is running on: "macos", "linux" or "windows". (Taken for a Mac where Herdr does not say.) */
export const platform = () => appWindow()?.platform ?? "macos";

/**
 * A key as the mod's windows know it. Off the Mac the Control key stands for Command, as it does in
 * Herdr's own keys there: the key Linux calls Super belongs to the desktop (Hyprland closes the whole
 * window on Super-W), so "ctrl-w" is given as "cmd-w" (Andrew, 26 Nov 2026: no way to close a document).
 */
export const keyOf = (e) => {
  const k = e?.keystroke ?? "";
  return platform() === "macos" || /(^|-)cmd-/.test(k) ? k : k.replace(/(^|-)ctrl-/, "$1cmd-");
};

// The alert sound, where a command has nothing to do: Sosumi itself, which a Mac still has. Elsewhere the
// desktop's own bell is asked for (the freedesktop sound theme's, by whichever player is there); where
// there is none, nothing sounds. Not if Herdr's alert sounds are off (the Control Strip's Sound module).
const BELL = 'canberra-gtk-play -i bell 2>/dev/null || for p in pw-play paplay; do command -v $p >/dev/null 2>&1 && exec $p /usr/share/sounds/freedesktop/stereo/bell.oga; done';
export function alertSound() {
  if (settings()?.sounds?.enabled === false) return;
  if (platform() === "macos") void exec("afplay", ["/System/Library/Sounds/Sosumi.aiff"], { timeout: 5000 }).catch(() => {});
  else if (platform() === "linux") void exec("sh", ["-c", BELL], { timeout: 5000 }).catch(() => {});
}

// The sound track (the Appearance control panel's Sound tab, appearance.js): Mac OS 9's Platinum Sounds,
// which sounded as menus opened, windows opened and shut, and controls were pressed. Its sounds are the
// file's own (sounds/platinum/, by tools/sounds_art.py), each under the Appearance Manager's four-letter
// name for what it sounds at (sounds.js). None is the sound track until Platinum Sounds is chosen
// ("sosumi.sound.track"), as on a new Mac, and each of its four kinds can be turned off
// ("sosumi.sound.off": { menus: true, ... }), as the tab's four check boxes did.
//
// What sounds here, of the sixty-odd:
// - Menus: one opening ("mnuo"), the pointer coming onto an item ("mnui"), an item chosen ("mnus"), a menu
//   put away with nothing chosen ("mnuc").
// - Windows: one opened from a menu ("wopn"); a close box pressed and let go ("wclp", "wclr") and the
//   window closing ("wcls"); a zoom box ("wzmi"); a collapse box, rolling up and down ("wcol", "wexp"); a
//   window, a note or a palette taken hold of to be moved or sized, and let go ("wmov", "wmvr": the parts
//   of the dragging sound the file calls "moving" and "release").
// - Controls: a push button, a check box, a radio button and a tab pressed and let go ("btnp", "btnr";
//   "chkp", "chkr"; "radp", "radr"; "tabp", "tabr"); a pop-up menu button ("popp"); a scroll bar's arrow
//   pressed ("sbap"); a list's triangle ("dscp").
// - Finder: an icon or a row chosen ("fsel"), a thing let go on a folder and moved there ("dtdr"), the
//   Trash emptied ("ftrs").
// Each is played by a program of the system's (afplay on a Mac; pw-play, paplay or aplay on Linux),
// started for the one sound, so it comes a moment late; the tick of a menu's items is held to one in 70 ms.
// Not here: the sounds that went on for as long as something was dragged or scrolled (each is sounded
// once, at the start), the pointer coming onto and off a control held down, a disk coming and going, a
// program starting. Not if Herdr's alert sounds are off (the Control Strip's Sound module).
export const SOUND_TRACKS = ["None", "Platinum Sounds"];
export const SOUND_KINDS = [
  { key: "menus", label: "Menus (opening menus, choosing items)" },
  { key: "windows", label: "Windows (dragging and resizing)" },
  { key: "controls", label: "Controls (buttons, checkboxes, arrows, scrolling controls)" },
  { key: "finder", label: "Finder (clicking, dragging and dropping, etc.)" },
];
const kindOf = (code) => (code.startsWith("mnu") ? "menus" : code.startsWith("w") ? "windows" : code.startsWith("f") || code.startsWith("dsk") ? "finder" : "controls");
const PLAY = 'for p in pw-play paplay aplay; do command -v $p >/dev/null 2>&1 && exec $p "$1"; done';
/** Sounds the sound track's sound for `code`, if there is a sound track and that kind of sound is on. */
export function effect(code) {
  const number = PLATINUM[code];
  if (!number || checking() || shared("sosumi.sound.track") !== "Platinum Sounds" || settings()?.sounds?.enabled === false) return;
  if (shared("sosumi.sound.off")?.[kindOf(code)] === true) return;
  const file = `${appHome()}/${ASSETS}/sounds/platinum/${number}.wav`;
  if (platform() === "macos") void exec("afplay", [file], { timeout: 10000 }).catch(() => {});
  else if (platform() === "linux") void exec("sh", ["-c", PLAY, "sh", file], { timeout: 10000 }).catch(() => {});
}

/** Herdr's zoom. Sizes here are in the units it multiplies; places Herdr reports and takes (a pointer, an element's bounds, where an overlay goes) are in real pixels. */
export const zoom = () => Number(settings()?.zoom) || 1;

// ---- whole pixels
//
// Herdr draws every length as a whole number of the display's pixels, and
// rounds each for itself. At a zoom where one px here is not a whole number
// of them (1.7: 3.4 each), parts therefore do not add up to their whole: a
// 6 px edge is 20 pixels across, and its four 1 px lines and 2 px of face are
// 3 + 3 + 7 + 3 + 3 = 19, so a pixel of whatever is behind shows beside it
// (the desktop's blue down the inside of the window's edge, and under its
// title bar). So wherever parts must fill a room that is sized as a whole
// (a block of the layout, a row beside a picture), the lines keep their
// size and one part, the face between them, takes what is left: by flex
// where it stands alone, and by spare() where something drawn elsewhere must
// come out the same width (the corners, which are in other blocks than the
// edges they turn into).
// The display's pixels to one of Herdr's at zoom 1: 2 on a Retina display, 1 on most others, and whatever a
// Linux desktop is set to scale by (1.5, say). Herdr does not tell a mod, so main.js's copy of the menu bar
// asks the system once at start (findDevice) and keeps the answer here, in the module, which every copy of
// the mod shares; until it has, and where nobody can be asked, it is taken to be 2 on a Mac and 1 elsewhere.
const DEVICE_KEY = "sosumi.device";
export function device() {
  const d = Number(shared(DEVICE_KEY));
  if (d >= 0.5 && d <= 4) return d;
  return platform() === "macos" ? 2 : 1;
}

// What to ask a Linux desktop for the scale of the display the window is on. Wayland has no one answer, so
// each compositor is asked in its own words, and says in JSON; X11 says by its dpi. The first line is who
// answered.
const FIND_DEVICE = `
if [ -n "$HYPRLAND_INSTANCE_SIGNATURE" ] && command -v hyprctl >/dev/null 2>&1; then echo hyprland; hyprctl monitors -j
elif [ -n "$SWAYSOCK" ] && command -v swaymsg >/dev/null 2>&1; then echo sway; swaymsg -r -t get_outputs
elif [ -n "$NIRI_SOCKET" ] && command -v niri >/dev/null 2>&1; then echo niri; niri msg -j focused-output
elif [ -z "$WAYLAND_DISPLAY" ] && command -v xrdb >/dev/null 2>&1; then echo x11; xrdb -query 2>/dev/null | awk '/^Xft.dpi:/ { print $2 / 96 }'
fi
`;

/** The scale in what FIND_DEVICE printed, or null. */
export function deviceFrom(text) {
  const at = String(text ?? "").indexOf("\n");
  if (at < 0) return null;
  const who = text.slice(0, at).trim();
  const rest = text.slice(at + 1).trim();
  try {
    if (who === "x11") return Number(rest) || null;
    const said = JSON.parse(rest);
    if (who === "niri") return Number(said?.logical?.scale) || null;
    // Hyprland and sway list every display: the one with the keyboard is taken for the window's.
    const list = Array.isArray(said) ? said : [];
    return Number((list.find((m) => m.focused) ?? list[0])?.scale) || null;
  } catch {
    return null;
  }
}

/** Asks the system how many of the display's pixels one of Herdr's is (see device), and keeps the answer. On a Mac nothing is asked. */
export async function findDevice() {
  if (platform() !== "linux") return;
  try {
    const r = await exec("sh", ["-c", FIND_DEVICE], { timeout: 5000 });
    const d = deviceFrom(r.stdout);
    if (d >= 0.5 && d <= 4 && d !== Number(shared(DEVICE_KEY))) setShared(DEVICE_KEY, d);
  } catch (e) {
    console.log(`sosumi: cannot ask for the display's scale: ${e}`);
  }
}

/** How many of the display's pixels one px here is now: Herdr's zoom times the display's own. */
export const perPx = () => zoom() * device();
// Herdr rounds a half down (measured on a 1x display: a 1 px line is one pixel at zoom 1.5 and two at 1.75),
// and draws nothing thinner than one pixel.
const whole = (n) => (n > 0 ? Math.max(1, Math.ceil(n * perPx() - 0.5 - 1e-6)) : 0);

/** A length that is exactly `n` of the display's pixels, whatever the zoom. */
export const pixels = (n) => n / perPx();

// Where the row `i` px down a drawing begins on the display, in its pixels: as a picture scaled without
// smoothing has it.
const edge = (i) => Math.floor(i * perPx() + 0.5);

/**
 * How tall to make row `i` (from 0) of a drawing that is made of one-px rows, one under another, with none
 * among them that stretches: the pixels that are that row's own on the display. Herdr draws a 1 px row a
 * whole number of pixels thick, each for itself, so at a size where one px is one and a half pixels ten
 * such rows are ten pixels tall beside a neighbour of fifteen; given these heights they are fifteen, two
 * and one by turns.
 */
export const rowTall = (i) => pixels(edge(i + 1) - edge(i));

/** What is left of `n` px for the part between `lines` one-px lines, as Herdr draws them: a room of n px less those lines, to the display's pixel. */
export const spare = (n, lines) => (whole(n) - lines * whole(1)) / perPx();

/**
 * How wide to say a thing `w` px wide that stands `at` px along, so that it ends where the next one, at
 * at + w, begins: a place and a width are each rounded for themselves, and things laid end to end by their
 * places would otherwise stand a pixel apart, or a pixel over one another.
 */
export const span = (at, w) => (whole(at + w) - whole(at)) / perPx();

// ---- text

// The Appearance control panel's Fonts tab (appearance.js) chooses two of the mod's fonts, as Mac OS 9's did.
//
// The large system font, "for menus and headings": Charcoal unless another of Mac OS 9's seven is chosen
// ("sosumi.font.large"). Each is a pixel font of 12 px in fonts/ with its widths in system-fonts.js
// (tools/system_fonts.py says where they come from and how near Mac OS 9's own drawing each is). All that
// is drawn by charcoal() and measured by textWidth() follows it: menus, titles, tabs, buttons.
//
// The views font, "for lists and icons": Geneva 10 unless another is chosen ("sosumi.font.views": { font,
// size }), of the fonts and sizes there are pixel fonts for (the ones a note can be written in), up to 12
// px, which is what a list's row has room for. views() and viewsWidth() are for a Finder list's rows and
// an icon's name.
export const LARGE_FONTS = ["Charcoal", "Chicago", "Capitals", "Gadget", "Sand", "Techno", "Textile"];
/** The large system font chosen: one of LARGE_FONTS. */
export function largeFont() {
  const name = shared("sosumi.font.large");
  return LARGE_FONTS.includes(name) ? name : "Charcoal";
}
/** That font's name as Herdr knows it. */
export const largeFamily = () => `${largeFont()} Pixel 12`;
export const VIEW_SIZES = [9, 10, 12];
const VIEW_LINES = { 9: 12, 10: 13, 12: 16 };
/** The fonts a view can be in, each with the sizes it has: { Geneva: [9, 10, 12], ... }. */
export const VIEW_FONTS = Object.fromEntries(
  [...new Set(Object.keys(NOTE_FONT_WIDTHS).map((k) => k.replace(/ \d+$/, "")))]
    .map((font) => [font, VIEW_SIZES.filter((s) => NOTE_FONT_WIDTHS[`${font} ${s}`] !== undefined)])
    .filter(([, sizes]) => sizes.length),
);
/** The views font chosen: { font, size }. */
export function viewsFont() {
  const v = shared("sosumi.font.views");
  return v && VIEW_FONTS[v.font]?.includes(v.size) ? { font: v.font, size: v.size } : { font: "Geneva", size: 10 };
}

/** Menu, title and button text: the large system font (Charcoal 12, until another is chosen) on a 16 px line. */
export function charcoal(el) {
  return el.font_family(largeFamily()).text_size(12).line_height("16px");
}

/** A Finder list's rows and an icon's name: the views font (Geneva 10, until another is chosen). */
export function views(el) {
  const v = viewsFont();
  return el.font_family(`${v.font} Pixel ${v.size}`).text_size(v.size).line_height(`${VIEW_LINES[v.size]}px`);
}

/** How wide a string is in the views font, in px. */
export function viewsWidth(text) {
  const v = viewsFont();
  const widths = NOTE_FONT_WIDTHS[`${v.font} ${v.size}`];
  if (typeof widths === "number") return widths * String(text ?? "").length;
  let w = 0;
  for (const ch of String(text ?? "")) w += widths[ch] ?? 6;
  return w;
}

/** Icon labels and small print: Geneva 10 on a 13 px line. */
export function geneva(el) {
  return el.font_family(GENEVA).text_size(10).line_height("13px");
}

/** How wide a string is in the large system font, in px (from the font's own advances). */
export function textWidth(text) {
  const widths = SYSTEM_FONT_WIDTHS[largeFont()] ?? CHARCOAL_WIDTHS;
  let w = 0;
  for (const ch of String(text ?? "")) w += widths[ch] ?? 8;
  return w;
}

// ---- bevels and controls

/** `content` with a one-pixel edge: `tl` along the top and left, `br` along the bottom and right. */
export function bevel(tl, br, content) {
  return div()
    .flex()
    .flex_col()
    .border_r(1)
    .border_b(1)
    .border_color(br)
    .child(div().flex().flex_col().flex_1().min_w(0).min_h(0).border_t(1).border_l(1).border_color(tl).child(content));
}

// The Appearance control panel's Options tab (appearance.js): Mac OS 9's two.
/** Smart Scrolling: both of a scroll bar's arrows at its foot, and its thumb as long as the share of the whole that shows. Off: an arrow at each end and a square thumb, as before Mac OS 8.5. */
export const smartScrolling = () => shared("sosumi.options.smart") !== false;
/** Double-click title bar to collapse windows. (On unless turned off: Mac OS 9 came with it off, but these windows rolled up that way before there was a setting.) */
export const doubleCollapses = () => shared("sosumi.options.collapse") !== false;

/** A press on a control inside a draggable bar belongs to the control. */
export function own(el) {
  return el.on_mouse_down("left", (_e, cx) => cx.stop_propagation());
}

// ---- window parts, to Mac OS 9's pixels
//
// Measured from Mac OS 9 screenshots. A window is W px wide plus one column
// of shadow on its right, and from the top reads:
//   row 0        the black outline
//   row 1        a white highlight
//   rows 2-19    the title bar's face: boxes on rows 4-16, stripes on 4-15,
//                the title's 16 px line from row 3
//   rows 20-21   shade, then the inner outline, over the body
// Its sides, from outside in: outline, highlight, two of face, shade,
// outline. The shadow is one dark line down the right and along the bottom,
// starting two px in. The boxes are Mac OS 9's own bitmaps (icons/box-*.svg).

// What takes up the rounding (above), so that every window's edges are as thick as the main window's, whose
// are blocks of the layout: the title bar's face (18 px of its 22), the gray of the left edge (2 of 6) and
// of the right (2 of 7), and the two gray rows of the bottom edge (2 of 7). Where the gray is wider, in a
// corner or beside the grow box, it is so by whole lines it stands in for (`more`), so that its far side
// stays where that line's would be. Call from render.
export const TITLE_FACE = () => spare(22, 4);
const leftFace = (more = 0) => spare(6, 4 - more);
const rightFace = (more = 0) => spare(7, 5 - more);
const BOTTOM_FACE = () => spare(7, 5);

/**
 * The colours of a window that is in front (active) or behind. Behind, a
 * window is flat: its outline and shadow dark gray, and its face one light
 * gray with no light or shade lines at all, its title gray (measured:
 * reference/window-behind-2x.png).
 */
export function windowColors(active) {
  return active
    ? { line: C.black, light: C.white, face: C.g3, shade: C.g6, shadow: C.black, text: C.black }
    : { line: C.g8, light: C.g2, face: C.g2, shade: C.g2, shadow: C.g8, text: C.g7 };
}

/**
 * Is the window of this name ("main", "appearance", ...) the front window,
 * with Herdr itself in front? What is in a window that is not is drawn as
 * Mac OS 9 drew it behind: its controls flat and gray (BEHIND), what it
 * holds left alone. Call from render.
 */
export const inFront = (name) => appWindow()?.active !== false && (shared("sosumi.wm.top") ?? "main") === name;

/** The grays of a window behind: its lines, and the names of its controls. */
export const BEHIND = { line: C.g8, text: C.g7 };

/** One of a title bar's 13 px boxes: "close", "zoom" or "collapse". It darkens while pressed. */
export function widget(id, kind, onClick, tooltip) {
  let press = div()
    .id(id)
    .absolute()
    .top(1)
    .left(1)
    .w(11)
    .h(11)
    .active((s) => s.bg("#00000066"));
  if (tooltip) press = press.tooltip(tooltip);
  // (A collapse box says by its tooltip which way it goes: "Roll down" on a window that is rolled up.)
  press = own(press)
    .on_mouse_down("left", () => {
      if (kind === "close") effect("wclp");
    })
    .on_click((e, cx) => {
      if (kind === "close") effect("wclr");
      effect(kind === "close" ? "wcls" : kind === "zoom" ? "wzmi" : tooltip === "Roll down" ? "wexp" : "wcol");
      onClick?.(e, cx);
    });
  return div().relative().flex_none().w(13).h(13).child(icon(`box-${kind}`, 13)).child(press);
}

/** The six pinstripes of an active title bar, filling the width they are given: each dark line sits one px right of its light one. */
export function stripes() {
  // Twelve lines in 12 px. Where one px is not a whole number of the display's pixels, Herdr would draw each
  // line a whole number thick for itself and the twelve would not fill their room (at one and a half pixels
  // to the px: twelve pixels of lines in eighteen). So each line is given the pixels that are its own on the
  // display, as a picture scaled without smoothing would have them: at one and a half, two and one by turns.
  // A half goes up there (edge), so that of a white line and its gray one the white is the thicker (at one
  // and a half: two of white, one of gray), which keeps the bar as light as it is at whole sizes.
  // They stand a third of the way down what the face has over (2 px of its 6, at a whole size): the face is
  // what takes up the rounding (TITLE_FACE), so at other sizes it has a pixel or two more than its share.
  const over = whole(22) - 4 * whole(1) - edge(12);
  let col = v_flex().flex_1().min_w(6).h(pixels(edge(12))).mt(pixels(Math.max(0, Math.round(over / 3))));
  for (let i = 0; i < 12; i++) {
    const h = rowTall(i);
    col = col.child(i % 2 ? div().h(h).flex_none().ml(1).bg(C.g7) : div().h(h).flex_none().mr(1).bg(C.white));
  }
  return col;
}

/**
 * The 18 px face of a window's title bar: boxes, stripes and the title.
 * o: { id, title, active, onClose, onZoom, onCollapse }. A box is drawn only
 * if its handler is given (so every box does something) and only when
 * active, as in Mac OS.
 */
export function titleFace(o) {
  const active = o.active !== false;
  const P = windowColors(active);
  let title = charcoal(div())
    .min_w(0)
    .truncate()
    .mt(1)
    .px(4)
    .text_color(P.text)
    .child(o.title ?? "");
  // A Finder window's title, Command-clicked, brings up the folders it is in (o.onTitle): the press is kept
  // from the bar, which would begin to drag the window.
  if (active && o.onTitle)
    title = title.id(`${o.id}-title`).on_mouse_down("left", (e, cx) => {
      if (!e.modifiers?.platform) return;
      cx.stop_propagation();
      o.onTitle(e, cx);
    });
  let row = h_flex().h(TITLE_FACE()).flex_1().min_w(0).items_start().bg(P.face);
  // A Finder window has its folder's small icon before its name (o.icon): five px after the stripes, a px
  // down, the name's own four px after it (reference/infinite-mac/title-icon-folder.png). In a window behind
  // it is paler, half way to white (title-icon-folder-behind.png): "<icon>-dim" where that is drawn, or else
  // the icon at half strength, which on the gray bar is a little darker than it was.
  // (An icon shorter than 16 px, as the disk's is, stands in the middle of the 16.)
  const tall = o.icon ? (ART[o.icon]?.[1] ?? 16) : 16;
  const dim = o.icon && ART[`${o.icon}-dim`] ? icon(`${o.icon}-dim`, 16, tall) : o.icon ? icon(o.icon, 16, tall).opacity(0.5) : null;
  const mark = o.icon ? div().flex_none().mt(1 + Math.floor((16 - tall) / 2)).ml(5).child(active ? icon(o.icon, 16, tall) : dim) : null;
  if (!active) return mark ? row.justify_center().child(mark).child(title) : row.justify_center().child(title);
  const box = (kind, fn, tip) => div().mt(2).flex_none().child(widget(`${o.id}-${kind}`, kind, fn, tip));
  // With no boxes at all (a dialog box), the stripes stop three px short of each end, not two (measured).
  const end = o.onClose || o.onZoom || o.onCollapse ? 2 : 3;
  row = row.child(div().w(end).flex_none());
  if (o.onClose) row = row.child(box("close", o.onClose, "Close")).child(div().w(4).flex_none());
  // A window with no title has its stripes right across. In a dialog box (no boxes), the stripes stop three px
  // before the title and start again two px after it (measured in two of them); the title is given its width
  // from the font's own advances, so that it is exactly that.
  const name = end === 3 ? charcoal(div()).flex_none().w(textWidth(o.title) + 5).pl(3).mt(1).whitespace_nowrap().text_color(P.text).child(o.title ?? "") : title;
  row = o.title ? (mark ? row.child(stripes()).child(mark).child(name).child(stripes()) : row.child(stripes()).child(name).child(stripes())) : row.child(stripes());
  if (o.onZoom) row = row.child(div().w(4).flex_none()).child(box("zoom", o.onZoom, "Zoom"));
  if (o.onCollapse) row = row.child(div().w(o.onZoom ? 3 : 4).flex_none()).child(box("collapse", o.onCollapse, o.shaded ? "Roll down" : "Roll up"));
  return row.child(div().w(end).flex_none());
}

function handlers(el, o) {
  if (o.onClick || o.onDouble)
    el = el.on_click((e, cx) => {
      if (e.click_count >= 2) o.onDouble?.(e, cx);
      else o.onClick?.(e, cx);
    });
  if (o.onRight)
    el = el.on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      o.onRight(e, cx);
    });
  return el;
}

/** How a pane's header is drawn (paneFace): "geneva" (small type and boxes), or "charcoal" (as a window's). */
export const PANE_TITLES = "sosumi.pane-titles";
export const paneTitles = () => (shared(PANE_TITLES) === "charcoal" ? "charcoal" : "geneva");

/**
 * The 18 px face of a pane's header, inside a window. The name is at the
 * left, after the close box, and the zoom box is at the right, which leaves
 * the centre for the handle: a patch of the raised dots that mean "drag
 * here" in Mac OS. That is where Herdr shows its own handle when the
 * pointer is on a pane's top edge, to drag the pane to a new place in the
 * tab, so the patch marks the spot and the handle never covers the name.
 * o: { id, title, active, onClose, onZoom }; boxes as in titleFace.
 */
export function paneFace(o) {
  const active = o.active !== false;
  const P = windowColors(active);
  // Two ways of drawing it, chosen in the View menu (paneTitles): in the window's own manner, Charcoal with
  // a title bar's 13 px boxes; or smaller, so that a pane's header does not pass for a window's title bar:
  // Geneva 10 with a palette's 10 px boxes. The second is an experiment Andrew asked for (2026-11-22), and
  // nothing in it is measured: Mac OS 9 had no such bar.
  const small = paneTitles() === "geneva";
  const box = (kind, fn, tip) => (small ? div().mt(4).flex_none().child(miniBox(`${o.id}-${kind}`, kind, fn, tip)) : div().mt(2).flex_none().child(widget(`${o.id}-${kind}`, kind, fn, tip)));
  let left = h_flex().flex_1().min_w(0).items_start().child(div().w(small ? 3 : 2).flex_none());
  if (active && o.onClose) left = left.child(box("close", o.onClose, "Close"));
  left = left.child(
    (small ? geneva(div()).mt(2) : charcoal(div()).mt(1))
      .flex_1()
      .min_w(0)
      .truncate()
      .px(5)
      .text_color(P.text)
      .child(o.title ?? ""),
  );
  let right = h_flex().flex_1().min_w(0).items_start().justify_end();
  if (active && o.onZoom) right = right.child(box("zoom", o.onZoom, "Zoom"));
  right = right.child(div().w(small ? 3 : 2).flex_none());
  const handle = div().flex_none().w(36).h(8).mt(5).overflow_hidden().child(icon("windoid-dots", 300, 8));
  return h_flex().h_full().flex_1().min_w(0).items_start().bg(P.face).child(left).child(handle).child(right);
}

/**
 * A pane's header inside a window, 21 px: highlight, face, shade, outline.
 * o as paneFace, plus onClick, onDouble, onRight.
 */
export function titleBar(o) {
  const P = windowColors(o.active !== false);
  const bar = v_flex()
    .id(`${o.id}-title`)
    .w_full()
    .flex_none()
    .child(div().h(1).flex_none().bg(P.light))
    // The face takes what is left of the header (21 px in the layout) when its three lines are drawn: see "whole pixels".
    .child(div().flex().flex_1().min_h(0).child(paneFace(o)))
    .child(div().h(1).flex_none().bg(P.shade))
    .child(div().h(1).flex_none().bg(P.line));
  return handlers(bar, o);
}

// Cells of a one-px-thick line of a frame: fixed widths of a colour, one
// that takes the rest, and clear ones (the desktop shows through).
export const cell = (w, color) => div().w(w).flex_none().bg(color);
export const rest = (color) => div().flex_1().min_w(0).bg(color);
export const clear = (w) => div().w(w).flex_none();
export const line = (...cells) => div().flex().h(1).w_full().flex_none().children(cells);

/**
 * The top 22 px of a window, W + 1 wide: outline, highlight, title bar, and
 * the two rows that meet the body. o as titleFace, plus onClick, onDouble,
 * onRight, and shaded: the window is rolled up, so the bar closes off with
 * the outline and the shadow instead.
 */
export function frameTop(o) {
  const P = windowColors(o.active !== false);
  let top = v_flex()
    .id(`${o.id}-top`)
    .w_full()
    .flex_none()
    .child(line(rest(P.line), clear(1)))
    .child(line(cell(1, P.line), rest(P.light), cell(1, P.face), cell(1, P.line), clear(1)))
    .child(div().flex().h(TITLE_FACE()).w_full().flex_none().child(cell(1, P.line)).child(cell(1, P.light)).child(titleFace(o)).child(cell(1, P.shade)).child(cell(1, P.line)).child(cell(1, P.shadow)));
  if (o.shaded) top = top.child(line(rest(P.line), cell(1, P.shadow))).child(line(clear(2), rest(P.shadow)));
  else {
    // o.inset: the edges below are the inset ones (leftCells), their gray a px wider, and the corners follow.
    const wide = o.inset ? 1 : 0;
    const l = leftFace(wide);
    top = top
      .child(line(cell(1, P.line), cell(1, P.light), cell(l, P.face), rest(P.shade), cell(rightFace(wide + 1), P.face), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)))
      .child(line(cell(1, P.line), cell(1, P.light), cell(l, P.face), cell(1, P.shade), rest(P.line), cell(1, P.light), cell(rightFace(wide), P.face), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)));
  }
  // A double-click rolls the window up only while Appearance > Options has it so.
  return handlers(top, doubleCollapses() ? o : { ...o, onDouble: null });
}

// ---- panes side by side
//
// A tab that is split shows its panes as Mac OS 9 showed boxes side by side
// in a window: each in a black line of its own, and between them a bar of
// the window border's gray, the border's six px across (the line, four of
// gray, the next pane's line). Herdr draws this, not the mod: the layout's
// tab block gives every pane a one-px border and a four-px gap, over a
// background of that gray (layouts/sosumi.json, "main").
//
// It is the window border without its bevel. The border has a white line
// down one side of its gray and a dark one down the other; Herdr gives a gap
// one flat colour, and a pane one even border, so those two lines cannot be
// drawn between panes.
//
// A pane's line then stands against whatever is round the panes, which has a
// black line of its own there: the window's edges, left and right, and the
// strip under the panes. Two black lines side by side would be wrong, so
// while the shown tab is split the window's inside line is the panes' own,
// one px further in, all the way round:
// - the window's left and right edges leave their inner line out, from top
//   to bottom, and their gray is one px wider (leftCells, rightCells);
// - the tab control above the panes and the strip below them draw that line
//   themselves, so that it runs straight from the top of the window's inside
//   to the bottom: the tab control down its first and last px (tabs.js), the
//   strip down its first (status.js; its other end is the grow box);
// - the strip's top line is its gray, the pane's line being right over it;
// - the corners follow: the title bar's foot and the bottom edge
//   (frameTop: o.inset; frameBottom: inset).
// Over the panes nothing else changes: the tab control ends in its own
// bevel, and the pane's line is the box inside it. A tab's only pane has no
// line of its own, and everything is as it was.

/** Is the shown tab split into panes? (They are then framed, a zoomed one too.) Call from render. */
export const split = () =>
  (spaces()
    .find((s) => s.active)
    ?.tabs.find((t) => t.active)?.panes ?? 1) > 1;

/**
 * The colours across a window's left edge, 6 px, from the outside in, as cells. inset: what is inside
 * has a black line of its own (panes), so the edge's inner line is left out and its gray is one px wider.
 */
export const leftCells = (P, inset = false) =>
  inset ? [cell(1, P.line), cell(1, P.light), cell(leftFace(1), P.face), cell(1, P.shade)] : [cell(1, P.line), cell(1, P.light), cell(leftFace(), P.face), cell(1, P.shade), cell(1, P.line)];

/**
 * The colours across a window's right edge with its shadow, 7 px, from the inside out. inset: as leftCells.
 * grow: beside the grow box (below), "top" for its first row and "side" for the rest.
 */
export function rightCells(P, inset = false, grow = null) {
  const out = [cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)];
  if (grow === "side") return [cell(rightFace(2), P.face), ...out];
  if (grow === "top" && !inset) return [cell(1, P.light), cell(1, P.light), cell(rightFace(), P.face), ...out];
  return inset ? [cell(1, P.light), cell(rightFace(1), P.face), ...out] : [cell(1, P.line), cell(1, P.light), cell(rightFace(), P.face), ...out];
}

/** A window's left edge, 6 px wide, as tall as it is given. */
export function frameLeft(P) {
  return div().flex().flex_none().children(leftCells(P));
}

/** A window's right edge with its shadow, 7 px wide. */
export function frameRight(P) {
  return div().flex().flex_none().children(rightCells(P));
}

// ---- the grow box's corner
//
// In Mac OS 9 the grow box is part of the window's border. It is 15 px
// square and lies over the black line round the window's inside, at the
// bottom right: its top and left sides are a white line, and the rest of it
// is the border's own gray, run together with the border's on its right and
// under it. So no black line goes down its right side or under it, and the
// border's white line, coming down the right edge, turns in along its top.
// Measured from a Finder window (reference/finder-window-corner-2x.png): the
// main window's corner drawn here agrees with it on every px.
//
// Here the box is in three blocks of the layout, since a mod draws only in
// its own. The strip under the panes (status.js) has its top left 14 px
// square, with the ridges. Its last column is the first of the window's
// right edge (rightCells: grow), and its last row the first of the bottom
// edge (frameBottom: grow).
export const GROW_BOX = 15;

/**
 * A window's bottom edge with its shadow, 7 px tall, W + 1 wide. grow: the window has a grow box in its
 * corner (above): the black line stops at the box's left side, and under the box the edge is all gray.
 * inset: the left edge above is leftCells' inset one, its gray a px wider, and this edge's corner follows.
 */
export function frameBottom(P, grow = false, inset = false) {
  const wide = inset ? 1 : 0;
  const l = leftFace(wide);
  const r = rightFace();
  // The gray under the grow box and on to the right edge's: the box's width less its white side, the line it
  // lies over, and the edge's two px. (The box's 14 px in the strip above, and of the edge all but its last
  // three lines and the box's white side: so that this gray starts where the box does, to the display's pixel.)
  const under = GROW_BOX - 1 + rightFace(1);
  // Made anew for each row: an element can be put in one place only.
  const tail = () => [cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)];
  return v_flex()
    .w_full()
    .flex_none()
    .child(
      grow
        ? line(cell(1, P.line), cell(1, P.light), cell(l, P.face), cell(1, P.shade), rest(P.line), cell(1, P.light), cell(under, P.face), ...tail())
        : line(cell(1, P.line), cell(1, P.light), cell(l, P.face), cell(1, P.shade), rest(P.line), cell(1, P.light), cell(r, P.face), ...tail()),
    )
    .child(
      grow
        ? line(cell(1, P.line), cell(1, P.light), cell(leftFace(wide + 1), P.face), rest(P.light), cell(under, P.face), ...tail())
        : line(cell(1, P.line), cell(1, P.light), cell(leftFace(wide + 1), P.face), rest(P.light), cell(r, P.face), ...tail()),
    )
    // The two rows of gray, as one: they take up the rounding (above).
    .child(line(cell(1, P.line), cell(1, P.light), rest(P.face), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)).h(BOTTOM_FACE()))
    .child(line(cell(1, P.line), cell(1, P.face), rest(P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(rest(P.line), cell(1, P.shadow)))
    .child(line(clear(2), rest(P.shadow)));
}

/**
 * A whole window around `body`, for things the mod draws itself (About This Computer). o as frameTop, plus
 * grab: (bar) => the title bar made the handle the window is moved by (drag.js). Rolled up (o.shaded), it
 * is its title bar alone.
 */
export function framed(o, body) {
  const P = windowColors(o.active !== false);
  const top = frameTop(o);
  if (o.shaded) return v_flex().w_full().child(o.grab ? o.grab(top) : top);
  return v_flex()
    .w_full()
    .child(o.grab ? o.grab(top) : top)
    .child(div().flex().w_full().child(frameLeft(P)).child(div().flex().flex_col().flex_1().min_w(0).child(body)).child(frameRight(P)))
    .child(frameBottom(P));
}

/**
 * A whole window that is sized from a grow box, for things the mod draws itself (a Finder window): as
 * framed(), with the grow box's corner as the main window has it (above). `body` must end in a row 14 px
 * tall whose last 14 px are growCorner(): the box's last column is this window's right edge's first, and
 * its last row the bottom edge's first, which are drawn here.
 */
export function framedGrow(o, body) {
  const P = windowColors(o.active !== false);
  const top = frameTop(o);
  if (o.shaded) return v_flex().w_full().child(o.grab ? o.grab(top) : top);
  const cells = (c, tall) => {
    const el = div().flex().w_full().children(c);
    return tall ? el.h(tall).flex_none() : el.flex_1().min_h(0);
  };
  // The right edge: its own cells down to the box, then the box's top row and its side.
  const right = v_flex()
    .flex_none()
    .children([cells(rightCells(P)), cells(rightCells(P, false, "top"), 1), cells(rightCells(P, false, "side"), spare(GROW_BOX - 1, 1))]);
  return v_flex()
    .w_full()
    .child(o.grab ? o.grab(top) : top)
    .child(div().flex().w_full().child(frameLeft(P)).child(div().flex().flex_col().flex_1().min_w(0).child(body)).child(right))
    .child(frameBottom(P, true));
}

/** The part of the grow box that lies inside a window's body: 14 px square, at the right end of the body's last row. */
export function growCorner(id) {
  return div()
    .id(id)
    .relative()
    .flex_none()
    .w(GROW_BOX - 1)
    .h(GROW_BOX - 1)
    .overflow_hidden()
    .child(icon("grow", GROW_BOX, GROW_BOX).absolute().left(0).top(0));
}

// ---- dialog boxes, to Mac OS 9's pixels
//
// The box a program asks or tells something in: a title bar with no boxes,
// which it can be moved by, and no thick sides. Measured from Stickies' Note
// Info and Text Style boxes in Mac OS 9 screenshots (reference/
// stickies-note-info-2x.png, stickies-text-style-2x.png). The title bar is a
// window's, 22 px with its two closing rows, except that those rows are
// shade and then outline right across. Under it the content has a one-px
// outline with a bevel inside: light gray along the top and down the left,
// and two lines of gray, mid then dark, down the right and along the bottom.
// The shadow is a window's. The content is white in both boxes measured.
//
// Here the box cannot be moved: Herdr puts a dialog in the middle of its
// window and holds it there.

const DIALOG = { light: "#dddddd", mid: "#999999", dark: "#555555" };

/** How much a dialog box is wider and taller than what is in it. */
export const DIALOG_FRAME = { w: 6, h: 27 };

/** A dialog box around `body`. o: { id, title }. */
export function dialog(o, body) {
  const P = windowColors(true);
  const D = DIALOG;
  return v_flex()
    .w_full()
    .child(line(rest(P.line), clear(1)))
    .child(line(cell(1, P.line), rest(P.light), cell(1, P.face), cell(1, P.line), clear(1)))
    .child(div().flex().h(TITLE_FACE()).w_full().flex_none().child(cell(1, P.line)).child(cell(1, P.light)).child(titleFace({ id: o.id, title: o.title, active: true })).child(cell(1, P.shade)).child(cell(1, P.line)).child(cell(1, P.shadow)))
    .child(line(cell(1, P.line), cell(1, P.face), rest(P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(rest(P.line), cell(1, P.shadow)))
    .child(line(cell(1, P.line), rest(D.light), cell(1, P.line), cell(1, P.shadow)))
    .child(
      div()
        .flex()
        .w_full()
        .child(cell(1, P.line))
        .child(cell(1, D.light))
        .child(div().flex().flex_col().flex_1().min_w(0).bg(C.white).text_color(C.black).child(body))
        // The mid gray starts one px down: its top px is the light gray's corner.
        .child(v_flex().w(1).flex_none().child(div().h(1).flex_none().bg(D.light)).child(div().flex_1().bg(D.mid)))
        .child(cell(1, D.dark))
        .child(cell(1, P.line))
        .child(cell(1, P.shadow)),
    )
    .child(line(cell(1, P.line), cell(2, D.light), rest(D.mid), cell(1, D.dark), cell(1, P.line), cell(1, P.shadow)))
    .child(line(cell(1, P.line), cell(1, D.light), rest(D.dark), cell(1, P.line), cell(1, P.shadow)))
    .child(line(rest(P.line), cell(1, P.shadow)))
    .child(line(clear(2), rest(P.shadow)));
}

// ---- alert boxes, to Mac OS 9's pixels
//
// The box of a question that must be answered first: no title bar, and it
// cannot be moved. Measured from the alert Stickies shows when a note is
// closed (reference/stickies-close-alert-2x.png). Inside its black outline
// is a line of red, light along the top and down the left and darker down
// the right and along the bottom; inside that, the gray face has a white
// line along its top and left and a shade along its right and bottom. The
// shadow is a window's.

const ALERT = { light: "#ff9999", dark: "#ff6666" };

/** How much an alert box is wider and taller than what is in it. */
export const ALERT_FRAME = { w: 7, h: 7 };

/** The same box for a dialog that is not an alert: its frame was gray where an alert's is red. (FROM MEMORY: Page Setup's, pagesetup.js; no capture of one yet.) */
export const MODAL = { light: "#cccccc", dark: "#999999" };

/** An alert box around `body`. frame: its frame's two colours, an alert's unless said. */
export function alertBox(body, frame = ALERT) {
  const k = C.black;
  const A = frame;
  return v_flex()
    .w_full()
    .child(line(rest(k), clear(1)))
    .child(line(cell(1, k), rest(A.light), cell(1, k), clear(1)))
    .child(line(cell(1, k), cell(1, A.light), rest(C.white), cell(1, A.light), cell(1, A.dark), cell(2, k)))
    .child(
      div()
        .flex()
        .w_full()
        .child(cell(1, k))
        .child(cell(1, A.light))
        .child(cell(1, C.white))
        .child(div().flex().flex_col().flex_1().min_w(0).bg(C.g2).text_color(C.black).child(body))
        .child(cell(1, C.g6))
        .child(cell(1, A.dark))
        .child(cell(2, k)),
    )
    .child(line(cell(1, k), cell(2, A.light), rest(C.g6), cell(1, A.dark), cell(2, k)))
    .child(line(cell(1, k), cell(1, A.light), rest(A.dark), cell(2, k)))
    .child(line(rest(k)))
    .child(line(clear(2), rest(k)));
}

// ---- utility windows (floating palettes), to Mac OS 9's pixels
//
// The short title bar a tool palette had: measured from a GraphicConverter
// palette in a Mac OS 9 screenshot. W px wide plus the shadow column, and
// from the top: outline, highlight, ten rows of face (a 10 px box at each
// end, raised dots between as the drag texture), shade, inner outline. The
// sides are thinner than a document window's: outline, highlight, shade,
// outline. The title is Geneva 9, emboldened the way QuickDraw did it: drawn
// twice, one px apart.

/** Small print in a palette: Geneva 9. */
export function geneva9(el) {
  return el.font_family("Geneva Pixel 9").text_size(9).line_height("10px");
}

/** One of a utility window's 10 px boxes ("close" or "collapse"); also a tab's close box. */
export function miniBox(id, kind, onClick, tooltip) {
  let press = div()
    .id(id)
    .absolute()
    .top(1)
    .left(1)
    .w(8)
    .h(8)
    .active((s) => s.bg("#00000066"));
  if (tooltip) press = press.tooltip(tooltip);
  press = own(press).on_click((e, cx) => onClick?.(e, cx));
  return div().relative().flex_none().w(10).h(10).child(icon(`windoid-${kind}`, 10)).child(press);
}

// The dots of a utility window's bar, as the Application Switcher's stood (reference/application-switcher-2x.png):
// those before the title start three px after the close box (two of them the texture's own), those after
// it end three px before the zoom box (two of them the texture's own), and each lot is cut off where the
// title begins, three px from it. (The Switcher showed whole dots only; here one may be cut by the title.)
const dots = (after = false) =>
  after
    ? div().relative().flex_1().min_w(0).h(8).mt(1).ml(3).mr(1).overflow_hidden().child(icon("windoid-dots", 300, 8).absolute().right(0).top(0))
    : div().flex_1().min_w(0).h(8).mt(1).mr(3).overflow_hidden().child(icon("windoid-dots", 300, 8));

/**
 * A utility window around `body`: o: { id, title, collapsed, onClose, onZoom,
 * onCollapse, grab, narrow }. A box is drawn only if its handler is given.
 * Its title bar is the Application Switcher's, measured
 * (reference/application-switcher-2x.png): 14 px with its outline, the boxes
 * and dots with a row of the face above and below them, the title in Geneva
 * 10 bold. (Before, it was a GraphicConverter palette's: two px shorter, the
 * title in Geneva 9.)
 * The zoom box stands before the collapse box, one px of the bar between
 * them, as in the Application Switcher's title bar. narrow: a window too
 * narrow for a title, as the Switcher showing icons only was: its bar has
 * the boxes and nothing between them.
 * collapsed: just the title bar (the body is left out and the bar closes
 * off). grab: a function given the title bar's element, to make it the
 * handle the window is dragged by.
 */
export function windoid(o, body) {
  const P = windowColors(true);
  const text = String(o.title ?? "");
  // The title is Geneva 10, bold as Mac OS made a font bold: struck twice, a px apart. Three px between it
  // and the dots each side.
  const title = text && !o.narrow
    ? geneva(div()).relative().flex_none().h(10).pr(1).whitespace_nowrap().text_color(P.text).child(text).child(div().absolute().top(0).left(1).child(text))
    : null;
  // The boxes and the dots have a row of the face above them and one below.
  let face = div().flex().flex_1().min_w(0).pt(1).bg(P.face);
  if (o.onClose) face = face.child(miniBox(`${o.id}-close`, "close", o.onClose, "Close"));
  if (o.narrow) face = face.child(div().flex_1().min_w(0));
  else {
    face = face.child(dots());
    if (title) face = face.child(title).child(dots(true));
  }
  if (o.onZoom) {
    face = face.child(miniBox(`${o.id}-zoom`, "zoom", o.onZoom, "Zoom"));
    if (o.onCollapse) face = face.child(div().w(1).flex_none());
  }
  if (o.onCollapse) face = face.child(miniBox(`${o.id}-collapse`, "collapse", o.onCollapse, o.collapsed ? "Roll down" : "Roll up"));
  const bar = v_flex()
    .id(`${o.id}-bar`)
    .flex_none()
    .child(line(rest(P.line), clear(1)))
    .child(line(cell(1, P.line), rest(P.light), cell(1, P.face), cell(1, P.line), clear(1)))
    .child(div().flex().h(12).w_full().flex_none().child(cell(1, P.line)).child(cell(1, P.light)).child(face).child(cell(1, P.shade)).child(cell(1, P.line)).child(cell(1, P.shadow)));
  // Double-clicking the bar rolls the window up or down, as Mac OS's "double-click title bar to collapse" did.
  const grabbed = (o.grab ? o.grab(bar) : bar).on_click((e) => {
    if (e.click_count >= 2 && doubleCollapses()) (o.onDouble ?? o.onCollapse)?.();
  });
  let win = v_flex().id(`${o.id}-windoid`).child(grabbed);
  if (o.collapsed) return win.child(line(rest(P.line), cell(1, P.shadow))).child(line(clear(2), rest(P.shadow)));
  return win
    .child(line(cell(1, P.line), cell(1, P.light), rest(P.shade), cell(1, P.face), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(cell(1, P.line), cell(1, P.light), cell(1, P.shade), rest(P.line), cell(1, P.light), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(
      div()
        .flex()
        .w_full()
        .child(div().flex().flex_none().child(cell(1, P.line)).child(cell(1, P.light)).child(cell(1, P.shade)).child(cell(1, P.line)))
        .child(div().flex().flex_col().flex_1().min_w(0).child(body))
        .child(div().flex().flex_none().child(cell(1, P.line)).child(cell(1, P.light)).child(cell(1, P.shade)).child(cell(1, P.line)).child(cell(1, P.shadow))),
    )
    .child(line(cell(1, P.line), cell(1, P.light), cell(1, P.shade), rest(P.line), cell(1, P.light), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(cell(1, P.line), cell(1, P.light), cell(1, P.face), rest(P.light), cell(1, P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(cell(1, P.line), cell(1, P.face), rest(P.shade), cell(1, P.line), cell(1, P.shadow)))
    .child(line(rest(P.line), cell(1, P.shadow)))
    .child(line(clear(2), rest(P.shadow)));
}

// A bevel button, raised and pressed in, measured from the Application Switcher's
// (reference/application-switcher-2x.png): two lines round a face. Raised: #666666 along the top and
// left, white inside it, the face #cccccc, #888888 inside the bottom and right, #333333 along them.
// Pressed: #111111, #555555, the face #888888, #aaaaaa, #444444. The two corners where a line of the top
// and left meets one of the bottom and right are a shade between. A button there is 24 px tall, with a
// 16 px icon 4 px in and 4 down and its name, in black Geneva 10, 4 px after the icon; what is on a
// pressed button does not move. Buttons stand against each other, with no line between.
const BEVEL = {
  up: { out: "#666666", lit: "#ffffff", face: "#cccccc", dim: "#888888", edge: "#333333", outCorner: "#555555", inCorner: "#cccccc" },
  down: { out: "#111111", lit: "#555555", face: "#888888", dim: "#aaaaaa", edge: "#444444", outCorner: "#222222", inCorner: "#777777" },
};
export const BEVEL_HEIGHT = 24;

/**
 * A bevel button as the Application Switcher had them: raised, or pressed in when `on`
 * (the chosen one of a set). Chain size and handlers on the result.
 */
export function bevelButton(id, content, on = false) {
  const B = on ? BEVEL.down : BEVEL.up;
  const face = div().flex().flex_1().min_w(0).items_center().bg(B.face).child(content);
  const inner = v_flex()
    .flex_1()
    .min_w(0)
    .child(line(rest(B.lit), cell(1, B.inCorner)))
    .child(div().flex().flex_1().min_h(0).child(cell(1, B.lit)).child(face).child(cell(1, B.dim)))
    .child(line(cell(1, B.inCorner), rest(B.dim)));
  return v_flex()
    .id(id)
    .child(line(rest(B.out), cell(1, B.outCorner)))
    .child(div().flex().flex_1().min_h(0).child(cell(1, B.out)).child(inner).child(cell(1, B.edge)))
    .child(line(cell(1, B.outCorner), rest(B.edge)));
}

// ---- icons

// Herdr darkens the outer row and column of a picture it scales, at a zoom where one px is not a whole
// number of the display's pixels: left alone, a faint box shows round every icon. So an icon's file has one
// px more all round than its art, repeating the art's edge (tools/extrude.py writes the margin, and
// icon-sizes.js, which says how big each icon's art is), and the icon is drawn that much larger behind a
// window of the size asked for, which cuts the darkened edge off. A file with no margin (one not in the list)
// is drawn as it is.
function art(name, w, h, make) {
  const path = `${ASSETS}/icons/${name}.svg`;
  const size = ART[name];
  if (!size) return make(path).flex_none().w(w).h(h);
  // The margin is one px of the art, as wide as that comes out at the size asked for.
  const mx = w / size[0];
  const my = h / size[1];
  return div()
    .relative()
    .flex_none()
    .w(w)
    .h(h)
    .overflow_hidden()
    .child(
      make(path)
        .absolute()
        .left(-mx)
        .top(-my)
        .w(w + 2 * mx)
        .h(h + 2 * my),
    );
}

/** Full-colour pixel art from icons/, drawn at its native size. */
export function icon(name, w, h = w) {
  return art(name, w, h, image);
}

/**
 * A tab while the pointer is down on it (reference/appearance-tab-pressed-2x.png): the same outline round
 * dark grays, its name white, in the place it always has. Laid over the tab (which is `relative()`, and
 * 21 px tall under this) while it is pressed. face: what the tab's middle holds, made again for this (an
 * element is placed only once).
 */
export function tabDown(face) {
  return div()
    .absolute()
    .top(0)
    .left(0)
    .right(0)
    .h(21)
    .flex()
    .child(icon("tab-left-down", 12, 21))
    .child(
      v_flex()
        .flex_1()
        .min_w(0)
        .child(div().h(1).flex_none().bg(C.black))
        .child(div().h(1).flex_none().bg("#444444"))
        .child(div().h(1).flex_none().bg(C.g8))
        .child(face.flex_1().min_h(0).bg("#666666").text_color(C.white)),
    )
    .child(icon("tab-right-down", 11, 21));
}

/**
 * Makes `el` (which has an id) a tab that is pressed and let go, each heard for itself: `view.down` is
 * `id` from the press until the button is let go on the tab, which does `act(event, cx)`, or the pointer
 * leaves it, which does nothing (as Mac OS let a tab go when the pointer was dragged off it). Herdr's own
 * "click" is not used: the press draws the tab again, dark, and a click whose press drew the window again
 * is not reported (the Calculator's keys found that). A pressed look left to Herdr (a clear layer shown by
 * `.active`) never showed.
 */
export function pressTab(el, view, id, act) {
  return el
    .on_mouse_down("left", (_e, cx) => {
      effect("tabp");
      view.down = id;
      cx.notify();
    })
    .on_mouse_up("left", (e, cx) => {
      if (view.down !== id) return;
      view.down = null;
      cx.notify();
      effect("tabr");
      act(e, cx);
    })
    .on_hover((hovered, cx) => {
      if (hovered || view.down !== id) return;
      view.down = null;
      cx.notify();
    });
}

// Glyphs are drawn ahead of time in each of these colours (make_assets.py),
// because a tinted one-colour SVG comes out soft at this size.
const GLYPH_COLORS = { "#000000": "k", "#ffffff": "w", "#888888": "d", "#f5821f": "working", "#dd0806": "blocked", "#0000d4": "done" };

/** A one-colour glyph from icons/, in `color`: pixel-sharp in the kit's colours, tinted in any other. */
export function glyph(name, w, h, color) {
  const key = GLYPH_COLORS[color];
  if (key) return art(`${name}-${key}`, w, h, image);
  return art(name, w, h, (path) => svg(path).text_color(color));
}

/**
 * A 32 px icon with its name under it, as the Finder drew one: the name in
 * Geneva 10, its line starting right under the icon. on: selected (the
 * darkened twin of the icon, <icon>-on, and the name white on black).
 * ground: a colour behind the name, for the desktop.
 */
// An alias's arrow, in the bottom left corner of its 32 px icon, as rows of px from the icon's top left:
// "w" white, "k" black. Read from a capture of an alias in Mac OS 9 that the display had scaled and
// smoothed a little (Andrew's, 24 Nov: not kept as a file), so the black is what was darkest there and the
// white the box it stood in: NOT measured px for px.
const ALIAS_ARROW = [
  [24, " wwwwww"],
  [25, " wkkkkw"],
  [26, " wwwkkw"],
  [27, " wwkwkw"],
  [28, "wwkwwkw"],
  [29, "wkwwwww"],
  [30, "wkww"],
  [31, "www"],
];

export function iconAndName(it, on, ground) {
  // An alias (it.alias): the arrow on its icon, darkened with the icon when it is chosen, and its name slanted.
  const picture = icon(on ? `${it.icon}-on` : it.icon, 32);
  const marked = !it.alias
    ? picture
    : div()
        .relative()
        .flex_none()
        .w(32)
        .h(32)
        .child(picture)
        .children(
          ALIAS_ARROW.flatMap(([y, row]) =>
            [...row].flatMap((c, x) =>
              c === " "
                ? []
                : [
                    div()
                      .absolute()
                      .left(x)
                      .top(y)
                      .w(1)
                      .h(1)
                      .bg(c === "k" ? C.black : on ? "#7f7f7f" : C.white),
                  ],
            ),
          ),
        );
  return v_flex()
    .items_center()
    .child(marked)
    .child(
      views(div())
        // (An alias's name is slanted: there is a slanted pixel font for Geneva 10 alone.)
        .when(Boolean(it.alias) && viewsFont().font === "Geneva" && viewsFont().size === 10, (el) => el.font_family(GENEVA_ITALIC))
        .px(2)
        .text_color(on ? C.white : C.black)
        .when(on, (el) => el.bg(C.black))
        .when(!on && Boolean(ground), (el) => el.bg(ground))
        .child(it.name),
    );
}

/** A program's 16 px icon from Herdr's table; shells get the little terminal window. */
export function programIcon(program, size = 16) {
  if (!program || program.shell || program.key === "shell" || !program.icon) return icon("term-sm", size);
  if (program.tint) {
    return div()
      .flex_none()
      .w(size)
      .h(size)
      .bg(program.tile ?? C.g8)
      .flex()
      .items_center()
      .justify_center()
      .child(svg(program.icon).w(size - 4).h(size - 4).text_color(program.color ?? C.white));
  }
  return image(program.icon).flex_none().w(size).h(size);
}

/** The colour for an agent status, or null when there is nothing to show. */
export function statusColor(status) {
  return status === "blocked" ? C.blocked : status === "done" ? C.done : status === "working" ? C.working : null;
}

// ---- paths and names

export function tildePath(path, home) {
  if (!path) return "~";
  if (home && (path === home || path.startsWith(home + "/"))) return "~" + path.slice(home.length);
  return path;
}

/** What a pane's window is called: its program, then its title or folder. */
export function paneTitle(p, home) {
  if (!p) return "";
  if (p.mod) return p.title || p.mod;
  const prog = p.program;
  const where = tildePath(p.cwd, home);
  if (!prog || prog.shell) return where;
  const t = (p.title ?? "").trim();
  return t && t !== prog.name ? `${prog.name} — ${t}` : `${prog.name} — ${where}`;
}

/** What a tab is called: its own name, else the program in its first pane. */
export function tabTitle(tab, allPanes) {
  if (tab.named) return tab.name;
  const first = allPanes.find((p) => p.tab === tab.id);
  if (first?.mod) return first.title || first.mod;
  const prog = first?.program;
  if (prog && !prog.shell) return prog.name;
  return `Terminal ${tab.name}`;
}

// ---- shortcuts

const KEY_NAMES = { enter: "Return", tab: "Tab", space: "Space", escape: "Esc", backspace: "Delete", left: "Left", right: "Right", up: "Up", down: "Down" };

/**
 * The key bound to a command, as { mods: ["shift", "opt", "ctrl", "cmd"], key: "N" },
 * or null. `action` is the keys.json string: "tab.new", "pane.split:right".
 */
export function shortcutFor(action) {
  // This layout's own section too ("layout:sosumi"): Command-W is bound there.
  const all = keys().filter((k) => k.action === action && (k.section === "global" || k.section === "terminal" || k.section === `layout:${shared("layout")}`));
  // Prefer the binding with Command and the fewest modifiers.
  const parsed = all
    .map((k) => {
      // "cmd-shift-d"; a binding of the minus key itself ends in "--".
      const str = String(k.keys);
      const minus = str === "-" || str.endsWith("--");
      const parts = (minus ? str.slice(0, -2) : str).split("-").filter(Boolean);
      const key = minus ? "-" : parts.pop();
      const mods = [];
      for (const m of parts) {
        if (m === "cmd") mods.push("cmd");
        else if (m === "shift") mods.push("shift");
        else if (m === "alt") mods.push("opt");
        else if (m === "ctrl") mods.push("ctrl");
        else return null;
      }
      const name = key.length === 1 ? key.toUpperCase() : /^f\d+$/.test(key) ? key.toUpperCase() : KEY_NAMES[key];
      if (!name) return null;
      const order = ["shift", "opt", "ctrl", "cmd"];
      mods.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      return { mods, key: name };
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.mods.includes("cmd")) - Number(a.mods.includes("cmd")) || a.mods.length - b.mods.length);
  return parsed[0] ?? null;
}

export function shortcutWidth(s) {
  return s ? s.mods.length * 10 + textWidth(s.key) : 0;
}

// ---- menus

// Menu metrics in px; the menu role draws exactly these. Measured from an
// open Apple menu in a Mac OS 9 screenshot (reference/apple-menu-2x.png, kept
// with the fonts' sources). Inside the black outline, from the left:
//   0-17   the mark's column (a check mark, a diamond)
//   18-33  an item's 16 px icon, then 5 px, then its name from 39
//   20     the name of an item that has no icon
// An item is as tall as Charcoal's line, 16 px; one with an icon is 18. A
// separator is 6: two px, a dark line, a white line, two px.
// Not in that screenshot, so not measured: where a check mark and a key
// command sit (tail, gap).
export const MENU = { row: 16, iconRow: 18, sep: 6, frame: 1, lead: 18, indent: 2, icon: 16, iconGap: 5, tail: 15, gap: 22 };

// A Control Strip module's menu is a small one: Geneva 10 on rows 13 px tall, what is chosen now marked
// with a bullet (5 px, two px inside the bevel and four down its row), the names 15 px inside the outline
// and 11 px of room after the longest. Measured (reference/control-strip-menu-2x.png: the menu at 160,45,
// 118 px wide for "AppleTalk Inactive"). A separator in one is taken to be as in any menu: not captured.
export const SMALL_MENU = { row: 13, frame: 1, lead: 15, tail: 11, sep: 6 };

/** How wide a string is in Geneva 10, in px (from the font's own advances). */
export function geneva10Width(text) {
  let w = 0;
  for (const ch of String(text ?? "")) w += GENEVA10_WIDTHS[ch] ?? 6;
  return w;
}

/** Does this menu item show an icon? */
export const menuIcon = (it) => it.program !== undefined || Boolean(it.icon);

/**
 * Fills in each item's shortcut from keys.json, where it names a command. A shortcut written into a menu
 * is one of the mod's own windows' keys: off the Mac those are pressed with Control (keyOf), so the
 * Command sign in it is shown as the Control sign there (Andrew, 26 Nov 2026: hints true to the system).
 */
export function withShortcuts(items) {
  const here = platform() === "macos" ? (s) => s : (s) => (s?.mods?.includes("cmd") ? { ...s, mods: s.mods.filter((m) => m !== "ctrl").map((m) => (m === "cmd" ? "ctrl" : m)) } : s);
  return items.map((it) => {
    if (!it.sep && it.shortcut) return { ...it, shortcut: here(it.shortcut) };
    if (it.sep || it.shortcut !== undefined || !it.act?.run) return it;
    const [name, args] = it.act.run;
    const vals = Object.values(args ?? {});
    const action = vals.length === 1 && typeof vals[0] !== "object" ? `${name}:${vals[0]}` : vals.length ? null : name;
    return { ...it, shortcut: action ? shortcutFor(action) : null };
  });
}

/** A menu's size in px, without its shadow. */
export function menuSize(items, small = false) {
  if (small) {
    const rows = items.reduce((n, it) => n + (it.sep ? SMALL_MENU.sep : SMALL_MENU.row), 0);
    const wide = Math.max(0, ...items.map((it) => (it.sep ? 0 : geneva10Width(it.label))));
    return { w: SMALL_MENU.frame * 2 + SMALL_MENU.lead + wide + SMALL_MENU.tail, h: SMALL_MENU.frame * 2 + rows };
  }
  let h = MENU.frame * 2;
  let label = 0;
  let key = 0;
  for (const it of items) {
    if (it.sep) {
      h += MENU.sep;
      continue;
    }
    const icon = menuIcon(it);
    h += icon ? MENU.iconRow : MENU.row;
    // A colour's swatch stands before the name: 21 px and 5 of room (menu.js draws it).
    label = Math.max(label, textWidth(it.label) + (icon ? MENU.icon + MENU.iconGap : MENU.indent) + (it.swatch ? 26 : 0));
    key = Math.max(key, shortcutWidth(it.shortcut));
  }
  const w = MENU.frame * 2 + MENU.lead + label + (key ? MENU.gap + key : 0) + MENU.tail;
  return { w: Math.max(w, 80), h };
}

// How far above the screen's foot a menu too tall for it ends, in px (ours: Herdr keeps a pop-up a little
// way inside its window, and one asked to reach the very edge is moved up, under the pointer).
const MENU_FOOT = 4;

/**
 * Opens a pull-down or pop-up menu (the menu role). items: [{ label, act:
 * { run: [command, args] } | { about: true }, shortcut, checked, mark:
 * "diamond", markColor, program, icon, swatch: a colour to show before the
 * name, disabled, sep: true, sub: [items] for a menu of its own }].
 * at: { x, y } in window px, or { right, y } to hang from a right edge;
 * none: at the pointer. o.owner names the menu bar title that opened it.
 * Returns the overlay id.
 */
export function openMenu(rawItems, at, o = {}) {
  const items = withShortcuts(rawItems);
  const { w, h } = menuSize(items, o.small === true);
  // o.width: exactly that wide (a pop-up menu is as wide as its button's name part).
  const width = o.width ?? Math.max(w, o.minWidth ?? 0);
  let where;
  if (at) where = { x: at.right !== undefined ? Math.max(0, at.right - width * zoom()) : at.x, y: at.y };
  // A menu too tall for the screen below where it starts ends at the screen's foot, and what does not
  // fit is come to by the arrow in its last row (menu.js). Only where its place is known.
  const view = window.viewport_size?.();
  const room = where && view ? Math.floor((view.height - Math.max(0, where.y)) / zoom()) - 1 - MENU_FOOT : Infinity;
  const shown = Math.min(h, Math.max(room, MENU.row * 4));
  const id = openOverlay({
    mod: "sosumi",
    kind: "popup",
    frame: "none",
    width: width + 1,
    height: shown + 1,
    ...(where ? { at: where } : {}),
    props: { role: "menu", items, owner: o.owner ?? null, width, height: shown, full: h, at: where ?? null, parent: o.parent ?? null, small: o.small === true },
  });
  if (o.owner) setShared("sosumi.menu", { owner: o.owner, id });
  return id;
}

/**
 * A contextual menu, at the pointer: `e` is the press that asked for it. Herdr puts a pop-up with no place
 * given where it takes the pointer to be, which from inside an overlay (a palette) was far from it: so the
 * place is given, from the press. Kept on the screen.
 */
export function popMenu(items, e, o = {}) {
  const p = e?.position;
  if (!p) return openMenu(items, undefined, o);
  const { w, h } = menuSize(withShortcuts(items));
  const z = zoom();
  const view = window.viewport_size();
  return openMenu(items, { x: Math.max(0, Math.min(p.x, view.width - (w + 1) * z)), y: Math.max(0, Math.min(p.y, view.height - (h + 1 + MENU_FOOT) * z)) }, o);
}

// Is a menu down? Every menu says so as it opens and as it closes (menu.js), whoever opened it: one
// hung from the menu bar, or a pop-up at the pointer, which "sosumi.menu" does not know about. Kept
// here and not in a shared value: it is asked in a press, where a shared value can be an old one.
let menus = 0;
let menuOpened = 0;
let menuShut = 0;
export function menuOpens() {
  if (!menus) effect("mnuo");
  menus++;
  menuOpened = Date.now();
}
export function menuShuts() {
  menus = Math.max(0, menus - 1);
  menuShut = Date.now();
  if (!menus && Date.now() - menuChose > 1500) effect("mnuc"); // put away with nothing chosen
}
let menuTicked = 0;
/** The pointer has come onto an item of a menu: the tick, no more often than one in 70 ms. */
export function menuTick() {
  if (Date.now() - menuTicked < 70) return;
  menuTicked = Date.now();
  effect("mnui");
}
let menuChose = 0;
/** An item was chosen from a menu: it sounds, and the menu's going does not. */
export function menuChosen() {
  menuChose = Date.now();
  effect("mnus");
}
/**
 * True while a menu is down, and for a quarter of a second after one is put away: a press in a menu, or
 * the press beside it that puts it away, is not a press on what is under it. (A menu that never said it
 * closed is forgotten after a minute, so that nothing waits on it for good.)
 */
export const menuUp = () => (menus > 0 && Date.now() - menuOpened < 60000) || Date.now() - menuShut < 250;

// The terminal text sizes on offer: each is a pixel font at a size it is
// exact at. Monaco 9 is the classic; "doubled" draws each of its pixels 2 x 2.
// `line` is how far apart Herdr is to set its lines, as a share of what it
// would by itself (terminal_line_height). Monaco 9 stood on lines 11 px
// apart in Mac OS 9 (measured in BBEdit: reference/bbedit-monaco9-2x.png);
// Herdr, left alone, gives it 12, the baked font's own figure. The other
// sizes are worked out, not measured (24 Nov): a Mac OS 9 bitmap font's line
// was as tall as its bitmaps reach, above and below, with nothing added, which
// for Monaco 9 gives the 11 that was measured. By the same rule Monaco 10
// stands on 13 (as Herdr has it), Monaco 12 on 15 (Herdr: 16) and Monaco 14
// on 17 (Herdr: 19).
export const TERMINAL_FONTS = [
  { label: "Monaco 9", family: "Monaco Pixel 9", size: 9, line: 11 / 12 },
  { label: "Monaco 10", family: "Monaco Pixel 10", size: 10, line: 1 },
  { label: "Monaco 12", family: "Monaco Pixel 12", size: 12, line: 15 / 16 },
  { label: "Monaco 14", family: "Monaco Pixel 14", size: 14, line: 17 / 19 },
  { label: "Monaco 9, Doubled", family: "Monaco Pixel 9", size: 18, line: 11 / 12 },
  // ProFont (Andrew Welch, Stephen Gilardi and Carl Osterwald, 1990s; MIT licence): what a good many
  // programmers on a Mac put in Monaco's place, for its slashed zero and an l, a 1 and an I that can be
  // told apart. Its own bitmaps, baked (themes/sosumi/fonts/originals/profont). It is named by its
  // Mac sizes; the baked files go by how tall their em is in px, which is what Herdr is given:
  // ProFont 9 is six px by eleven, Monaco 9's own grid.
  { group: true, label: "ProFont 9", family: "ProFont Pixel 10", size: 10, line: 1 },
  { label: "ProFont 10", family: "ProFont Pixel 11", size: 11, line: 1 },
  { label: "ProFont 12", family: "ProFont Pixel 14", size: 14, line: 1 },
  // Apple's own Courier: its hand-made bitmaps, out of Mac OS 9.0's suitcase (reference/fonts), the same
  // files the notes and SimpleText draw with. For someone who cannot take to Monaco (Andrew, 24 Nov).
  // (Courier 9 is not offered: too small to put before anyone as a choice. Andrew, 26 Nov 2026.)
  { group: true, label: "Courier 10", family: "Courier Pixel 10", size: 10, line: 1 },
  { label: "Courier 12", family: "Courier Pixel 12", size: 12, line: 1 },
  // (Courier New, Monotype's, was here at 12 and 14 until 5 Dec 2026: dropped before the release, Andrew.)
];
/** In the menu after these: the person's own font from Herdr's settings, smooth, as in Herdr's other layouts (the layout's file then names no font). */
export const SMOOTH_TYPE = "Smooth Type";

/** The terminal font this layout shows now, as { family, size }. */
export function terminalFont() {
  const l = layout();
  return { family: l?.font ?? null, size: l?.font_size ?? null };
}

// The sizes at which the layout is pixel-exact. Everything here is drawn on
// Mac OS 9's pixel grid, so it is crisp only when one of its pixels covers a
// whole number of screen pixels. On a Retina display (two screen pixels to
// the point) that is zoom 1 (2 x 2), 1.5 (3 x 3) and 2 (4 x 4); in between,
// some pixels come out wider than others and the type goes soft. On a
// display with one screen pixel to the point (most that are not a Mac's:
// device, above), only 1 and 2 are exact, and Half Again as Big is the
// nearest thing to it: lines and stripes two pixels and one by turns.
// (On a Mac the type has a pale fringe even at these sizes until macOS's font
// smoothing is off for Herdr: NOTES.md, "The pale fringe round the type".)
export const EXACT_SIZES = [
  { label: "Actual Size", zoom: 1 },
  { label: "Half Again as Big", zoom: 1.5 },
  { label: "Twice as Big", zoom: 2 },
];

/** Sets Herdr's zoom to exactly `value`. There is no command for an exact zoom, so this rewrites settings.json, which Herdr applies at once. */
export async function setZoom(value) {
  const path = `${appHome()}/settings.json`;
  const text = await readTextFile(path);
  const s = text ? JSON.parse(text) : {};
  s.zoom = value;
  await writeTextFile(path, JSON.stringify(s, null, 2) + "\n", text);
}

/** Herdr's alert sounds on or off (the Control Strip's Sound module): settings.json again, as for the zoom. */
export async function setSounds(enabled) {
  const path = `${appHome()}/settings.json`;
  const text = await readTextFile(path);
  const s = text ? JSON.parse(text) : {};
  s.sounds = { ...(s.sounds && typeof s.sounds === "object" ? s.sounds : {}), enabled };
  await writeTextFile(path, JSON.stringify(s, null, 2) + "\n", text);
}

// The terminal's colours. Mac OS 9 wrote black on white; the dark one is the
// departure we allow ourselves, and the default. Each is a file in themes/.
export const TERMINAL_THEMES = [
  { label: "Dark Terminal", theme: "sosumi-dark" },
  { label: "White Terminal", theme: "sosumi" },
];

/** The theme this layout shows now. */
export function terminalTheme() {
  return layout()?.theme ?? null;
}

/**
 * Changes the shown layout's look: `change` is root fields of its file
 * (font, font_size, theme, and background: the desktop). It rewrites layouts/<name>.json, which Herdr
 * applies at once. Not `layout.set`: that takes the whole tree as an
 * argument, and this tree is nested deeper than Herdr lets a mod pass.
 */
export async function setLook(change) {
  const path = `${appHome()}/layouts/${shared("layout") ?? "sosumi"}.json`;
  const text = await readTextFile(path);
  if (!text) return;
  const file = JSON.parse(text);
  // A value of null takes the key out of the file, and Herdr's settings then say what it is.
  for (const [k, v] of Object.entries(change)) {
    if (v === null) delete file[k];
    else file[k] = v;
  }
  await writeTextFile(path, JSON.stringify(file, null, 2) + "\n", text);
}

/**
 * Changes the layout's look (see setLook) from somewhere that cannot wait on
 * a file, as a menu choice cannot: the change is left in a shared value for
 * the menu bar's copy of the mod, which can ("sosumi.look").
 */
export function look(change) {
  setShared("sosumi.look", change);
  run("sosumi.look");
}

// ---- asking before closing
//
// Closing a space ends what runs in it, so Herdr asks first, in a box of its own. Here the question is a
// Mac OS 9 alert (alert.js), and the answer closes the space as already confirmed. Closing a space's last
// tab closes the space, so that asks too, when nothing but shells is in it.
//
// Herdr closes a tab or a pane at once, with no way back, and a slip of Command-W ends an agent in the
// middle of its work. So a tab or a pane with something running in it is not closed that way here: it
// goes to the Trash on the desktop, its terminals still running, until it is put away again or the Trash
// is emptied (trash.js). That holds for a space's last tab too: its space goes with it, and Put Away
// brings the tab back into the shown space. One that holds only shells waiting at their prompt closes
// at once. (In Herdr's other
// layouts there is no Trash: the `close-guard` mod asks first, in Herdr's own box.)

/** How wide an alert's inside is (alert.js lays it out); the overlay is this and the box's frame. */
export const ALERT_INSIDE = 360;

/** Opens an alert (alert.js) that is not Stickies': props { message, ok, run, cancel, copy }. */
export function alert(props) {
  return openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: ALERT_INSIDE + ALERT_FRAME.w, props: { role: "alert", plain: true, ...props } });
}

// The box that asks for a name (rename.js), measured from the New Folder box of a Save dialog: its size,
// without the shadow's one px.
export const RENAME_BOX = { w: 216, h: 102 };

/** Asks for a new name for a tab or a space (`what`; `id`: none is the shown one), in a box of ours, and renames it. */
export function askRename(what, id) {
  const all = spaces();
  const space = what === "space" ? (id && all.find((x) => x.id === id)) || all.find((x) => x.active) : id ? all.find((x) => x.tabs.some((c) => c.id === id)) : all.find((x) => x.active);
  if (!space) return;
  const tab = what === "tab" ? (id ? space.tabs.find((c) => c.id === id) : space.tabs.find((c) => c.active)) : null;
  if (what === "tab" && !tab) return;
  // A tab nobody named is called by its number, which is not a name to start from.
  const value = what === "space" ? space.name : tab.named ? tab.name : "";
  openOverlay({
    mod: "sosumi",
    kind: "dialog",
    frame: "none",
    width: RENAME_BOX.w + 1,
    height: RENAME_BOX.h + 1,
    props: { role: "rename", what, id: what === "space" ? space.id : tab.id, value },
  });
}

/** Asks, then closes the space `id` (none: the shown one). */
export function askCloseSpace(id) {
  const all = spaces();
  const s = (id && all.find((x) => x.id === id)) || all.find((x) => x.active);
  if (!s) return;
  const n = s.tabs.length;
  const what = n > 1 ? `Everything running in its ${n} tabs will be ended.` : "Everything running in it will be ended.";
  alert({ message: `Close the space \u201c${s.name}\u201d? ${what}`, ok: "Close", run: ["space.close", { id: s.id, confirmed: true }] });
}

/** The names of what runs in the tab `id`, leaving out shells at their prompt: what closing it would end. */
export function runningIn(id) {
  const names = panes()
    .filter((p) => p.tab === id && p.terminal && p.program && !p.program.shell)
    .map((p) => p.program.name);
  return [...new Set(names)];
}

/**
 * Closes the tab `id` (none: the shown one). One with something running in it is not ended: it goes to the
 * Trash, from which it can be put away again (trash.js). A space's last tab with nothing running in it
 * closes the space, which asks.
 */
export function closeTab(id) {
  const all = spaces();
  const s = id ? all.find((x) => x.tabs.some((c) => c.id === id)) : all.find((x) => x.active);
  const tab = id ? s?.tabs.find((c) => c.id === id) : s?.tabs.find((c) => c.active);
  if (!s || !tab) return run("tab.close", id ? { id } : {});
  // Something runs in it: it goes to the Trash, still running, and nothing is asked (trash.js).
  if (runningIn(tab.id).length) return trashTab(tab.id);
  if (s.tabs.length < 2) return askCloseSpace(s.id);
  run("tab.close", { id: tab.id });
}

/**
 * Closes the pane `id` (none: the focused one). A pane with something running in it is not ended: it goes
 * to the Trash, as a closed tab does (trash.js). A shell at its prompt, or a mod's pane, is closed as Herdr closes it.
 */
export function closePane(id) {
  trashPane(id); // which pane, and what runs in it, is read at the Trash's next turn (trash.js)
}

/** Does what a menu item says: { run: [command, args] }, { about: true }, { font: { family, size } }, { theme }, { shade: true }, { palette: name }, { folder: name } (open that folder's window, or bring it to the front), { zoom: number }, { shared: [key, value] } (sets a shared value), { overlay: {...} } (opens one of Herdr's own boxes), { closeSpace: id } or { closeTab: id } (asking first; null: the shown one), { rename: [what, id] } (asks for the name: "tab" or "space"; null: the shown one), { finder: { on, path, title } } (opens the Finder's window of that disk or folder, or brings it to the front: finderwin.js). */
export function perform(act) {
  if (!act) return;
  if (act.rename) askRename(act.rename[0], act.rename[1]);
  // The Finder's window of a disk or a folder (files.js): open, and in front.
  if (act.finder) run(`sosumi.open-${openFinderWindow(act.finder)}`);
  if (act.closeSpace !== undefined) askCloseSpace(act.closeSpace);
  if (act.closeTab !== undefined) closeTab(act.closeTab);
  if (act.closePane !== undefined) closePane(act.closePane);
  if (act.shared) setShared(act.shared[0], act.shared[1]);
  if (act.overlay) openOverlay(act.overlay);
  // Going to something of Herdr's: the main window comes in front of the notes, the Calculator and the folder windows.
  if (act.leaveStickies) run("sosumi.wm-front-main");
  if (act.folder) run(`sosumi.open-${act.folder}`);
  if (act.zoom) run(`sosumi.size-${Math.round(act.zoom * 100)}`);
  if (act.theme) look({ theme: act.theme });
  if (act.palette) run(`sosumi.${act.palette}`);
  if (act.shade) run("sosumi.shade");
  if (act.run) run(act.run[0], act.run[1] ?? {});
  if (act.about) run("sosumi.open-about");
  if (act.font) {
    const line = TERMINAL_FONTS.find((f) => f.family === act.font.family && f.size === act.font.size)?.line ?? 1;
    look({ font: act.font.family, font_size: act.font.size, font_weight: 400, terminal_line_height: Math.round(line * 10000) / 10000 });
  }
  // Smooth Type: the layout names no terminal font, and the person's own (Herdr's settings) shows.
  if (act.smooth) look({ font: null, font_size: null, font_weight: null, terminal_line_height: null });
}

export { closeOverlay, shared, setShared };
