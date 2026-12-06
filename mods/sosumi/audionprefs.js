// Audion's Preferences (Edit > Preferences…, Command-;): of its five tabs (Appearance, General,
// Interface, Network, Encoder) the one that is hooked up to something here, Appearance, which
// chooses the face. The others are left out until what they set is built.
//
// On it: the faces there are, by name; the picture each face brought of itself; what its maker
// wrote about it, and the maker's address, which opens if it is one. This is where a face's
// maker is credited, in their own words. Save takes up the face that is chosen and closes;
// Cancel closes. Return is Save, Esc is Cancel, and a double-click on a name is Save.
//
// Measured, from themes/sosumi/reference/audion-prefs-appearance-2x.png: the window (386 px
// wide), where the list, the picture, the two lines and the buttons stand, the pane's gray
// (#eeeeee), the picture's 150 px in a black line, the address in blue (#0000dd) and
// underlined, the names of the two lines in bold. The tab and the pane round it are the
// Appearance control panel's (appearance.js), which Audion's are like.
//
// Left out, being hooked up to nothing: "Use alpha channels" (a face is always drawn with its
// shape and shadow), "Live control window dragging" (an outline follows a drag here, as for
// every window) and the hue adjustment; and so the window is shorter than Audion's by their
// height. Ours, not Audion's: the list is Mac OS 9's plain list box (controls.js), where
// Audion's had a heading ("Name"), each face's small icon, and a bar along its foot; a built-in
// face is not marked "(built-in)"; the title bar has no roll-up box.
//
// What is chosen in the list is kept in the module (S): the window is opened again, as a new
// copy of this, whenever it moves or another comes in front of it (wm.js).

import { div, image } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, exec, appHome, readTextFile, run, shared, setShared, window as appWindow } from "herdr";
import { C, charcoal, geneva, icon, textWidth, framed, line, cell, rest, closeOverlay, BEHIND, keyOf } from "./kit.js";
import { pushButton, defaultButton, ListBox } from "./controls.js";
import { floatHandle, noteFloat } from "./drag.js";
import { FACE_FOLDERS, DEFAULT_FACE, faceId, audionKey } from "./audion.js";

const NAME = "audion-prefs";
const key = (what) => `sosumi.${NAME}.${what}`;
const INSIDE = { w: 372, h: 300 }; // the window's inside: the tab, its pane, and the buttons under it
/** The whole window, with its frame and its column of shadow. */
export const AUDION_PREFS_WIDTH = INSIDE.w + 2 + 13;
const TAB = "Appearance";
const PANE = { h: 222 }; // the pane's inside
const LIST = { x: 15, y: 12, rows: 9, w: 158 };
const WELL = { x: 204, y: 12, size: 150 };
const WORDS = { names: 99, values: 106, description: 172, url: 194 };
const LINK = "#0000dd";

const list = new ListBox("au-faces", LIST.rows, LIST.w);
const S = { faces: null, chosen: null, reading: 0 };

// The faces there are: those that came with the mod and any others (audion.js), each with its name,
// its maker's words and whether it brought a picture of itself. By name.
async function readFaces() {
  const found = [];
  for (const folder of FACE_FOLDERS) {
    const r = await exec("ls", ["-1", `${appHome()}/${folder}`], { timeout: 5000 }).catch(() => ({ code: 1, stdout: "" }));
    for (const id of r.code === 0 ? r.stdout.split("\n").filter(Boolean) : []) {
      if (found.some((f) => f.id === id)) continue;
      const text = await readTextFile(`${appHome()}/${folder}/${id}/face.json`).catch(() => null);
      if (!text) continue;
      try {
        const f = JSON.parse(text);
        found.push({ id, dir: `${folder}/${id}`, name: f.name ?? id, info: f.info ?? [], about: f.about ?? null, margin: f.margin ?? 0 });
      } catch (e) {
        console.log(`sosumi audion: cannot read the face ${id}: ${e}`);
      }
    }
  }
  const order = (f) => f.name.toLowerCase();
  found.sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0));
  return found;
}

// An address that opens: a web page, or a letter to its maker. (Many a face gives its maker's name or a
// line of thanks in the address's place, which is shown plain.)
function linkOf(text) {
  const t = String(text ?? "").trim();
  if (/^(https?|mailto):\S+$/i.test(t)) return t;
  if (/^www\.\S+$/i.test(t)) return `http://${t}`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  return null;
}

// Bold, as QuickDraw made it: drawn twice, one px apart.
const bold = (text) => geneva(div()).relative().flex_none().whitespace_nowrap().child(text).child(div().absolute().top(0).left(1).child(text));

