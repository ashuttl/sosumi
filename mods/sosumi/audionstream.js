// Audion's File > Open Stream…: a box that asks for an address and plays what is there. Audion's help
// (reference/audion/help/ne/ne10.htm, mu/mu10.htm) says what it was: "Allows you to enter the URL of a
// streaming MP3 server, or click to open the Stream Guide window", and "Type in the streaming server's
// address. Click Open". So: a field, a button for the Stream Guide, Cancel and Open.
//
// FROM MEMORY, NOT MEASURED: there is no capture of the real box yet (it is among those wanted:
// reference/audion/README.md). Its size, its sentence and where its buttons stand are ours, in the manner
// of the mod's other small boxes (Acrobat Reader's Go To Page, which is measured).
//
// Here the address may be anything cliamp can play from: a station, a .pls or .m3u, a podcast's feed, a
// sound file on a server. The address last opened is there the next time, selected.

import { div } from "gpui-kit";
import { InputState, Input } from "gpui-base";
import { props, run, checking, openOverlay } from "herdr";
import { C, largeFamily, charcoal, closeOverlay, dialog, DIALOG_FRAME, shared } from "./kit.js";
import { pushButton, defaultButton, RING } from "./controls.js";

const BOX = { w: 340, h: 104 };
const LAST = "sosumi.audion.stream"; // the address last opened

/** A string as a command's name carries it: the hex of its bytes (as bin/audion sends a path). */
export const hexOf = (s) => encodeURIComponent(String(s)).replace(/%([0-9A-F]{2})|([^%])/g, (_m, h, ch) => (h ? h.toLowerCase() : ch.charCodeAt(0).toString(16).padStart(2, "0")));

/** Brings the box up. Not from render. */
export function askStream() {
  openOverlay({ mod: "sosumi", kind: "dialog", frame: "none", width: BOX.w + DIALOG_FRAME.w, props: { role: "audion-stream", value: String(shared(LAST) ?? "") } });
}

export default class AudionStream {
  init(_p, cx) {
    const p = props() ?? {};
    this.id = p.overlay;
    this.text = String(p.value ?? "");
    if (!cx || checking()) return;
    this.input = InputState.new({ value: this.text });
    const select = () => this.text && this.input.set_selected_range({ start: 0, end: this.text.length });
    select();
    this.input.on("change", () => {
      this.text = this.input.value();
      cx.notify();
    });
    this.input.on("submit", () => this.open());
    const again = () => {
      this.input.focus();
      if (this.input.value() === String(p.value ?? "")) select();
    };
    again();
    cx.timer.after(150, again);
    cx.timer.after(600, again);
  }

  open() {
    const address = this.text.trim();
    if (!address) return;
    closeOverlay(this.id);
    run(`sosumi.audion-stream-${hexOf(address)}`);
  }

  render() {
    const cancel = () => closeOverlay(this.id);
    const guide = () => {
      closeOverlay(this.id);
      run("sosumi.audion-guide");
    };
    let field = div().absolute().left(12).top(32).w(BOX.w - 24).h(22).border(1).border_color(C.black).bg(C.white).overflow_hidden();
    if (this.input)
      field = field.child(
        Input.new(this.input)
          .absolute()
          .left(3)
          .top(2)
          .w(BOX.w - 34)
          .h(16)
          .bg("#00000000")
          .font_family(largeFamily())
          .text_size(12)
          .line_height("16px")
          .text_color(C.black),
      );
    const body = div()
      .relative()
      .w(BOX.w)
      .h(BOX.h)
      .child(charcoal(div()).absolute().left(12).top(10).whitespace_nowrap().child("Address of the stream to open:"))
      .child(field)
      .child(div().absolute().left(12).top(68).child(pushButton("au-stream-guide", "Stream Guide", { width: 100, onClick: guide })))
      .child(div().absolute().left(BOX.w - 12 - 62 - 12 - 62).top(68).child(pushButton("au-stream-cancel", "Cancel", { width: 62, onClick: cancel })))
      .child(div().absolute().left(BOX.w - 12 - 62 - RING).top(68 - RING).child(defaultButton("au-stream-open", "Open", { width: 62, disabled: !this.text.trim(), onClick: () => this.open() })));
    return dialog({ id: "au-stream", title: "Open Stream" }, body)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => {
        if (e.key !== "escape") return;
        cancel();
        cx.stop_propagation();
      });
  }
}
