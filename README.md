# Sosumi

Sosumi makes the [Herdr](https://herdr.dev) terminal app look and work like Mac OS 9. Your
terminals live in a Platinum window with a menu bar above it. Around the window is a desktop with
your folders, a Trash, and a Control Strip.

The fonts, icons, desktop patterns, themes and sounds come from Mac OS 9's own files. Everything
else was measured, pixel by pixel, from Mac OS 9 running in an emulator. It behaves like Mac OS 9
too: a menu item flashes three times when you choose it, a window rolls up when you double-click
its title bar, and a folder springs open when you hold a file over it.

<p align="center">
  <i>“Beautiful. No words. They should’ve sent a poet.”</i> — <a href="https://bsky.app/profile/bbedit.bsky.social/post/3n425qlg4ys2c">BBEdit</a><br>
  <i>“Looks amazing and fun. Well done.”</i> — <a href="https://mastodon.social/@gruber/117763642999800477">John Gruber</a><br>
  <i>“Very weird!”</i> — <a href="https://mastodon.social/@siracusa/117739624615097986">John Siracusa</a>
</p>

![Sosumi the first time it comes up: Herdr's window with Stickies notes over it, saying what everything is](preview.png)

The first time you switch to it, Stickies notes explain what everything is. They go behind the
terminal when you click it. If you delete them and want them again, choose Help > Sosumi’s
Welcome Notes.

Here it is in use:

![A tour: a command in the terminal, a folder opened in the Finder, a file opened in BBEdit, and two themes chosen in the Appearance control panel](screenshots/tour.gif)

## What's in it

**Your terminals and agents.** The window is the space you are in, with its tabs along the top
and Herdr's splits inside. Two palettes beside it list your spaces and your agents. A diamond on
an agent's tab shows how it is doing: orange while it is working, blue when it is done, and
blinking red when it needs you.

**The Trash and the Finder.** If you close a tab while something is running in it, the tab goes
to the Trash and keeps running. To get it back, open the Trash, select it and choose File > Put
Away. Each space has a folder on the desktop. Double-click it to open a Finder window, where you
can browse, sort, rename and move files. Drag a file onto a terminal to paste its path.

![A Finder window on a project, and the Trash holding a closed tab](screenshots/finder.png)

**Programs in the Apple menu.** Audion 3 plays music files and streams, and wears its original
faces (more on those below). The Calculator is the one from Mac OS 9, and the Puzzle is the one from System 7.
About This Computer lists your spaces and how many terminals each one has. Stickies is there too.

![Audion, the Puzzle, the Calculator and About This Computer](screenshots/programs.png)

**Audion's faces.** Audion's window is a *face*: a picture of any shape with buttons, a display
and two lines of text. People made nearly nine hundred of them, and Panic has kept them all,
[converted](https://blog.panic.com/facing-forward/) to folders of PNGs so that they outlive the
Macs they were made for. Three come with Sosumi: Smoothface 2 and AudionEgg, as they came with
Audion 3, and Brushed Metal, which is Sosumi's own. For the rest, open Audion's Preferences and
press Get More Faces. Every face is listed by name, and each one is fetched from Panic's server
when you choose it. This needs ImageMagick. Each face still says who made it, in Preferences. A
face shows its text in the font its maker chose where Sosumi has that font, and in Geneva where
it has not.

You can make a face too. `mods/sosumi/audion/Making a Face.md` says how. Drop a face's folder
on Audion or on its Preferences window to add it, or run `mods/sosumi/bin/audion-face FOLDER`.

**Appearance.** The Appearance control panel has all 25 of Mac OS 9's themes. A theme changes the
colors, the desktop picture and the system font together, and you can also change each one
separately. Mac OS 9's desktop pictures are included, most of them in Stephen Hackett's
[5K remasters](https://512pixels.net/projects/mac-os-9-5k-wallpapers/) from 512 Pixels. The Sound
tab turns on Mac OS 9's Platinum sound effects. The terminal's font and
colors are in the View menu: Monaco, ProFont, Courier or your own font, on a white or a black
background.

![The Appearance control panel with the Golden Poppy theme, and a dark terminal in ProFont](screenshots/appearance.png)

**Editors and viewers.** Double-click a file in the Finder to open it. Code opens in BBEdit 5.1,
with syntax coloring. Other text opens in SimpleText. Both can save, revert and print. Pictures
open in PictureViewer and PDFs open in Acrobat Reader 4.0. You can also open a file from a
terminal with `mods/sosumi/bin/bbedit FILE`, or with `simpletext`, `pictureviewer` or `acrobat`
in the same folder.

![moof.py in BBEdit and a Read Me in SimpleText](screenshots/editors.png)

![A tech note in Acrobat Reader with its bookmarks, and a dogcow in PictureViewer](screenshots/reader.png)

There is more to find: the Control Strip's modules, the application menu at the top right,
right-click menus, and Window > Arrange Windows and Palettes.

## Installing

Ask your agent in Herdr to add this repo's layout. Or copy the files into `~/.config/herdr-app`
yourself:

```
cp layouts/sosumi.* ~/.config/herdr-app/layouts/
cp themes/sosumi*.json ~/.config/herdr-app/themes/
cp -R mods/sosumi ~/.config/herdr-app/mods/
```

Then run `herdr-app do layout.switch --name sosumi`. Press `ctrl-shift-l` to switch back to
another layout. To remove Sosumi, delete the files you copied.

What is in this repo:

```
layouts/sosumi.json, sosumi.svg         the layout, and its picture in Herdr's settings
themes/sosumi.json, sosumi-dark.json    terminal and panel colors
mods/sosumi/                            the mod that draws everything, with its fonts and icons
RECIPE.md                               a description an agent can rebuild the layout from
```

## Sharper type on a Mac

macOS font smoothing makes type slightly bolder, which gives the pixel fonts a pale fringe one
pixel wide. To get rid of it, turn smoothing off for Herdr and restart Herdr:

```
defaults write dev.herdr.app AppleFontSmoothing -int 0
defaults write herdr-app AppleFontSmoothing -int 0
```

Sosumi does not do this for you, because the setting applies to all of Herdr: the fonts in its
other layouts will look slightly lighter. To undo it, run `defaults delete` with the same two
names.

## What the mod does on your machine

The mod runs other programs:

- `git`, to show changes.
- `sh`, `ls`, `stat` and `mkdir`, to list folders and to open and save files.
- `lp`, to print.
- `pdfinfo` and `pdftoppm` (poppler), to draw PDF pages.
- ImageMagick, to rotate pictures, read TIFFs, make an Audion face ready and, on Linux, set a
  desktop picture.
- `cliamp`, if it is installed, to play music in Audion.

On a Mac it also runs `osascript`, `open`, `sips`, `afplay`, `caffeinate`, `pmset`, `ioreg` and
`xattr`. These are for the Open and Save dialogs, pictures, sounds, keeping the Mac awake, the
battery level and Finder labels.

On Linux it does the same jobs with:

- `/sys/class/power_supply` and `/proc/meminfo`, for the battery and memory.
- `systemd-inhibit`, to keep the computer awake.
- `xdg-open`, to open files in other programs.
- `canberra-gtk-play`, `pw-play` or `paplay`, for sounds.
- `setfattr` and `getfattr`, for Finder labels.
- `zenity`, `kdialog`, `yad` or `hyprpicker`, to pick a color for Highlight Color > Other….
- `hyprctl`, `swaymsg`, `niri` or `xrdb`, once at startup, to read the display's scale.

Sosumi has not been tried on Windows.

The only thing that uses the network is streaming in Audion. The mod reads and writes files
outside its own folder only where you tell it to: the folders you open, and the files you open
and save.

The screenshots show a made-up user, clarus, and a project called moof.

## The small print

Sosumi is free and was made for fun, as a fan's tribute to Mac OS 9. Nobody makes money from it,
and it is not meant to infringe on anyone's rights.

Much of what it shows belongs to other people:

- Mac OS, the Finder, the Platinum appearance and its sounds, the Apple logo, QuickTime's
  PictureViewer, the desktop pictures and the system typefaces belong to Apple.
- Charcoal belongs to The Font Bureau.
- Audion and its faces belong to Panic.
- BBEdit belongs to Bare Bones Software.
- Acrobat Reader, its name and its icons belong to Adobe. The reader here is not Adobe's program:
  it draws PDFs with poppler.
- The desktop pictures are included as Stephen Hackett's remasters, from
  [512 Pixels](https://512pixels.net/projects/mac-os-9-5k-wallpapers/), made smaller. Five are
  Mac OS 9's own files.

Other names and trademarks belong to their owners. No original font files are included: the
fonts here are pixel-for-pixel bitmaps of each typeface at the sizes Mac OS drew it. None of
these people or companies made, endorsed or sponsored Sosumi, and none of them is responsible
for it. If something of yours is here and you want it removed, open an issue and it will be
removed.

The code is under the MIT license ([LICENSE](LICENSE)), which covers the code and nothing in the
list above.

Sosumi is provided as is, with no warranty of any kind. Its Finder works on your real files:
dragging a file moves it, renaming a file renames it, and saving a file writes it. Use it at your
own risk. The author is not liable for any loss or damage that comes from using it.

The same note is in the layout itself: Help > Sosumi Read Me.
