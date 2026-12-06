// BBEdit's text commands (bbedit.js): what its Text, Tools and Search menus do to text, as plain functions
// of text that know nothing of windows. Each takes the text it is to work on and gives back the new text,
// or for the ones that look for something, where it is.
//
// What each did is FROM MEMORY of BBEdit 5 and from its dialogs' own words (reference/bbedit/), not from
// trying each on the same text in BBEdit 5 itself: where a detail was a guess it says so.

const lines = (s) => s.split("\n");
const eachLine = (s, f) => lines(s).map(f).join("\n");

// ---- Text

/**
 * Change Case. how: "upper", "lower"; "words", "sentences", "lines" (Capitalize Words, Sentences, Lines:
 * the first letter of each is made a capital and the rest left as they are); "form-words",
 * "form-sentences" (Form Words, Form Sentences: the rest are made small as well). What tells Capitalize
 * from Form is a guess from the two names: BBEdit 5's own was not tried.
 */
export function changeCase(s, how) {
  if (how === "upper") return s.toUpperCase();
  if (how === "lower") return s.toLowerCase();
  const up = (t, re) => t.replace(re, (m) => m.toUpperCase());
  const WORDS = /(^|[^\p{L}\p{N}'’])\p{L}/gu;
  const SENTENCES = /(^|[.!?]\s+|\n\s*\n\s*)\p{L}/gu;
  if (how === "words") return up(s, WORDS);
  if (how === "sentences") return up(s, SENTENCES);
  if (how === "lines") return up(s, /(^|\n)[^\p{L}\n]*\p{L}/gu);
  if (how === "form-words") return up(s.toLowerCase(), WORDS);
  if (how === "form-sentences") return up(s.toLowerCase(), SENTENCES);
  return s;
}

/** Shift Right puts a tab before each line that has anything on it; Shift Left takes one tab, or as many as `tab` spaces, from each. */
export function shift(s, right, tab = 4) {
  if (right) return eachLine(s, (l) => (l === "" ? l : `\t${l}`));
  const lead = new RegExp(`^(\\t| {1,${tab}})`);
  return eachLine(s, (l) => l.replace(lead, ""));
}

/**
 * Twiddle: with nothing selected, the characters on each side of the insertion point change places (at
 * the end of a line, the two before it); with a selection, its first and last characters do. Gives
 * { start, end, text } to put in place of that range, or null where there are not two characters.
 */
export function twiddle(text, sel) {
  if (sel.end - sel.start >= 2) {
    const s = text.slice(sel.start, sel.end);
    return { start: sel.start, end: sel.end, text: s.at(-1) + s.slice(1, -1) + s[0] };
  }
  let at = sel.start;
  if (at >= text.length || text[at] === "\n") at -= 1;
  if (at < 1 || text[at] === "\n" || text[at - 1] === "\n") return null;
  return { start: at - 1, end: at + 1, text: text[at] + text[at - 1] };
}

const PAIRS = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = { ")": "(", "]": "[", "}": "{" };
/**
 * Balance: the text between the nearest pair of (), [] or {} that holds the selection: { start, end }, or
 * null if there is none. Asked again with just that selected, it takes in the pair itself, and so on outwards.
 */
export function balance(text, sel) {
  let { start, end } = sel;
  for (;;) {
    let depth = [];
    let open = -1;
    for (let i = start - 1; i >= 0; i--) {
      const c = text[i];
      if (CLOSERS[c]) depth.push(c);
      else if (PAIRS[c]) {
        if (depth.length) depth.pop();
        else {
          open = i;
          break;
        }
      }
    }
    if (open < 0) return null;
    depth = [];
    let close = -1;
    for (let i = end; i < text.length; i++) {
      const c = text[i];
      if (PAIRS[c]) depth.push(c);
      else if (CLOSERS[c]) {
        if (depth.length) depth.pop();
        else {
          close = i;
          break;
        }
      }
    }
    if (close < 0 || PAIRS[text[open]] !== text[close]) return null;
    if (open + 1 !== sel.start || close !== sel.end) return { start: open + 1, end: close };
    // Just the inside was selected already: the pair itself, then.
    return { start: open, end: close + 1 };
  }
}

/** Remove Line Breaks: each paragraph becomes one line. A paragraph ends at an empty line. */
export function removeLineBreaks(s) {
  return s
    .split(/(\n[ \t]*\n+)/)
    .map((part, i) => (i % 2 ? part : part.replace(/[ \t]*\n[ \t]*/g, " ")))
    .join("");
}

/**
 * Hard Wrap: lines broken at `width` characters, at a space. fill (Paragraph Fill): each paragraph is
 * first made one line, so short lines are filled out; without it only lines that are too long are broken.
 */
export function hardWrap(s, width = 72, fill = true) {
  const wrap = (l) => {
    const out = [];
    let rest = l;
    while (rest.length > width) {
      let at = rest.lastIndexOf(" ", width);
      if (at <= 0) at = rest.indexOf(" ", width);
      if (at <= 0) break;
      out.push(rest.slice(0, at).replace(/\s+$/, ""));
      rest = rest.slice(at).replace(/^\s+/, "");
    }
    out.push(rest);
    return out.join("\n");
  };
  return eachLine(fill ? removeLineBreaks(s) : s, wrap);
}

/**
 * Zap Gremlins. what: { feeds (Filter Line Feeds: here, carriage returns, a Mac's line ends being
 * what the text is kept with), eight (8-bit characters: anything past ASCII), control (control
 * characters, but for tab and the line's end) }. how: "delete", "code" (\0xNN) or "with", then `ch`.
 */
export function zapGremlins(s, what, how = "delete", ch = "•") {
  const put = (c) => (how === "delete" ? "" : how === "with" ? ch : `\\0x${c.codePointAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
  let out = s;
  if (what.feeds) out = out.replace(/\r/g, "");
  if (what.control) out = out.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, put);
  if (what.eight) out = out.replace(/[^\u0000-\u007f]/gu, put);
  return out;
}

/** Detab: each tab becomes the spaces that reach the next stop, stops being every `n` columns. */
export function detab(s, n = 4) {
  return eachLine(s, (l) => {
    if (!l.includes("\t")) return l;
    let out = "";
    for (const c of l) out += c === "\t" ? " ".repeat(n - (out.length % n)) : c;
    return out;
  });
}

/** Entab: runs of spaces that end at a tab stop become tabs. A single space is left as it is. */
export function entab(s, n = 4) {
  return eachLine(s, (l) => {
    let out = "";
    let col = 0;
    let run = 0; // spaces held back
    for (const c of l) {
      if (c === " ") {
        run++;
        col++;
        if (col % n === 0) {
          out += run > 1 ? "\t" : " ";
          run = 0;
        }
        continue;
      }
      out += " ".repeat(run);
      run = 0;
      out += c;
      col = c === "\t" ? col + n - (col % n) : col + 1;
    }
    return out + " ".repeat(run);
  });
}

// ---- Tools

/** Add Line Numbers: each line gets its number, then a space. o: { start, by, justify: numbers set right, space: one after }. */
export function addLineNumbers(s, o = {}) {
  const all = lines(s);
  const start = o.start ?? 1;
  const by = o.by ?? 1;
  const wide = String(start + by * (all.length - 1)).length;
  return all.map((l, i) => `${o.justify === false ? String(start + by * i) : String(start + by * i).padStart(wide)}${o.space === false ? "" : " "}${l}`).join("\n");
}
/** Remove Line Numbers: the number each line starts with, and the space after it. */
export const removeLineNumbers = (s) => eachLine(s, (l) => l.replace(/^[ \t]*\d+ ?/, ""));

/**
 * Convert to ASCII: the Mac's own characters become plain ones. o follows the dialog's three choices:
 * eszett "B" or "ss", guillemets '"' or "<<", bullet "*" or "o". The rest (curly quotes, dashes, the
 * ellipsis, ligatures) are FROM MEMORY of what it changed.
 */
export function convertToAscii(s, o = {}) {
  const guil = o.guillemets === "<<";
  const map = {
    "“": '"', "”": '"', "„": '"', "‘": "'", "’": "'", "‚": "'",
    "–": "-", "—": "--", "…": "...", "ﬁ": "fi", "ﬂ": "fl", " ": " ",
    "ß": o.eszett === "ss" ? "ss" : "B", "«": guil ? "<<" : '"', "»": guil ? ">>" : '"', "•": o.bullet === "o" ? "o" : "*",
    "©": "(c)", "®": "(r)", "™": "(tm)",
  };
  return s.replace(/[“”„‘’‚–—…ﬁﬂ ß«»•©®™]/g, (c) => map[c]);
}

/** A grep pattern as BBEdit wrote it, made one of ours: null if it cannot be read. */
function pattern(find, o = {}) {
  try {
    const source = o.grep ? find : find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(o.word ? `\\b(?:${source})\\b` : source, `gm${o.caseSensitive ? "" : "i"}`);
  } catch {
    return null;
  }
}

/** Copy and Cut Lines Containing: { found: the lines that hold `find`, left: the others }, or null for a pattern that cannot be read. */
export function linesContaining(s, find, o = {}) {
  const re = pattern(find, o);
  if (!re) return null;
  const found = [];
  const left = [];
  for (const l of lines(s)) {
    re.lastIndex = 0;
    (re.test(l) ? found : left).push(l);
  }
  return { found: found.join("\n"), left: left.join("\n") };
}

/**
 * Educate Quotes: straight quotes become curly ones. A quote that follows nothing, a space or an opening
 * bracket opens; any other closes, and an apostrophe is a closing single quote. (’90s and ’em are got
 * right: a single quote before a digit or a word that is not then closed is an apostrophe.)
 */
export function educateQuotes(s) {
  return s
    .replace(/'(?=\d\ds?\b)/g, "’")
    .replace(/(^|[\s([{<>—–-]|“)'(?=\S)/gm, "$1‘")
    .replace(/'/g, "’")
    .replace(/(^|[\s([{<>—–-]|‘)"(?=\S)/gm, "$1“")
    .replace(/"/g, "”");
}

/** Prefix/Suffix Lines. o: { insert (else delete), text, end (at each line's end, else its beginning) }. */
export function prefixSuffix(s, o) {
  const t = o.text ?? "";
  if (!t) return s;
  if (o.insert !== false) return eachLine(s, (l) => (o.end ? l + t : t + l));
  return eachLine(s, (l) => (o.end ? (l.endsWith(t) ? l.slice(0, -t.length) : l) : l.startsWith(t) ? l.slice(t.length) : l));
}

export const reverseLines = (s) => lines(s).reverse().join("\n");

/** Sort. o: { leading (Ignore Leading White Space), numerals (Sort Lines According to Leading Numerals), ignoreCase, descending }. */
export function sortLines(s, o = {}) {
  const keyOf = (l) => {
    let k = o.leading ? l.replace(/^\s+/, "") : l;
    if (o.ignoreCase) k = k.toLowerCase();
    return k;
  };
  const num = (l) => {
    const m = /^\s*(-?\d+(?:\.\d+)?)/.exec(l);
    return m ? Number(m[1]) : null;
  };
  const sorted = lines(s)
    .map((l, i) => ({ l, i, k: keyOf(l), n: o.numerals ? num(l) : null }))
    .sort((a, b) => {
      if (a.n !== null && b.n !== null && a.n !== b.n) return a.n - b.n;
      if ((a.n === null) !== (b.n === null)) return a.n === null ? 1 : -1;
      return a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i;
    });
  if (o.descending) sorted.reverse();
  return sorted.map((x) => x.l).join("\n");
}

/** How a language marks a comment: [before, after]; after is "" where a comment runs to the line's end. */
export function commentOf(language) {
  if (["html", "xml", "markdown", "md", "svg"].includes(language)) return ["<!-- ", " -->"];
  if (["css"].includes(language)) return ["/* ", " */"];
  if (["python", "shell", "bash", "sh", "ruby", "toml", "yaml", "perl", "make"].includes(language)) return ["# ", ""];
  if (["lua", "sql"].includes(language)) return ["-- ", ""];
  return ["// ", ""];
}

/** Un/Comment: if every line that has anything on it is a comment, the marks come off; if not, each gets them. */
export function unComment(s, [before, after]) {
  const b = before.trim();
  const a = after.trim();
  const full = lines(s).filter((l) => l.trim() !== "");
  const is = (l) => l.trim().startsWith(b) && (!a || l.trim().endsWith(a));
  if (full.length && full.every(is))
    return eachLine(s, (l) => {
      if (l.trim() === "") return l;
      let out = l.replace(b, "").replace(/^(\s*) /, "$1");
      if (b.length && l.indexOf(b) > 0) out = l.slice(0, l.indexOf(b)) + l.slice(l.indexOf(b) + b.length).replace(/^ /, "");
      if (a) out = out.replace(new RegExp(` ?${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`), "");
      return out;
    });
  return eachLine(s, (l) => {
    if (l.trim() === "") return l;
    const lead = /^\s*/.exec(l)[0];
    return `${lead}${before}${l.slice(lead.length)}${after}`;
  });
}

// ---- Search

/** A replacement as BBEdit wrote it (\1 for a part, & for all that was found, \t \n \r) made one of ours. */
function replacement(with_, grep) {
  if (!grep) return with_.replace(/\$/g, "$$$$");
  return with_
    .replace(/\$/g, "$$$$")
    .replace(/\\([1-9])/g, "$$$1")
    .replace(/(^|[^\\])&/g, "$1$$&")
    .replace(/\\&/g, "&")
    .replace(/\\t/g, "\t")
    .replace(/\\[nr]/g, "\n")
    .replace(/\\\\/g, "\\");
}

/**
 * Find: where `find` next is in `text` from `from` on: { start, end }, or null. o: { grep, caseSensitive,
 * word (Entire Word), backwards, wrap (Wrap Around), within: { start, end } to look in no further than }.
 * bad: true comes back, with nothing else, for a pattern that cannot be read.
 */
export function find(text, from, findText, o = {}) {
  if (!findText) return null;
  const re = pattern(findText, o);
  if (!re) return { bad: true };
  const lo = o.within?.start ?? 0;
  const hi = o.within?.end ?? text.length;
  const all = [];
  re.lastIndex = lo;
  for (let m = re.exec(text); m && m.index + m[0].length <= hi; m = re.exec(text)) {
    all.push({ start: m.index, end: m.index + m[0].length });
    if (m[0] === "") re.lastIndex++;
    if (all.length > 100000) break;
  }
  if (!all.length) return null;
  if (o.backwards) {
    const before = all.filter((r) => r.end <= from);
    return before.at(-1) ?? (o.wrap ? all.at(-1) : null);
  }
  return all.find((r) => r.start >= from) ?? (o.wrap ? all[0] : null);
}

/** What the found text `was` becomes under Replace. */
export function replaceOne(was, findText, with_, o = {}) {
  const re = pattern(findText, o);
  if (!re) return was;
  return was.replace(re, replacement(with_, o.grep));
}

/** Replace All: { text, count }. */
export function replaceAll(s, findText, with_, o = {}) {
  const re = pattern(findText, o);
  if (!re || !findText) return { text: s, count: 0 };
  let count = 0;
  s.replace(re, () => (count++, ""));
  return { text: s.replace(re, replacement(with_, o.grep)), count };
}

/** Where line `n` (from 1) is in `text`: { start, end }, the line without its end. Past the last, the last. */
export function lineRange(text, n) {
  let start = 0;
  for (let i = 1; i < n; i++) {
    const next = text.indexOf("\n", start);
    if (next < 0) break;
    start = next + 1;
  }
  const end = text.indexOf("\n", start);
  return { start, end: end < 0 ? text.length : end };
}

/** The line and column (both from 1) that `at` is on, a tab going to the next stop of `tab` columns. */
export function lineAndColumn(text, at, tab = 4) {
  let line = 1;
  let from = 0;
  for (let i = text.indexOf("\n"); i >= 0 && i < at; i = text.indexOf("\n", i + 1)) {
    line++;
    from = i + 1;
  }
  let col = 0;
  for (let i = from; i < at; i++) col = text[i] === "\t" ? col + tab - (col % tab) : col + 1;
  return { line, column: col + 1 };
}

/** The whole lines that the range touches: { start, end }, without the last line's end. With nothing selected, the line the insertion point is on. */
export function wholeLines(text, sel) {
  const start = text.lastIndexOf("\n", sel.start - 1) + 1;
  // A selection that ends at the start of a line does not take that line in.
  const last = sel.end > sel.start && text[sel.end - 1] === "\n" ? sel.end - 1 : sel.end;
  const end = text.indexOf("\n", last);
  return { start, end: end < 0 ? text.length : end };
}
