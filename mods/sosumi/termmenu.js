// A terminal's contextual menu: what a right-click in a terminal brings up
// (the layout names this mod as its "terminal_menu"), and a right-click on a
// pane's header. Herdr's items, in a Platinum menu at the pointer.
//
// Herdr opens the layout's terminal menu itself, as a pop-up of its own with
// props { tab: "pane", target: { pane, terminal }, overlay }, and draws its
// own frame round it. So this role shows nothing there: it puts that pop-up
// away at once and opens one of ours (the menu role) in its place, which
// comes up at the pointer as any contextual menu here does.

import { div } from "gpui-kit";
import { props, terminals, panes, closeOverlay } from "herdr";
import { openMenu } from "./kit.js";

/** The items for a pane (target: { pane, terminal }). */
export function paneMenu(target) {
  const tg = target ?? {};
  const all = terminals();
  const term = tg.terminal ? all.find((t) => t.address === tg.terminal) : null;
  // A sub-agent that was given a pane can go back under its parent, still running.
  const parent = term?.parent ? all.find((t) => t.address === term.parent) : null;
  // A program that takes the mouse can be sent right-clicks too; Shift and a right-click is always this menu.
  const toProgram = term?.labels?.["herdr.right-click"] === "program";
  // A terminal shown outside a tab has no pane to split, zoom or close.
  const pane = panes().find((p) => p.pane === tg.pane);
  const item = (label, command, args) => ({ label, shortcut: null, act: { run: [command, args] } });
  const groups = [
    pane ? [item("Split Right", "pane.split", { direction: "right", pane: tg.pane }), item("Split Down", "pane.split", { direction: "down", pane: tg.pane }), item(pane.zoomed ? "Show All Panes" : "Zoom", "pane.zoom", { pane: tg.pane })] : [],
    [
      ...(term ? [toProgram ? item("Right-Click Opens This Menu", "terminal.right_click", { terminal: term.address, to: "menu" }) : item("Send Right-Clicks to the Program", "terminal.right_click", { terminal: term.address, to: "program" })] : []),
      ...(term && parent ? [item(`Send Back to ${parent.name || parent.address}`, "terminal.park", { terminal: term.address })] : []),
    ],
    pane ? [{ label: "Close Pane", shortcut: null, act: { closePane: tg.pane } }] : [], // to the Trash, if something runs in it (kit.js)
  ].filter((g) => g.length);
  return groups.flatMap((g, i) => (i ? [{ sep: true }, ...g] : g));
}

export default class TerminalMenu {
  init() {
    const p = props() ?? {};
    const items = paneMenu(p.target);
    if (p.overlay) closeOverlay(p.overlay);
    if (items.length) openMenu(items);
  }

  render() {
    return div();
  }
}
