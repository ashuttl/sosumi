// Page Setup, and Print: LaserWriter 8's, for SimpleText and BBEdit (File > Page Setup…, File > Print…).
// It is where Clarus the dogcow lived: the page in the box shows her as the settings would print a
// picture, flipped, turned over, inverted (Andrew, 2026-11-24: "find a way to include Claris the dogcow").
//
// So that the box is not for show, it sets up real printing: Print… sends the document's text to a printer
// of this computer's (CUPS: `lp`, on a Mac and on Linux), on the paper, the way up and at the scale chosen
// here, mirrored if flipped.
//
// From the driver's own file (LaserWriter 8, version 8.7, "Mac OS 9.0": themes/sosumi/reference/printing,
// read by tools/dogcow_art.py), not from a capture:
// - The box: DLOG -8192, 494 x 285, one of the plain modal boxes (an alert's frame). Its items, DITL -8192:
//   "LaserWriter 8 Page Setup" at 9, 4; the version at its right, in a room 89 x 10 from 400, 0; the pop-up
//   that chooses the pane, 176 wide at 14, 30; an etched line round the pane, from 3, 38 to 490, 240;
//   Cancel 67 x 20 at 337, 255; OK 68 x 20 at 416, 255.
// - The panes' names, STR# -8173: "Page Attributes" and "PostScript™ Options".
// - Page Attributes, DITL -8165: "Format for:", "Paper:", "Orientation:" and "Scale:", each ending 272 px
//   in; pop-ups 183 wide at 279, 72 and 279, 108; the two Orientation buttons, 36 x 36 at 279, 142 and
//   324, 142 (their pictures: PICT -8149 and -8145, pressed -8148 and -8144); the scale's field, whose text
//   is 27 x 16 at 281, 192, and "%" at 314, 191.
// - PostScript™ Options, DITL -8172: "Visual Effects:" at 190, 57 with Flip Horizontal, Flip Vertical and
//   Invert Image at 72, 89 and 106 down; "Image & Text:" at 190, 132 with Substitute Fonts, Smooth Text,
//   Smooth Graphics, Precision Bitmap Alignment and Unlimited Downloadable Fonts at 147 to 215 down.
// - The dogcow: PICT -8188 to -8185, as she stands and flipped each way; -8184 to -8181 the same with an
//   arrow in at each corner, for Precision Bitmap Alignment (which printed 4% smaller).
//
// FROM MEMORY, wanting a capture of the box in Mac OS 9 (Andrew's SheepShaver has the driver): the page
// she stands on (what the driver drew for itself: here a white page in a black line with a shadow, ten px
// to the inch, in the middle of the room at the pane's left); that the page lies on its side for the
// second Orientation button while she stays upright; that Invert Image turns the whole page over to white
// on black; the papers' names; where a line of Charcoal stands in an item's rectangle (taken as one px
// down). The pop-ups and check boxes are this mod's own (the Appearance control panel's, 20 px tall where
// the driver's were 19).
//
// What each setting does at the printer (`lp`'s options; not tried on paper: this computer has no printer):
//   Paper                 -o media=
//   Orientation           -o landscape
//   Scale, and Precision Bitmap Alignment (4% off)   the size of the type: -o cpi= and -o lpi=
//   Flip Horizontal       -o mirror
//   Flip Vertical         -o mirror, and the page turned round (orientation-requested 6, or 5 on its side)
//   both                  the page turned round only
// Invert Image changes the dogcow and nothing at the printer: there is no asking CUPS for white on black.
// It is left live for her sake (ours, against rule 2: say if it should be dimmed). The four checks under
// Image & Text had to do with a PostScript printer's fonts and bitmaps and are dimmed, but for Precision
// Bitmap Alignment.

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run, exec, appHome, openOverlay, readTextFile, writeTextFile, checking, nextCommand } from "herdr";
import { C, largeFamily, charcoal, geneva9, icon, alertBox, MODAL, ALERT_FRAME, textWidth, alert, closeOverlay, shared, setShared } from "./kit.js";
import { pushButton, defaultButton, popupButton, checkbox, RING } from "./controls.js";

