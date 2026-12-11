// Sosumi: a Mac OS 9 layout for Herdr, all in this one mod, in roles.
// The layout and overlays give each copy props { role }:
//   menubar  the menu bar: Apple menu, menus, clock, application menu
//   spaces   the Spaces palette (a utility window): a button per space
//   agents   the Agents palette: a button per agent, by how it is doing
//   frame    the window around the shown space: title bar, edges, shadow
//   tabs     the space's tabs, as a tab control inside the window
//   status   the bar along the window's bottom, with the grow box
//   drag     the see-through overlay that follows a move or a resize
//   window   a pane's header inside that window, when a tab is split
//   menu     a pull-down or pop-up menu
//   about    About This Computer (a window of the window manager's, as the folder windows are)
//   control-panels  the Control Panels folder, open (a Finder window)
//   appearance      the Appearance control panel: the desktop's picture
//   sticky          one of Stickies' notes (stickies.js is the program)
//   alert           a question to answer first (Cancel, or go ahead)
//
// Notes and folder windows are opened by the window manager (wm.js), whole
// when in front and otherwise as the pieces of them that nothing in front
// covers: this file clips each to its piece.
//   note-info       Stickies' Note Info box: when a note was made and changed
//   text-style      Stickies' Text Style box: the font and size a note is written in
//   calculator      the Calculator, a program with one small window
//   puzzle          the Puzzle, likewise: System 7's, the Apple logo in fifteen pieces (puzzle.js)
//   desk     the desktop down the right of the screen, and its icons; and the Control Strip (strip.js)
//   terminal-menu   a terminal's contextual menu. Herdr opens it without a role, with props
//                   { tab: "pane", target } (the layout's "terminal_menu"): see termmenu.js
//   toast    a notification. Herdr opens it without a role too, with props { title, body,
//            level, ... } (the layout's "toast"): see toast.js
//   rename   the box that asks for a tab's or a space's name
//   files    a disk's window or a folder's: a Finder list (props { win }: which window, finderwin.js)
//   simpletext   SimpleText, with a file from that list in it to read
//   pictureviewer  PictureViewer, a window for each picture opened from that list (pictureviewer.js, docwin.js)
//   pv-about     About PictureViewer
//   acrobat      Acrobat Reader 4.0, a window for each PDF (acrobat.js, docwin.js)
//   ar-about     About Acrobat Reader
//   zoom-rects   the outlines that grow from an icon to the window it opens
//   date-time    the Date & Time control panel: how the menu bar's clock is written
//   changes      Changes: what git says has changed in the shown space, and the Commit button
//   audion       Audion, the music player: its control window, which is a face (audion.js)
//   audion-guide Audion's Stream Guide: cliamp's sources and one's own stations, as a playlist window (audionguide.js)
//   audion-prefs Audion's Preferences: the face is chosen there (audionprefs.js)
//   page-setup   LaserWriter 8's Page Setup box, for SimpleText and BBEdit: the dogcow's (pagesetup.js)
//   trash        the Trash, open: the closed tabs in it, as a Finder list (trashwin.js; trash.js keeps them)
//
// Fonts are in fonts/ (baked pixel fonts; see the notes kept with their
// sources). Icons and metrics.js are written by make_assets.py.

import { View, div } from "gpui-kit";
import { props, run, closeOverlay } from "herdr";
import { genOf, noteSize, isShown, sayReady } from "./wm.js";
import { pressBehind, heardBehind } from "./drag.js";
import { zoom } from "./kit.js";
import { isFinderWindow } from "./finderwin.js";
import { pressedBehind } from "./files.js";
import MenuBar from "./menubar.js";
import Spaces from "./spaces.js";
import Agents from "./agents.js";
import Status from "./status.js";
import Drag from "./drag.js";
import Frame from "./frame.js";
import PaneWindow from "./window.js";
import Tabs from "./tabs.js";
import Menu from "./menu.js";
import About from "./about.js";
import Folder from "./folder.js";
import Desk from "./desk.js";
import Appearance from "./appearance.js";
import Sticky from "./sticky.js";
import Alert from "./alert.js";
import NoteInfo from "./noteinfo.js";
import Calculator from "./calculator.js";
import Puzzle from "./puzzle.js";
import AudionGuide from "./audionguide.js";
import TerminalMenu from "./termmenu.js";
import Toast from "./toast.js";
import Rename from "./rename.js";
import Files from "./files.js";
import SimpleText from "./simpletext.js";
import BBEdit from "./bbedit.js";
import BBDialog from "./bbdialog.js";
import BBAbout from "./bbabout.js";
import ZoomRects from "./zoomrects.js";
import DateTime from "./datetime.js";
import Changes from "./changes.js";
import TextStyle from "./textstyle.js";
import Audion from "./audion.js";
import AudionPrefs from "./audionprefs.js";
import AudionStream from "./audionstream.js";
import TrashWindow from "./trashwin.js";
import PageSetup from "./pagesetup.js";
import PictureViewer, { PictureAbout } from "./pictureviewer.js";
import Acrobat, { AcrobatAbout, AcrobatGoTo, AcrobatFind } from "./acrobat.js";
import GetInfo from "./getinfo.js";
import TextFind from "./textfind.js";

