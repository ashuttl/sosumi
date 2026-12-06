// What BBEdit's window (bbedit.js) and its dialogs (bbdialog.js) both hold. A dialog is another window of
// the mod, and every window of the mod shares its modules: so a dialog's answer is left here, and the copy
// of BBEdit's window that is in front takes it up on its next turn.

/** The answers not yet taken up: [{ what, values }]. */
export const answers = [];
/** A dialog's answer: `what` it was for, and its values. */
export function answer(what, values) {
  answers.push({ what, values });
}
/** What Find was last asked for: kept for Find Again, and for the dialog to show the next time. */
export const SEARCH = { find: "", with: "", grep: false, caseSensitive: false, word: false, wrap: true, backwards: false, top: false, selection: false };
/** What each dialog was last answered with, for the next time it comes up. */
export const KEPT = {};
/** What the Save box (savebox.js) is told as it comes up: whose document it is ("bbedit" or "simpletext"),
 *  the name it has now, and the folder to start in (none: the one last saved in, `last`, or the home folder). */
export const SAVE = { who: "bbedit", name: "untitled", dir: null, last: null };
/** Who saves for each program: { save(path, replace): written or not, a promise; cancel(): the box was put away }.
 *  Each program puts its own here as its module loads; the box, another window of the mod, calls it. */
export const SAVERS = {};
/** What a dialog is told as it comes up (and, always, size: how many characters the document has): whether anything is selected, and for Get Info what the document holds. */
export const NOW = { selected: false, all: { chars: 0, words: 0, lines: 0 }, sel: { chars: 0, words: 0, lines: 0 }, path: "", name: "", language: "", breaks: "unix", size: 0 };