const W = 494;
const H = 285;
const KEPT = "sosumi.pagesetup"; // what was last set, kept between runs
const DRAFT = "sosumi.pagesetup.draft"; // what the box shows and has not yet set (a pop-up's menu is another copy of the mod)
const ASKING = "sosumi.stickies.asking"; // while it is true a press is the box's, not one on the window under it (menubar.js)
const PANES = ["Page Attributes", "PostScript™ Options"];
// The papers: what the box calls each, what CUPS calls it, and its size in tenths of an inch.
const PAPERS = [
  { name: "US Letter", media: "Letter", w: 85, h: 110 },
  { name: "US Legal", media: "Legal", w: 85, h: 140 },
  { name: "A4", media: "A4", w: 83, h: 117 },
  { name: "B5", media: "ISOB5", w: 69, h: 98 },
  { name: "Tabloid", media: "Tabloid", w: 110, h: 170 },
];
const DEFAULTS = { paper: "US Letter", landscape: false, scale: 100, flipH: false, flipV: false, invert: false, precise: false, printer: null };
const PREVIEW = { x: 97, y: 141 }; // the middle of the room the page stands in

/** What Page Setup was last left at. */
export const pageSetup = () => ({ ...DEFAULTS, ...(shared(KEPT) ?? {}) });
const paperOf = (s) => PAPERS.find((p) => p.name === s.paper) ?? PAPERS[0];

/** Who has a document to print: each program puts here what gives its document now, { name, text }. */
export const DOCS = {};

/** Brings up Page Setup for `who` ("simpletext" or "bbedit"), who gets the keys back afterwards. */
export function openPageSetup(who) {
  setShared(DRAFT, { ...pageSetup(), pane: 0 });
  setShared(ASKING, true);
  openOverlay({ mod: "sosumi", kind: "dialog", modal: true, frame: "none", width: W + ALERT_FRAME.w, props: { role: "page-setup", who } });
}

const focusOf = (who) => (who === "bbedit" ? "sosumi.bb-focus" : who === "pictureviewer" ? "sosumi.pv-focus" : who === "acrobat" ? "sosumi.ar-focus" : "sosumi.text-focus");

// The printers this computer has, and the one it prints on unless told: CUPS's own list.
async function printers() {
  try {
    const r = await exec("sh", ["-c", "lpstat -e 2>/dev/null; echo ---; lpstat -d 2>/dev/null"], { timeout: 8000 });
    const [list, def] = r.stdout.split("---");
    const names = list.split("\n").map((l) => l.trim()).filter(Boolean);
    const d = /destination: (.+)$/m.exec(def ?? "")?.[1]?.trim() ?? null;
    return { names, def: d && names.includes(d) ? d : (names[0] ?? null) };
  } catch {
    return { names: [], def: null };
  }
}

/** `lp`'s options for what Page Setup is set to. */
export function printOptions(s) {
  const o = ["-o", `media=${paperOf(s).media}`];
  const size = (s.scale / 100) * (s.precise ? 0.96 : 1);
  if (Math.abs(size - 1) > 0.001) o.push("-o", `cpi=${(10 / size).toFixed(2)}`, "-o", `lpi=${(6 / size).toFixed(2)}`);
  if (s.flipH !== s.flipV) o.push("-o", "mirror");
  if (s.flipV) o.push("-o", `orientation-requested=${s.landscape ? 5 : 6}`);
  else if (s.landscape) o.push("-o", "landscape");
  return o;
}

/** File > Print…: asks, in an alert, whether to print `who`'s document on the printer Page Setup names. */
export async function askPrint(who) {
  const doc = DOCS[who]?.();
  if (!doc) return;
  const s = pageSetup();
  const p = await printers();
  const printer = s.printer && p.names.includes(s.printer) ? s.printer : p.def;
  if (!printer) return void alert({ sign: "stop", message: "This computer has no printer set up.\nAdd one in the system’s own printer settings, and choose Print again.", ok: "OK", cancel: false, cancelCommand: focusOf(who) });
  const how = [paperOf(s).name, s.landscape ? "on its side" : null, s.scale !== 100 ? `at ${s.scale}%` : null].filter(Boolean).join(", ");
  alert({ sign: "note", message: `Print “${doc.name}” on “${printer}”?\n${how}.`, ok: "Print", command: `sosumi.print-go-${who}`, cancelCommand: focusOf(who) });
}