const ROLES = { "get-info": GetInfo, "text-find": TextFind, acrobat: Acrobat, "ar-about": AcrobatAbout, "ar-goto": AcrobatGoTo, "ar-find": AcrobatFind, pictureviewer: PictureViewer, "pv-about": PictureAbout, menubar: MenuBar, spaces: Spaces, agents: Agents, status: Status, drag: Drag, frame: Frame, window: PaneWindow, tabs: Tabs, menu: Menu, about: About, "control-panels": Folder, desk: Desk, appearance: Appearance, sticky: Sticky, alert: Alert, "note-info": NoteInfo, calculator: Calculator, puzzle: Puzzle, "terminal-menu": TerminalMenu, toast: Toast, rename: Rename, files: Files, simpletext: SimpleText, bbedit: BBEdit, "bb-dialog": BBDialog, "bb-about": BBAbout, "zoom-rects": ZoomRects, "date-time": DateTime, changes: Changes, "text-style": TextStyle, audion: Audion, "audion-prefs": AudionPrefs, "audion-guide": AudionGuide, "audion-stream": AudionStream, trash: TrashWindow, "page-setup": PageSetup };

// How tall a window's title bar is, from the window's top, for a press on one that is behind (below): a
// note's nine px inside its edge, the Calculator's, and a Platinum window's. And how much of its measured
// size is shadow, which a drag's outline leaves out (floatHandle, in drag.js). Audion's face has no title
// bar: the whole of it moves it.
const barOf = (name) => (name.startsWith("sticky-") ? { h: 10, shadow: 0 } : name === "calculator" || name === "puzzle" ? { h: 19, shadow: 0 } : name === "audion" ? { h: 100000, shadow: 0 } : { h: 22, shadow: 1 });

const MANAGED = ["get-info", "acrobat", "pictureviewer", "sticky", "control-panels", "appearance", "calculator", "puzzle", "about", "files", "simpletext", "bbedit", "date-time", "changes", "audion", "audion-prefs", "audion-guide", "trash"];

export default class Sosumi extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    // Herdr opens the layout's terminal menu and its notifications itself, and gives them no role.
    const R = ROLES[pr.role ?? (pr.tab === "pane" ? "terminal-menu" : pr.level !== undefined || pr.title !== undefined ? "toast" : "")];
    this.role = R ? new R() : null;
    this.wm = pr.wm ?? null;
    // A note or a folder window that the window manager did not open (one left from before there was a
    // window manager, when the mod is put in place while Herdr runs): it closes itself, as an old showing.
    if (!this.wm && MANAGED.includes(pr.role)) this.wm = { name: "", gen: -1 };
    this.overlay = pr.overlay;
    this.role?.init?.(pr, cx);
    // One of the window manager's windows (wm.js): when it sees that it is no longer the latest showing
    // of its window, it closes itself.
    if (this.wm)
      cx.timer.every(60, () => {
        if (this.stale) closeOverlay(this.overlay);
      });
  }

  render(cx) {
    if (!this.role) return div().child(`sosumi: no role "${props()?.role}"`);
    const wm = this.wm;
    if (!wm) return this.role.render(cx);
    // The showing to draw is not always the latest: what has just been opened draws itself unseen first,
    // and what it replaces goes on showing until all of it has (wm.js). Unseen, it is as it will be, only
    // clear, so that it has its size and its pictures when it is shown.
    const latest = genOf(wm.name);
    const on = isShown(wm.name, wm.gen, latest);
    this.stale = !on && latest !== wm.gen;
    if (!this.stale && !this.said) {
      this.said = true;
      sayReady(wm.name, wm.gen);
    }
    if (this.stale) return div();
    const el = this.role.render(cx);
    const z = zoom(); // the zoom this is drawn at, and so the one its size is measured at (wm.js: noteSize)
    // The front window: whole, and working. A folder window says how big it is, for when it is behind.
    if (wm.top) {
      if (wm.name.startsWith("sticky-")) return on ? el : div().opacity(0).child(el);
      return div()
        .when(!on, (d) => d.opacity(0))
        .child(el)
        .on_size_change((s) => noteSize(wm.name, s, z));
    }
    // A window behind: a press anywhere on it brings it to the front. On its title bar the same press, kept
    // down and moved, also drags it, as in Mac OS 9 (drag.js: pressBehind); anywhere else it does no more.
    const p = wm.piece;
    const press = heardBehind(
      div()
        .id(`wm-press-${wm.name}`)
        .absolute()
        .top(0)
        .left(0)
        .size_full()
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          run(`sosumi.wm-front-${wm.name}`);
          // In a Finder window the same press also chooses what is under it, as it did (files.js).
          if (isFinderWindow(wm.name)) pressedBehind(wm.name, e);
          // Where in the window the press is: this sheet covers the piece, which starts (dx, dy) inside it.
          const bar = barOf(wm.name);
          const origin = { x: p?.dx ?? 0, y: p?.dy ?? 0 };
          if (e.local_position && origin.y + e.local_position.y / zoom() < bar.h) pressBehind(wm.name, e, origin, bar.shadow);
        }),
    );
    // Not yet measured: all of it.
    if (!p)
      return div()
        .relative()
        .when(!on, (d) => d.opacity(0))
        .child(el)
        .child(press)
        .on_size_change((s) => noteSize(wm.name, s, z));
    // The part of it that nothing in front covers.
    return div()
      .relative()
      .w(p.w)
      .h(p.h)
      .overflow_hidden()
      .when(!on, (d) => d.opacity(0))
      // The window itself, in a row that leaves it its own size, says how big it is here too. The size its
      // pieces were cut to may be one brought from another zoom (wm.js: sizeAt), which can be a pixel or
      // three out (About This Computer, 1 to 1.3: 378 tall by the sum, 381 drawn), and the pieces are then
      // cut again to this one.
      .child(
        div()
          .absolute()
          .left(-p.dx)
          .top(-p.dy)
          .w(p.W)
          .flex()
          .items_start()
          .child(
            div()
              .flex_none()
              .child(el)
              .on_size_change((s) => noteSize(wm.name, s, z)),
          ),
      )
      .child(press);
  }

  async close(cx) {
    this.role?.close?.(cx);
  }
}
