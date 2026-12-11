// Makes an Audion face ready, from the form Panic published them in: a folder of PNGs and an index.json
// (https://download.panic.com/audion-viewer/). What is written is a folder Audion's Preferences lists:
// face.json, and each picture four times its size with a margin of one px (why: audion.js, "faces").
//
// The pictures are made by ImageMagick, one run for a whole face. Nothing of Herdr's is used here, so
// that this can be tried outside it: what runs a command and writes a file is handed in.
//
//   makeFace(folder, into, { exec })    exec(command, args) -> { code, stdout }
//   -> { ok: true, id, name, dir } or { ok: false, why: "no-imagemagick" | "not-a-face" | "failed", detail }
//
// It does what themes/sosumi/tools/audion_face_assets.py does in the workshop, and is held to it: every
// one of Panic's 873 faces is made by both and compared (tools/audion_face_js_check.mjs).

const SCALE = 4;
const MARGIN = 1;
const BUTTONS = {
  play: "playButtonRect",
  pause: "playButtonRect",
  stop: "stopButtonRect",
  rw: "rewindButtonRect",
  ff: "fastForwardButtonRect",
  close: "closeButtonRect",
  info: "infoButtonRect",
  volume: "volumeButtonRect",
  menu: "playlistButtonRect",
  music: "modeButtonRect",
  eject: "ejectButtonRect",
};
const INDICATORS = {
  "play-indicator": "playIndicatorRect",
  "pause-indicator": "pauseIndicatorRect",
  net: "netIndicatorRect",
  mp3: "MP3IndicatorRect",
  cd: "CDIndicatorRect",
  cddb: "CDDBIndicatorRect",
};
const STYLES = ["Bold", "Italic", "Underline", "Outline", "Shadow", "Condense", "Extend", "Justify"];
const MOST_RECTS = 14;

/** A face's folder name here, from its name: small letters and hyphens. */
export const faceSlug = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "face";

// ImageMagick is `magick` (7) or `convert` and `identify` (6). Each run is from inside the face's folder,
// its pictures named "./base.png": a folder's name may hold what ImageMagick would read as more than a
// name ("StickyAudionB:W").
const RUN = `cd "$1" || exit 4; shift
if im=$(command -v magick); then exec "$im" "$@"; fi
im=$(command -v convert) || exit 5; exec "$im" "$@"`;
const LOOK = `cd "$1" || exit 4
if im=$(command -v magick); then set -- "$im" identify; else im=$(command -v identify) || exit 5; set -- "$im"; fi
exec "$@" -format '%f|%w|%h|%[opaque]\\n' ./*.png`;

const rectOf = (index, key) => {
  const r = index[key];
  return r && r.right - r.left > 0 && r.bottom - r.top > 0 ? r : null;
};
const at = (n) => (n < 0 ? `${n}` : `+${n}`);

// A mask picture's coverage: in its alpha where it has any, else in how light it is. Held to the bottom
// left of the face where it is a px or so off its size, as Panic's viewer holds it.
const cover = (file, opaque, w, h) => [`./${file}`, "+repage", ...(opaque ? ["-alpha", "off", "-grayscale", "Rec601Luma"] : ["-alpha", "extract"]), "-background", "black", "-gravity", "SouthWest", "-compose", "Over", "-extent", `${w}x${h}`, "+repage"];

// Rectangles inside the mask's solid part, a band of rows each, few enough to cut windows by (wm.js).
// rows: for each row, [first, last + 1] of its solid px, or null.
function shapeOf(rows, w, h) {
  for (let slack = 2; slack < 64; slack++) {
    const rects = [];
    let y = 0;
    while (y < h) {
      if (!rows[y]) {
        y++;
        continue;
      }
      const first = rows[y];
      let [x0, x1] = first;
      let end = y + 1;
      while (end < h && rows[end] && Math.abs(rows[end][0] - first[0]) <= slack && Math.abs(rows[end][1] - first[1]) <= slack) {
        x0 = Math.max(x0, rows[end][0]);
        x1 = Math.min(x1, rows[end][1]);
        end++;
      }
      if (x1 > x0) rects.push([x0, y, x1 - x0, end - y]);
      y = end;
    }
    if (rects.length <= MOST_RECTS) return rects;
  }
  return [[0, 0, w, h]];
}

