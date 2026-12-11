# Making a face for Audion

A face is a folder: an `index.json` and some PNGs. It is the form Panic published every one of
Audion's faces in ([Facing Forward](https://blog.panic.com/facing-forward/)), so a face made
this way is in the same form as the nearly nine hundred that came before it.

The quickest start is the one Panic suggests: copy a face's folder, replace its pictures, and
edit its `index.json`. Open Audion's Preferences, press Get More Faces, and choose a few; or
download [Panic's archive](https://download.panic.com/audion-viewer/) to have them all as
folders. When yours is ready, drop its folder on Audion, or run
`mods/sosumi/bin/audion-face FOLDER`. Do it again after each change. This needs ImageMagick.

## The pictures

Everything is drawn at its real size, one px to a px, and measured from the face's top left.
A rectangle in `index.json` is `{"top": 0, "left": 0, "bottom": 0, "right": 0}`; one with no
width or height means the face has no such thing.

- **`base.png`** is the whole face, every button up and every light dark.
- **`base-alpha.png`** is its shape, the same size: white where the face is, black where it is
  not, grey for soft edges and shadows. Without one, the shape is `base.png`'s own transparency.
- **`inactive.png`** (and `inactive-alpha.png`), if you like: the face while Audion is behind.
- **`about.png`**, 150 by 150, is the picture Preferences shows.

**Buttons.** A button is placed by the top left of its rectangle and is the size of its
picture. Each has `NAME.png`, `NAME-active.png` (pressed), `NAME-disabled.png`, and if you like
`NAME-hover.png`.

| Pictures | Rectangle | |
|---|---|---|
| `play`, `pause` | `playButtonRect` | one place; pause shows while it plays |
| `stop` | `stopButtonRect` | |
| `rw`, `ff` | `rewindButtonRect`, `fastForwardButtonRect` | the track before, the next |
| `close` | `closeButtonRect` | |
| `eject`, `info`, `volume`, `menu`, `music` | `ejectButtonRect`, `infoButtonRect`, `volumeButtonRect`, `playlistButtonRect`, `modeButtonRect` | drawn disabled here for now |

**Lights.** `mp3`, `cd`, `net`, `cddb`, `play-indicator` and `pause-indicator`: `NAME.png` dark
and `NAME-on.png` lit, at `MP3IndicatorRect`, `CDIndicatorRect`, `netIndicatorRect`,
`CDDBIndicatorRect`, `playIndicatorRect` and `pauseIndicatorRect`.

**Digits.** Four for the time (`timeDigit1Rect` to `timeDigit4Rect`: tens of minutes, minutes,
tens of seconds, seconds) and two for the track (`trackDigit1Rect`, `trackDigit2Rect`). A
digit's pictures are numbered files. `timeDigit1FirstPICTID: 200` means `200.png` is its 0 and
`201.png` to `209.png` follow. A track digit has an eleventh picture, the blank. Digits may
share their pictures.

**The streaming animation.** `streamingAnimRect`, `streamingFirstPICTID`, `streamingNumPICTs`
and `streamingFrameDelay` (sixtieths of a second to a frame); the frames are numbered files
too. It runs while a stream plays. The format has two more, `connecting` and `netLag`, which
are not shown here yet.

## The text

Two lines: `artistDisplayRect` shows the title, and `albumDisplayRect` the artist and album.
For each (the first is shown; say `album` for the second):

- `artistDisplayFontName` and `artistFontSize`. The fonts here are Geneva, Monaco, Chicago,
  Charcoal, Helvetica, Courier, Times, New York, Palatino, Gadget, Techno, Sand, Skia, Textile,
  Capitals and Hoefler Text, at 9, 10, 12, 14, 18 and 24 (Chicago and Charcoal at 12 alone).
  Arial is drawn in Helvetica and Verdana in Geneva, and any other name in Geneva. A size
  under 9 is drawn at 9.
- `artistDisplayTextFaceColorFromFace`: `{"red": 0, "green": 0, "blue": 0}`, each to 255.
- `artistBold`, `artistCondense`, `artistExtend`: true or false. Italic, underline, outline and
  shadow are in the format and are not drawn here.
- `albumJustify`: true for a second line that stays still and is cut in its middle when it is
  too long. Without it the second line scrolls when it is too long. The title never scrolls.

`faceInfo` is three lines of your own, which Preferences shows: what the face is and who made
it, an address, and a word more.

## Two things of Sosumi's own

Audion's format has no place for these. Panic's own viewer will pass over them.

- `artistCenter` or `albumCenter`, true: a line that does not scroll is set in the middle of
  its rectangle.
- `progressRect`, with a picture `progress-knob.png`: a knob that crosses the rectangle as the
  track plays.

Brushed Metal, which comes with Sosumi, uses both.
