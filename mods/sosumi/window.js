// A pane's header (the layout's pane header), shown when a tab is split:
// each pane inside the tab's window gets a bar with its name at the left.
// The focused pane's bar has black text and its boxes: close on the left
// (closes the pane: into the Trash, if something runs in it) and zoom on the right (shows only this pane, or all again;
// double-click does the same). The others are gray until clicked.
// Right-click is the pane's menu. The dotted patch in the middle is where
// Herdr's own handle appears on hover, for dragging the pane to a new place.
//
// A tab's only pane has no header: the window's own title bar (frame.js) is
// its title. These bars have no stripes, so the window's title bar stays the
// one that looks like a title bar; and no collapse box, because Herdr has no
// way to roll a single pane up.

import { panes, props, run, home, window as appWindow } from "herdr";
import { titleBar, paneTitle, popMenu, inFront, closePane } from "./kit.js";
import { paneMenu } from "./termmenu.js";

export default class PaneWindow {
  init() {}

  render() {
    const id = props()?.pane;
    const p = panes().find((x) => x.pane === id);
    const zoom = () => run("pane.zoom", { pane: id });
    return titleBar({
      id: `pw-${id}`,
      title: paneTitle(p, home()),
      // The focused pane's header is in front only while the window it is in is.
      active: Boolean(p?.focused) && inFront("main"),
      onClose: () => closePane(id), // to the Trash, if something runs in it (kit.js)
      onZoom: zoom,
      onClick: () => run("pane.focus", { pane: id }),
      onDouble: zoom,
      // The same menu as a right-click in the pane's terminal (termmenu.js).
      onRight: (e) => popMenu(paneMenu({ pane: id, terminal: p?.terminal ?? null }), e),
    }).size_full();
  }
}