// The rows of a plain PBM (in which 1 is black, so 0 is what the mask covers).
function rowsOf(pbm, w, h) {
  const bits = pbm.replace(/^P1\s+(#.*\n)*\d+\s+\d+/, "").replace(/[^01]/g, "");
  if (bits.length < w * h) return null;
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = bits.slice(y * w, (y + 1) * w);
    const a = row.indexOf("0");
    rows.push(a < 0 ? null : [a, row.lastIndexOf("0") + 1]);
  }
  return rows;
}

export async function makeFace(folder, into, { exec }) {
  const dir = String(folder).replace(/\/+$/, "");
  const name = dir.split("/").pop();
  const sh = (script, ...args) => exec("sh", ["-c", script, "sh", ...args]).catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
  const bad = (r, what) => ({ ok: false, why: r.code === 5 ? "no-imagemagick" : "failed", detail: `${what}: ${r.code} ${r.stderr ?? ""}`.trim() });

  const read = await sh('cat "$1/index.json"', dir);
  let index;
  try {
    index = JSON.parse(read.stdout);
  } catch {
    return { ok: false, why: "not-a-face", detail: "no index.json that can be read" };
  }

  // The pictures there are: each one's size, and whether it is opaque all over.
  const looked = await sh(LOOK, dir);
  if (looked.code === 5) return bad(looked, "identify");
  const pics = {};
  for (const line of looked.stdout.split("\n")) {
    const [file, w, h, opaque] = line.split("|");
    if (file && Number(w) > 0) pics[file] = { w: Number(w), h: Number(h), opaque: /true/i.test(opaque ?? "") };
  }
  const base = pics["base.png"];
  if (!base) return { ok: false, why: "not-a-face", detail: "no base.png" };
  const { w: W, h: H } = base;

  // The mask's rows, for the face's shape. One that covers nothing (29 of Panic's 873) is left out: the
  // face's shape is then in base.png's own alpha.
  let mask = pics["base-alpha.png"] ? cover("base-alpha.png", pics["base-alpha.png"].opaque, W, H) : null;
  let rows = null;
  if (mask) {
    const r = await sh(RUN, dir, ...mask, "-threshold", "49.9%", "-compress", "none", "pbm:-");
    if (r.code !== 0) return bad(r, "mask");
    rows = rowsOf(r.stdout, W, H);
    if (!rows || rows.every((row) => !row)) mask = rows = null;
  }
  const whole = ["-size", `${W}x${H}`, "xc:white"];
  const shape = rows ? shapeOf(rows, W, H) : [[0, 0, W, H]];

  const id = faceSlug(name);
  const out = `${String(into).replace(/\/+$/, "")}/${id}`;
  const fresh = await sh('rm -rf "$1" && mkdir -p "$1"', out);
  if (fresh.code !== 0) return bad(fresh, "mkdir");

  // One run of ImageMagick: the masks are kept (mpr:), then each picture is cut by the part of the mask
  // it lies on, given its margin, enlarged, and written.
  // (-extent lays its picture down by whatever -compose was last set, so it is set back to Over each time:
  // left at CopyOpacity from the picture before, every picture after the first came out clear.)
  const args = ["(", ...(mask ?? whole), "-write", "mpr:mask", "+delete", ")"];
  const write = (src, file, place = null, by = "mpr:mask") => {
    const p = pics[src];
    args.push("(", `./${src}`, "+repage", "-alpha", "set");
    if (place)
      args.push("(", "+clone", "-alpha", "extract", "(", by, "-background", "black", "-gravity", "NorthWest", "-compose", "Over", "-extent", `${p.w}x${p.h}${at(place[0])}${at(place[1])}`, "+repage", ")", "-compose", "Darken", "-composite", ")", "-alpha", "off", "-compose", "CopyOpacity", "-composite");
    args.push("-set", "option:distort:viewport", `${p.w + 2 * MARGIN}x${p.h + 2 * MARGIN}-${MARGIN}-${MARGIN}`, "-virtual-pixel", "Edge", "-filter", "point", "-distort", "SRT", "0", "+repage");
    args.push("-sample", `${SCALE * 100}%`, "-write", `PNG32:${out}/${file}`, "+delete", ")");
  };

  const face = { name, w: W, h: H, scale: SCALE, margin: MARGIN, info: index.faceInfo || [], shape };

  write("base.png", "base.png", [0, 0]);
  const inactive = pics["inactive.png"];
  if (inactive && inactive.w === W && inactive.h === H) {
    let by = "mpr:mask";
    const im = pics["inactive-alpha.png"];
    if (im) {
      // Its own mask, unless that one covers nothing: then nothing is cut away.
      const c = cover("inactive-alpha.png", im.opaque, W, H);
      const r = await sh(RUN, dir, ...c, "-threshold", "49.9%", "-format", "%[fx:maxima]", "info:");
      args.push("(", ...(r.code === 0 && Number(r.stdout) > 0 ? c : whole), "-write", "mpr:imask", "+delete", ")");
      by = "mpr:imask";
    }
    write("inactive.png", "inactive.png", [0, 0], by);
    face.inactive = true;
  }

  face.buttons = {};
  for (const [b, key] of Object.entries(BUTTONS)) {
    const r = rectOf(index, key);
    const up = pics[`${b}.png`];
    if (!r || !up) continue;
    const place = [r.left, r.top];
    const states = [];
    write(`${b}.png`, `${b}.png`, place);
    for (const state of ["active", "disabled", "hover"]) {
      if (!pics[`${b}-${state}.png`]) continue;
      write(`${b}-${state}.png`, `${b}-${state}.png`, place);
      states.push(state);
    }
    face.buttons[b] = { x: place[0], y: place[1], w: up.w, h: up.h, states };
  }

  face.indicators = {};
  for (const [i, key] of Object.entries(INDICATORS)) {
    const r = rectOf(index, key);
    const on = pics[`${i}-on.png`];
    if (!r || !pics[`${i}.png`] || !on) continue;
    const place = [r.left, r.top];
    write(`${i}.png`, `${i}.png`, place);
    write(`${i}-on.png`, `${i}-on.png`, place);
    face.indicators[i] = { x: place[0], y: place[1], w: on.w, h: on.h };
  }

  // A digit's pictures are numbered files: the first is 0, the next nine follow, and a track digit has
  // an eleventh, the blank.
  face.digits = {};
  for (const [kind, word, count, most] of [
    ["t", "timeDigit", 4, 10],
    ["k", "trackDigit", 2, 11],
  ]) {
    for (let n = 1; n <= count; n++) {
      const r = rectOf(index, `${word}${n}Rect`);
      const first = index[`${word}${n}FirstPICTID`];
      if (!r || typeof first !== "number") continue;
      const files = Array.from({ length: most }, (_, d) => `${first + d}.png`);
      if (files.slice(0, 10).some((f) => !pics[f])) continue;
      const place = [r.left, r.top];
      files.forEach((f, d) => pics[f] && write(f, `${kind}${n}-${d}.png`, place));
      face.digits[`${kind}${n}`] = { x: place[0], y: place[1], w: pics[files[0]].w, h: pics[files[0]].h, blank: most === 11 && !!pics[files[10]] };
    }
  }

  face.anims = {};
  for (const a of ["connecting", "streaming", "netLag"]) {
    const r = rectOf(index, `${a}AnimRect`);
    const count = index[`${a}NumPICTs`] || 0;
    const first = index[`${a}FirstPICTID`];
    const delay = index[`${a}FrameDelay`] || 0;
    if (!r || !count || typeof first !== "number" || !delay) continue;
    const files = Array.from({ length: count }, (_, i) => `${first + i}.png`);
    if (files.some((f) => !pics[f])) continue;
    const place = [r.left, r.top];
    files.forEach((f, i) => write(f, `${a}-${i}.png`, place));
    face.anims[a] = { x: place[0], y: place[1], w: pics[files[0]].w, h: pics[files[0]].h, frames: count, delay };
  }

  face.text = {};
  const hex = (n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, "0");
  const some = (o) => (o && Object.keys(o).length ? o : null);
  for (const line of ["artist", "album"]) {
    const r = rectOf(index, `${line}DisplayRect`);
    const font = index[`${line}DisplayFontName`];
    if (!r || !font) continue;
    const c = some(index[`${line}DisplayTextFaceColorFromTxtr`]) || some(index[`${line}DisplayTextFaceColorFromFace`]) || { red: 0, green: 0, blue: 0 };
    face.text[line] = {
      x: r.left,
      y: r.top,
      w: r.right - r.left,
      h: r.bottom - r.top,
      font,
      size: index[`${line}FontSize`] ?? 10,
      color: `#${hex(c.red)}${hex(c.green)}${hex(c.blue)}`,
      styles: STYLES.filter((s) => index[line + s]).map((s) => s.toLowerCase()),
      mode: index[`${line}TextMode`] ?? 1,
    };
    // Ours, not the format's: a line that does not scroll set in the middle of its rectangle.
    if (index[`${line}Center`]) face.text[line].center = true;
  }

  // Ours too: a knob that crosses a rectangle as the track plays.
  const pr = rectOf(index, "progressRect");
  const knob = pics["progress-knob.png"];
  if (pr && knob) {
    write("progress-knob.png", "progress-knob.png");
    face.progress = { x: pr.left, y: pr.top, w: pr.right - pr.left, h: pr.bottom - pr.top, knob: [knob.w, knob.h] };
  }

  for (const extra of ["about", "icon"]) {
    const p = pics[`${extra}.png`];
    if (!p) continue;
    write(`${extra}.png`, `${extra}.png`);
    face[extra] = [p.w, p.h];
  }

  const made = await sh(RUN, dir, ...args, "-size", "1x1", "xc:black", "null:");
  if (made.code !== 0) return bad(made, "pictures");
  const wrote = await sh('printf "%s\\n" "$2" > "$1/face.json"', out, JSON.stringify(face, null, 1));
  if (wrote.code !== 0) return bad(wrote, "face.json");
  return { ok: true, id, name, dir: out };
}