export default class AudionPrefs {
  init(_p, cx) {
    this.id = props()?.overlay;
    this.front = props()?.wm?.top === true;
    this.handle = cx.focus_handle();
    if (this.front) {
      this.handle.focus();
      cx.timer.after(250, () => this.handle.focus());
    }
    list.onScroll = () => setShared(key("tick"), Date.now());
    // The list is read when the window opens, and again if a reading was dropped with the copy that began it.
    if (!S.faces && Date.now() - S.reading > 8000) {
      S.reading = Date.now();
      cx.spawn(async (cx) => {
        S.faces = await readFaces();
        S.chosen ??= faceId();
        list.reveal(S.faces.findIndex((f) => f.id === S.chosen));
        setShared(key("tick"), Date.now());
        cx.notify();
      });
    }
    for (const ms of [150, 500, 1500]) cx.timer.after(ms, (cx) => cx.notify());
  }

  // Closed: what was chosen and not saved is forgotten, and the faces are read afresh next time.
  shut() {
    S.faces = null;
    S.chosen = null;
    S.reading = 0;
    setShared(key("hidden"), true);
    closeOverlay(this.id);
  }

  save() {
    if (S.chosen) run(`sosumi.audion-face-${S.chosen}`);
    this.shut();
  }

  // The tab and the top of its pane, as the Appearance control panel's (appearance.js): one tab, chosen.
  tab(active) {
    const w = 12 + textWidth(TAB) + 11;
    const x = 4;
    const fill = C.g1;
    const middle = v_flex()
      .flex_none()
      .w(textWidth(TAB))
      .child(div().h(1).flex_none().bg(active ? C.black : BEHIND.line))
      .child(div().h(1).flex_none().bg(active ? C.g3 : fill))
      .child(div().h(1).flex_none().bg(active ? C.white : fill))
      .child(charcoal(div()).h(18).flex_none().bg(fill).whitespace_nowrap().child(TAB));
    const row = div()
      .absolute()
      .left(x)
      .top(10)
      .flex()
      .text_color(active ? C.black : BEHIND.text)
      .child(icon(`tab-left-on${active ? "" : "-off"}`, 12, 21))
      .child(middle)
      .child(icon(`tab-right-on${active ? "" : "-off"}`, 11, 21));
    const strip = div()
      .relative()
      .h(31)
      .w_full()
      .flex_none()
      .bg(C.g2)
      .child(div().absolute().top(0).left(0).right(0).child(line(rest(active ? C.white : C.g2), cell(1, C.g2))))
      .child(div().absolute().top(1).bottom(0).left(0).w(1).bg(active ? C.white : C.g2))
      .child(div().absolute().top(1).bottom(0).right(0).w(1).bg(active ? C.g5 : C.g2))
      .child(row);
    const top = !active
      ? v_flex()
          .flex_none()
          .child(line(cell(x + 1, BEHIND.line), cell(w - 2, C.g1), rest(BEHIND.line)))
          .child(line(rest(C.g1)))
          .child(line(rest(C.g1)))
      : v_flex()
          .flex_none()
          .child(line(cell(x + 1, C.black), cell(1, C.g3), cell(1, C.white), cell(w - 6, C.g1), cell(1, C.g2), cell(1, C.g4), rest(C.black)))
          .child(line(cell(x + 2, C.g3), cell(w - 4, C.g1), rest(C.g3), cell(1, C.g2)))
          .child(line(cell(1, C.g3), cell(x, C.white), cell(w - 2, C.g1), rest(C.white), cell(1, C.g1), cell(1, C.g6)));
    return [strip, top];
  }