/** The alert's Print: the document's text as it stands, saved or not, is sent to the printer. */
export async function print(who) {
  const doc = DOCS[who]?.();
  if (!doc || checking()) return;
  const s = pageSetup();
  const p = await printers();
  const printer = s.printer && p.names.includes(s.printer) ? s.printer : p.def;
  const failed = (why) => alert({ sign: "stop", message: `“${doc.name}” could not be printed.\n${why}`, ok: "OK", cancel: false, cancelCommand: focusOf(who) });
  if (!printer) return failed("There is no printer.");
  // `lp` prints a file: the text goes through one of the mod's own, written over each time. A picture
  // (PictureViewer's: doc.file) is a file already.
  const file = doc.file ?? `${appHome()}/sosumi-print.txt`;
  try {
    if (!doc.file) {
      let was = null;
      try {
        was = await readTextFile(file);
      } catch {}
      await writeTextFile(file, doc.text, was);
    }
    const r = await exec("lp", ["-d", printer, "-t", doc.name, ...printOptions(s), "--", file], { timeout: 30000 });
    if (r.code !== 0) return failed(r.stderr.trim() || "The printer would not take it.");
  } catch (e) {
    return failed(String(e));
  }
  run(focusOf(who));
}

export default class PageSetup {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.who = p.who;
    this.printers = { names: [], def: null };
    this.scale = String(pageSetup().scale);
    if (!cx || checking()) return;
    cx.spawn(async (cx) => {
      this.printers = await printers();
      cx.notify();
    });
    this.input = InputState.new({ value: this.scale });
    this.input.on("change", () => {
      this.scale = this.input.value();
      const n = Number(this.scale);
      if (Number.isFinite(n) && n >= 25 && n <= 400) this.set({ scale: Math.round(n) });
    });
    this.input.on("submit", () => this.done(true));
    this.handle = cx.focus_handle();
    this.handle.focus();
    // The pictures may not have been shown before: draw again once they are loaded.
    for (const ms of [150, 500, 1500]) cx.timer.after(ms, (cx) => cx.notify());
    // For keys, and for trying it without a pointer: "sosumi.page-setup-ok", "-cancel", "-pane-0", "-pane-1",
    // "-portrait", "-landscape", "-flip-h", "-flip-v", "-invert", "-precise".
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (!c.startsWith("page-setup-") || this.gone) continue;
        const what = c.slice(11);
        const d = this.now();
        if (what === "ok") this.done(true);
        else if (what === "cancel") this.done(false);
        else if (what === "pane-0" || what === "pane-1") this.set({ pane: Number(what.slice(5)) });
        else if (what === "portrait" || what === "landscape") this.set({ landscape: what === "landscape" });
        else if (what === "flip-h") this.set({ flipH: !d.flipH });
        else if (what === "flip-v") this.set({ flipV: !d.flipV });
        else if (what === "invert") this.set({ invert: !d.invert });
        else if (what === "precise") this.set({ precise: !d.precise });
        cx.notify();
      }
    });
  }

  now() {
    return { ...DEFAULTS, pane: 0, ...(shared(DRAFT) ?? {}) };
  }

  set(change) {
    setShared(DRAFT, { ...this.now(), ...change });
  }

  done(apply) {
    if (this.gone) return;
    this.gone = true;
    if (apply) {
      const { pane: _pane, ...s } = this.now();
      setShared(KEPT, s);
    }
    setShared(DRAFT, null);
    setShared(ASKING, null);
    closeOverlay(this.id);
    run(focusOf(this.who));
  }

  // The page, with the dogcow on it as the settings would print a picture.
  page(d) {
    const paper = paperOf(d);
    const [w, h] = d.landscape ? [paper.h, paper.w] : [paper.w, paper.h];
    const cow = `dogcow-${d.precise ? "small-" : ""}${(d.flipH ? 1 : 0) + (d.flipV ? 2 : 0)}${d.invert ? "-inv" : ""}`;
    const [cw, ch] = d.precise ? [40, 33] : [41, 32];
    const x = PREVIEW.x - Math.round(w / 2);
    const y = PREVIEW.y - Math.round(h / 2);
    return div()
      .absolute()
      .left(x)
      .top(y)
      .w(w + 2)
      .h(h + 2)
      .child(div().absolute().left(2).top(2).w(w).h(h).bg(C.g7))
      .child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(w)
          .h(h)
          .border(1)
          .border_color(C.black)
          .bg(d.invert ? C.black : C.white)
          .child(
            div()
              .absolute()
              .left(Math.round((w - cw) / 2) - 1)
              .top(Math.round((h - ch) / 2) - 1)
              .child(icon(cow, cw, ch)),
          ),
      );
  }

  render() {
    const d = this.now();
    // Words in Charcoal whose rectangle in the driver's list starts at x, y; `end`: they end there instead.
    const words = (x, y, text, end = false) =>
      charcoal(div())
        .absolute()
        .left(end ? x - textWidth(text) : x)
        .top(y + 1)
        .whitespace_nowrap()
        .text_color(C.black)
        .child(text);
    const at = (x, y, el) => div().absolute().left(x).top(y).child(el);
    const check = (y, label, key, o = {}) => at(190, y + 2, checkbox(`setup-${key}`, label, { on: d[key] === true, disabled: o.disabled, onClick: () => this.set({ [key]: !d[key] }) }));
    const names = this.printers.names;
    const printer = d.printer && names.includes(d.printer) ? d.printer : this.printers.def;
    const formats = names.length ? names.map((n) => ({ label: n, act: { shared: [DRAFT, { ...d, printer: n }] } })) : [{ label: "No Printer", act: {} }];
    const orient = (x, landscape) =>
      at(
        x,
        142,
        div()
          .id(`setup-${landscape ? "landscape" : "portrait"}`)
          .w(36)
          .h(36)
          .child(icon(`setup-${landscape ? "landscape" : "portrait"}${d.landscape === landscape ? "-on" : ""}`, 36))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            this.set({ landscape });
            cx.notify();
          }),
      );
    let body = div()
      .id("page-setup")
      .relative()
      .w(W)
      .h(H)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "enter") this.done(true);
        else if (e.key === "escape") this.done(false);
        else return;
        cx.stop_propagation();
      })
      .child(words(9, 4, "LaserWriter 8 Page Setup"))
      .child(geneva9(div()).absolute().left(489 - 30).top(1).w(30).flex().justify_end().text_color(C.black).child("8.7"))
      // The etched line round the pane: gray, with white a px down and right of it.
      .child(div().absolute().left(4).top(39).w(487).h(202).border(1).border_color(C.white))
      .child(div().absolute().left(3).top(38).w(487).h(202).border(1).border_color("#888888"))
      .child(at(14, 30, popupButton("setup-pane", { width: 176, menuWidth: 176, at: d.pane, items: PANES.map((label, pane) => ({ label, act: { shared: [DRAFT, { ...d, pane }] } })) })))
      .child(this.page(d));
    if (d.pane === 0) {
      body = body
        .child(words(272, 73, "Format for:", true))
        .child(at(279, 72, popupButton("setup-format", { width: 183, at: Math.max(0, names.indexOf(printer)), items: formats })))
        .child(words(272, 109, "Paper:", true))
        .child(at(279, 108, popupButton("setup-paper", { width: 183, at: PAPERS.indexOf(paperOf(d)), items: PAPERS.map((p) => ({ label: p.name, act: { shared: [DRAFT, { ...d, paper: p.name }] } })) })))
        .child(words(272, 151, "Orientation:", true))
        .child(orient(279, false))
        .child(orient(324, true))
        .child(words(272, 191, "Scale:", true))
        .child(
          div()
            .absolute()
            .left(278)
            .top(189)
            .w(33)
            .h(22)
            .border(1)
            .border_color(C.black)
            .bg(C.white)
            .overflow_hidden()
            .when(Boolean(this.input), (el) => el.child(Input.new(this.input).absolute().left(2).top(2).w(28).h(16).bg("#00000000").font_family(largeFamily()).text_size(12).line_height("16px").text_color(C.black))),
        )
        .child(words(314, 191, "%"));
    } else {
      body = body
        .child(words(190, 57, "Visual Effects:"))
        .child(check(72, "Flip Horizontal", "flipH"))
        .child(check(89, "Flip Vertical", "flipV"))
        .child(check(106, "Invert Image", "invert"))
        .child(words(190, 132, "Image & Text:"))
        .child(check(147, "Substitute Fonts", "none1", { disabled: true }))
        .child(check(164, "Smooth Text", "none2", { disabled: true }))
        .child(check(181, "Smooth Graphics", "none3", { disabled: true }))
        .child(check(198, "Precision Bitmap Alignment", "precise"))
        .child(check(215, "Unlimited Downloadable Fonts", "none4", { disabled: true }));
    }
    body = body
      .child(at(337, 255, pushButton("setup-cancel", "Cancel", { width: 67, onClick: () => this.done(false) })))
      .child(at(416 - RING, 255 - RING, defaultButton("setup-ok", "OK", { width: 68, onClick: () => this.done(true) })));
    return alertBox(body, MODAL).on_mouse_down("left", (_e, cx) => cx.stop_propagation());
  }
}
