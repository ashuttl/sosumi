# Sosumi

Herdr as a Mac OS 9 application would have been built. A menu bar runs along the top of the
screen, with the Apple menu at its left and the clock and the application menu at its right.
Under it is a desktop with a disk, a Control Panels folder, the folders you are working in and
the Trash on it. The space you are in is a Platinum document window on that desktop: pinstriped
title bar, a tab control for its tabs, your terminals inside, a status bar and a grow box. Two
floating palettes list your spaces and your agents, and the Control Strip sits at the foot of
the screen. Everything is drawn in baked one-bit pixel fonts and bitmaps measured from Mac OS
9.0, so it is sharp at whole zooms and nothing is smoothed.

![Sosumi](preview.png)

## What you see

Top to bottom, then what floats. Sizes are in the units Herdr's zoom multiplies.

- **Menu bar**, 24 px block (the bar itself 18 px of #dddddd, white line above, black below),
  Charcoal 12. Left: the six-colour Apple, then the menus of the program in front (Herdr: File,
  Edit, View, Window, Help). Right: the clock, a grip, and the application menu (the front
  program's 16 px icon and its name).
- **Desktop**: everything outside the window. Mac OS Default's pattern on #63639c until another
  is chosen. Icons down the right edge from the top, 8 px under the bar, 32 px in from the
  right, 64 px apart: this computer's disk (Macintosh HD), a disk for each other machine, the
  Control Panels folder (an alias: arrow badge, slanted name), your home folder (likewise), then
  one plain folder for each folder a tab is working in (a folder with a network cable if it is on
  another machine), twelve at most. Names in Geneva 10 on #d0d0e1. The Trash stands 32 px in
  from the right and 36 up from the bottom.
- **The window**: title bar 22 px with twelve pinstripes, close box at the left, zoom and
  collapse boxes at the right, the space's name in Charcoal 12 at the centre; left edge 6 px,
  right and bottom 7 px (a one-px shadow). Greys #ffffff to #555555 in eleven steps
  (#eeeeee, #dddddd, #cccccc, #bbbbbb, #aaaaaa, #999999, #777777, #555555, #333333, black).
  Behind another window it is flat #dddddd with a gray title and no stripes or boxes.
  - **Tabs**, 29 px: a Mac OS 9 tab control with slanted ends. The chosen tab ends in an ×; a
    short + tab follows the last.
  - **Terminals**: the tab's panes, Herdr's own tiling, terminal padding 6 by 4, black on white in Monaco
    Pixel 9 by default. In a split tab each pane has a header (its name in Geneva 10, a patch of raised
    dots where Herdr's drag handle is, small close and zoom boxes) and a black line round it;
    the bars between panes are the border's gray.
  - **Status bar**, 15 px: two bevel buttons (split right, split down), the space's machine and
    how its agents are doing, the focused terminal's folder and branch at the right, then the
    grow box.
- **Spaces palette** and **Agents palette**: utility windows 204 px wide (44 as icons only) with
  a dotted title bar in Geneva 10 bold, a close box, a zoom box and a collapse box. Rows are
  bevel buttons: the shown space pressed in; an agent's row names its space and tab.
- **Control Strip**, 24 px tall at the bottom left: an end box, a left arrow, modules, a right
  arrow and a tab. Modules: Battery Monitor (laptops), Agents, Spaces, Audion's remote (CDStrip),
  Monitor BitDepth, Monitor Resolution, Sound Volume, Energy Settings, AppleTalk Switch.
- **Other windows**, opened from menus and icons, each a Mac OS 9 window of its kind: Finder list
  windows, Get Info, Control Panels, Appearance, Date & Time, About This Computer, Changes, the
  Trash, Stickies' notes, Calculator, Puzzle, SimpleText, BBEdit, Audion, and a window for every
  picture open in PictureViewer and every PDF open in Acrobat Reader.

## How it behaves

- **Agent status.** Working is #f5821f, blocked #dd0806, done #0000d4, idle shows nothing. It
  is a 7 px diamond, the red one blinking (0.9 s): on the agent's tab, on its row in the Agents palette, in the application
  menu's list, and beside the application menu's icon while any agent wants you. The
  Agents palette orders by priority (blocked, done, working, idle; latest change first) or by
  space. The Control Strip's Agents module shows two faces and a count, red while any is blocked.
  The status bar says "2 working" and the like.
- **Menus** work as Mac OS 9's: press a title, keep the button down, move to an item, let go; or
  click, then click an item. The chosen item flashes three times. Submenus open beside their
  item. A right-click gives a contextual menu on the desktop, an icon, a space, an agent, a tab,
  a pane header, a Finder row and in a terminal.
- **The window**: drag the title bar to move it, the grow box to size it (a dotted outline
  follows); the zoom box sizes it to the screen less room for the palettes and the strip, and
  back; the collapse box, or a double-click on the title bar, rolls it up. The close box closes
  the space, behind an alert.
- **Tabs**: click to choose, double-click the chosen one to rename, drag one onto another to
  reorder (a black line shows the side), × closes. The + tab's menu starts a terminal or an
  installed agent.
- **Programs and layers.** The program in front owns the menu bar and names the application
  menu: Herdr, the Finder (desktop, disk and folder windows, control panels, About, the Trash),
  Appearance, Date & Time, Stickies, Calculator, Puzzle, SimpleText, BBEdit, PictureViewer, Acrobat
  Reader, Audion. A press on a window brings its
  program's windows forward; a press on the desktop brings the Finder forward and puts the
  palettes away until Herdr is pressed again.
- **Palettes**: drag by the title bar (they snap to the window and to each other), collapse,
  zoom to icons only; one that grows pushes the one stacked under it down. Drag a space's row to
  reorder. Window > Arrange Windows and Palettes puts window and palettes in order, and while
  they stay so they are arranged again whenever Herdr's window changes size or the zoom changes.
- **The Finder**: double-click a disk or folder to open a list window (zoom rectangles grow
  from the icon). In a list: triangles open folders in place, a header click sorts, a header's
  edge is dragged to size its column, a row is dragged onto a folder, a window or a terminal
  (which types its path), folders spring open under a held drag, a click on a name renames,
  Edit > Undo takes back the last move or rename. System folders and folders a terminal is
  working in cannot be moved or renamed. A double-clicked file opens in SimpleText, or in BBEdit
  if it is code, in PictureViewer if it is a picture, in Acrobat Reader 4.0 if it is a PDF (its
  pages drawn by poppler), or plays in Audion if it is sound. Drag a rectangle on the desktop to select
  icons.
- **The Trash**: closing a tab or pane with something running in it sends it to the Trash still
  running, without asking. Open the Trash for the list; selecting one and choosing File > Put Away restores it; Special >
  Empty Trash… ends them all, after an alert. A tab holding only an idle shell closes at once.
- **Stickies' welcome notes**: the first time the layout comes up, seven notes come up over
  it, in front, each in a colour and a type of its own and standing by what it is about (the
  Apple menu, the desktop's icons, the palettes, the Trash, the Control Strip, Stickies itself,
  and a welcome). Once only, and not for someone who has notes already. A click on a terminal
  puts them behind, as it does any notes. Help > Sosumi’s Welcome Notes puts back whichever
  have been thrown away.
- **Control panels**: Appearance, with Mac OS 9's six tabs (Themes: its 25, each setting the
  colours, the desktop picture and the system font together; Appearance: Highlight Color,
  Variation and which Herdr layout; Fonts: the large system font and the views font; Desktop: a
  pattern or a picture; Sound: the Platinum sound effects; Options: Smart Scrolling, and
  double-click a title bar to collapse), Date & Time (how the menu bar clock is written), and
  Herdr Settings, Sound and Software Update, which open Herdr's own settings.
- **Control Strip**: each module brings up a small menu over itself. Drag the tab to shorten the
  strip to whole modules, then the arrows scroll; click the tab to shut it.
- **View menu**: terminal font (Monaco 9 to 14, ProFont 9, 10 and 12, Courier 10 and 12, or
  Smooth Type for the font in Herdr's settings), Dark Terminal or White Terminal, the three exact sizes.
- **Keys**: every `sosumi.*` command can be bound in `keys.json`, among them `sosumi.menu-file`
  (and `-apple`, `-edit`, `-view`, `-window`, `-help`, `-application`), `sosumi.arrange`,
  `sosumi.spaces`, `sosumi.agents`, `sosumi.zoom`, `sosumi.shade`, `sosumi.size-100` (150, 200),
  `sosumi.strip`, `sosumi.stickies`, `sosumi.close-pane`.

## Built from

- **Layout** `layouts/sosumi.json`: `titlebar: "none"`, `resizable: false`, theme `sosumi`, the white
  terminal (`sosumi-dark` is the dark one), `font: "Monaco Pixel 9"`, `ui_font: "Charcoal Pixel 12"`, `terminal_menu: "sosumi"`,
  `toast: "sosumi"`, and the desktop as the root's `background`. Node tree, every block the mod
  `sosumi` with `props.role`:

  ```
  root (column)
    menubar            24 px   role menubar
    screen (row)
      desk-left        8 px    role desk, side left
      desk-mid (column)
        desk-top       8 px    role desk, side top
        win (column)
          win-top      22 px   role frame, part title
          win-body (row)
            win-left   6 px    role frame, part left
            win-inner (column)
              tabs     29 px   role tabs
              main             the panes
              status   15 px   role status
            win-right  7 px    role frame, part right
          win-bottom   7 px    role frame, part bottom
          win-rest             role desk, side under (shown when rolled up)
        desk-bottom    30 px   role desk, side bottom
      desk-right       212 px  role desk, side right (whatever the window's place leaves)
  ```

  The window is moved and sized by resizing the four desk blocks (`layout.resize`), and rolled
  up by hiding `win-body` and showing `win-rest` (`layout.hide`, `layout.show`).
- **Mod** `mods/sosumi` (`mod.json`: `{ "place": "none" }`), one entry (`main.js`) that picks a
  class by `props.role`. Besides the layout's roles: `spaces`, `agents` (palettes), `menu`,
  `alert`, `rename`, `drag` (the outline that follows a move), `window` (a pane's header),
  `zoom-rects`, and the windows `files`, `get-info`, `control-panels`, `appearance`, `date-time`,
  `about`, `changes`, `trash`, `sticky`, `note-info`, `text-style`, `calculator`, `puzzle`,
  `simpletext`, `text-find`, `page-setup`, `bbedit`, `bb-dialog`, `bb-about`, `pictureviewer`,
  `pv-about`, `acrobat`, `ar-about`, `ar-goto`, `ar-find`, `audion`, `audion-guide`,
  `audion-prefs`. Herdr opens the terminal menu and toasts itself, with no role. All of these
  are overlays (`openOverlay`, `frame: "none"`). Two of Herdr's own mods are opened from menus
  (`mod.open`): `picker` (Chooser…) and `machine-add` (Add Machine…).
- **A window manager of its own** (`wm.js`): Herdr draws the overlay opened last on top, so a
  window behind another is drawn as the pieces of it nothing covers, each piece an overlay
  clipped to its rectangle, and reopened when the order changes.
- **`herdr` functions**: `props`, `run`, `window`, `spaces`, `panes`, `agents`, `terminals`,
  `machines`, `layout`, `layouts`, `settings`, `keys`, `updates`, `knownAgents`, `setAgentOrder`,
  `shared`, `setShared`, `nextCommand`, `openOverlay`, `closeOverlay`, `checking`, `exec`, `hc`,
  `home`, `appHome`, `readTextFile`, `writeTextFile`, `pickFiles`.
- **Commands run**: `space.select`, `space.new`, `space.move`, `space.rename`, `space.close`,
  `space.next`, `space.prev`, `tab.select`, `tab.new`, `tab.close`, `tab.move`, `tab.rename`,
  `tab.next`, `tab.prev`, `pane.focus`, `pane.split`, `pane.zoom`, `pane.close`, `agent.focus`,
  `terminal.park`, `terminal.keep`, `terminal.peek`, `terminal.kill` (the Trash),
  `terminal.copy`, `terminal.paste`, `terminal.select_all`, `terminal.search`, `terminal.pin`,
  `terminal.right_click`, `layout.resize`, `layout.hide`, `layout.show`, `layout.switch`,
  `mod.open`, `window.minimize`, and from the menus Herdr's own `app.*` commands (`settings`,
  `help`, `palette`, `welcome`, `whats_new`, `feedback`, `check_updates`, `update`,
  `update_core`, `zoom_in`, `zoom_out`, `zoom_reset`, `hide`, `hide_others`, `show_all`,
  `quit`).
- **Programs run** (`exec`): `git`; `sh`, `ls`, `stat`, `mkdir` for the Finder and the editors;
  `lp` to print; `pdfinfo` and `pdftoppm` (poppler) for Acrobat Reader; ImageMagick for
  pictures; `cliamp` for Audion if installed. On macOS `osascript`, `open`, `sips`, `afplay`,
  `caffeinate`, `pmset`, `ioreg`, `xattr`. On Linux `/sys/class/power_supply`, `/proc/meminfo`,
  `systemd-inhibit`, `xdg-open`, `canberra-gtk-play`, `pw-play` or `paplay` for sounds,
  `setfattr` and `getfattr` for Finder labels, `zenity`, `kdialog`, `yad` or `hyprpicker` to
  pick a colour, and once at start `hyprctl`, `swaymsg`, `niri` or `xrdb` for the display's
  scale.
- **Art**: `fonts/` holds 95 baked pixel fonts (Charcoal 12; Chicago 12; Geneva 9 to 24 and a
  slanted 10; Monaco 9 to 14; ProFont; New York, Palatino, Times, Helvetica, Courier, Symbol,
  Capitals, Gadget, Hoefler Text, Sand, Skia, Techno, Textile), every glyph a set of whole
  pixels at its one size. `icons/` holds about 600 SVGs transcribed pixel for pixel from Mac OS
  9 captures. `desktop-patterns/` are Mac OS 9's, and `desktop-pictures/` are its desktop
  pictures, most of them in Stephen Hackett's remasters from 512 Pixels. `themes/` holds a
  picture of each of its 25 themes, and `sounds/platinum/` its Platinum sound effects.
  `audion/faces/` holds three Audion faces; `audionface.js` makes another ready from a folder in
  Panic's form (ImageMagick), into `audion-faces/` beside the mods. `audion/panic-faces.json` lists
  every face in Panic's archives by name and by where its bytes lie, so that Get More Faces can fetch
  one alone (`bin/audion-fetch`, with `curl` and `perl` or `python3`); no face of Panic's is in the mod
  but the two Audion 3 came with. `audion-fonts.js` has the measures of the fonts a face's text is set in. `bin/` has `simpletext`, `bbedit`,
  `pictureviewer`, `acrobat`, `audion` and `audion-face`, shell scripts that open a file from a terminal.

## Watch out

- **Whole pixels.** Herdr rounds sizes to whole device pixels and draws a 1 px line a whole
  number of pixels thick. At in-between zooms a part of each strip must take up the difference,
  and a drawing made of 1 px rows must give each row its own pixels, or seams and gaps show.
  Herdr darkens the last row and column of a scaled picture: every icon carries a margin that
  repeats its edge and is shown with it cut off.
- **Pixel fonts only at their size.** A baked font is sharp at the size in its name and nowhere
  else; bold is the plain font drawn twice a px apart. Herdr loads a mod's fonts at start, so a
  new font needs a restart. They hold Mac OS Roman's characters only; box-drawing in a terminal
  comes from another font.
- **Overlays.** The one opened last is on top, and one cannot stand within 48 px of the window's
  foot, which is why the Control Strip is drawn on the desktop and lies behind the main window.
  A press is heard only by the overlay under it: a drag must be handed to a full-screen overlay
  at once, and a release it does not hear has to be noticed from the next moves.
- **Shared values are current only in a render.** Read them there and keep what was read for
  commands and timers. Every copy of the mod shares its modules, so module state is shared too.
- **Sizes are measured a frame late.** Place things from the screen's edges, not from measured
  sizes, or they flicker.
- **Limits**: twelve folder icons on the desktop; SimpleText and BBEdit change files up to 256 K
  on this computer only (others are read-only); one document at a time in each; Audion's remote
  lists thirty items.
- **Does nothing yet**: BBEdit's marks button and several of its options; the Save box's New,
  Eject and stationery controls; Audion's volume, Info and mode buttons. They are drawn dimmed.
- **Assumes**: `git` for Changes and the status bar's branch; `cliamp` for Audion; poppler
  (`pdfinfo`, `pdftoppm`) for Acrobat Reader; ImageMagick (or `sips` on a Mac) to turn a picture
  and, on Linux, to place a desktop picture. Without one, an alert says what to install. Nothing
  has been tried on Windows.

## Done when

- `herdr-app check mods/sosumi` passes and `herdr-app status` shows `"layout": "sosumi"` with
  no errors.
- A shot at zoom 1 shows the menu bar, the window with twelve unbroken pinstripes, the tabs, the
  status bar, both palettes, the desktop icons, the Trash and the Control Strip; at zoom 1.5 and
  2 there is no seam under the title bar or round the tabs.
- Pressing File, moving to an item and letting go chooses it, after three flashes.
- Dragging the title bar moves the window; the zoom box sizes it and puts it back; a
  double-click on the title bar rolls it up.
- An agent that stops to ask something shows a red diamond on its tab and its Agents row within
  a second or two, and a blinking diamond by the application menu.
- Double-clicking Macintosh HD opens a list window; a folder's triangle opens it in place; a
  text file double-clicked opens in SimpleText, and Save writes it.
- Closing a tab that is running a program puts it in the Trash, still running; File > Put Away
  restores it.
- After Window > Arrange Windows and Palettes, resizing Herdr's window moves the palettes with
  its right edge.
- Clicking the desktop makes the menu bar the Finder's; clicking the window makes it Herdr's.