  render(cx) {
    shared(key("tick"));
    const active = appWindow()?.active !== false && props()?.wm?.top !== false;
    const faces = S.faces ?? [];
    const at = faces.findIndex((f) => f.id === S.chosen);
    const face = faces[at] ?? null;
    const place = (x, y, el) => div().absolute().left(x).top(y).child(el);
    const ink = active ? C.black : BEHIND.text;

    const names = list.render(
      faces.map((f) => f.name),
      at,
      (i, e) => {
        S.chosen = faces[i].id;
        setShared(key("tick"), Date.now());
        if (e.click_count >= 2) this.save();
      },
    );
    // The picture the face brought of itself, in a black line, sunk one px.
    const m = face?.margin ?? 0;
    const well = div()
      .relative()
      .w(WELL.size + 4)
      .h(WELL.size + 4)
      .bg(C.black)
      .border_t(1)
      .border_l(1)
      .border_color("#888888")
      .child(div().absolute().right(0).top(0).bottom(0).w(1).bg(C.white))
      .child(div().absolute().left(0).right(0).bottom(0).h(1).bg(C.white))
      .child(
        div()
          .absolute()
          .left(1)
          .top(1)
          .w(WELL.size)
          .h(WELL.size)
          .overflow_hidden()
          .bg(C.g3)
          .when(Boolean(face?.about), (el) =>
            el.child(
              image(`${face.dir}/about.png`)
                .absolute()
                .left(-m)
                .top(-m)
                .w(face.about[0] + 2 * m)
                .h(face.about[1] + 2 * m),
            ),
          ),
      );
    // What its maker wrote: the first of its three lines is about the face, the second an address.
    const about = String(face?.info?.[0] ?? "").split("\n").join("  ");
    const address = String(face?.info?.[1] ?? "").trim();
    const link = linkOf(address);
    const right = (label, y) => div().absolute().left(0).top(y).w(WORDS.names).flex().justify_end().text_color(ink).child(bold(label));
    let pane = div()
      .relative()
      .flex_1()
      .min_w(0)
      .h(PANE.h)
      .bg(C.g1)
      .text_color(ink)
      .child(place(LIST.x, LIST.y, names))
      .child(place(WELL.x, WELL.y, well))
      .child(right("Description:", WORDS.description))
      .child(place(WORDS.values, WORDS.description, geneva(div()).w(INSIDE.w - WORDS.values - 16).truncate().child(about)))
      .child(right("Author’s URL:", WORDS.url));
    if (address)
      pane = pane.child(
        place(
          WORDS.values,
          WORDS.url,
          link
            ? geneva(div())
                .id("au-prefs-url")
                .max_w(INSIDE.w - WORDS.values - 16)
                .truncate()
                .text_color(active ? LINK : ink)
                .border_b(1)
                .border_color(active ? LINK : ink)
                .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
                .on_click(() => void exec(appWindow()?.platform === "macos" ? "open" : "xdg-open", [link], { timeout: 10000 }).catch((e) => console.log(`sosumi audion: cannot open ${link}: ${e}`)))
                .child(address)
            : geneva(div()).w(INSIDE.w - WORDS.values - 16).truncate().child(address),
        ),
      );

    const [strip, top] = this.tab(active);
    const inside = v_flex()
      .id(NAME)
      .w(INSIDE.w)
      .bg(C.g2)
      .track_focus(this.handle)
      .child(strip)
      .child(top)
      .child(div().flex().h(PANE.h).flex_none().child(cell(1, active ? C.g3 : C.g1)).child(cell(1, active ? C.white : C.g1)).child(pane).child(cell(1, active ? C.g4 : C.g1)).child(cell(1, active ? C.g6 : C.g1)))
      .child(line(cell(1, active ? C.g3 : C.g1), cell(1, C.g1), rest(active ? C.g4 : C.g1), cell(1, active ? C.g6 : C.g1)))
      .child(line(cell(1, C.g2), rest(active ? C.g6 : C.g2)))
      // Cancel, and Save in the ring that Return presses, at the right under the pane.
      .child(
        div()
          .relative()
          .h(INSIDE.h - 31 - 3 - PANE.h - 2)
          .w_full()
          .flex_none()
          .child(div().absolute().right(14 + 64 + 13).top(11).child(pushButton("au-prefs-cancel", "Cancel", { width: 58, disabled: !active, onClick: () => this.shut() })))
          .child(div().absolute().right(11).top(8).child(defaultButton("au-prefs-save", "Save", { width: 58, disabled: !active || !face, onClick: () => this.save() }))),
      )
      .on_key_down((e, cx) => {
        if (keyOf(e) === "enter" || keyOf(e) === "return") this.save();
        else if (keyOf(e) === "escape" || keyOf(e) === "cmd-.") this.shut();
        else if (keyOf(e) === "down" || keyOf(e) === "up") {
          const next = Math.min(faces.length - 1, Math.max(0, at + (keyOf(e) === "down" ? 1 : -1)));
          if (faces[next]) {
            S.chosen = faces[next].id;
            list.reveal(next);
            setShared(key("tick"), Date.now());
          }
        } else if (!audionKey(e)) return; // the keys of Audion's menus
        cx.stop_propagation();
        cx.notify();
      });
    const body = div().border_t(1).border_l(1).border_color(C.white).child(div().border_b(1).border_r(1).border_color("#aaaaaa").child(inside));
    return list
      .follow(framed({ id: "au-prefs", title: "Preferences", active, grab: (bar) => floatHandle(bar, NAME) }, body).w(AUDION_PREFS_WIDTH))
      .on_size_change((s) => noteFloat(NAME, s))
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.handle.focus();
      });
  }
}
