/**
 * The little formatting the plant sections allow, kept as plain text:
 * **bold**, *italic*, lines starting "- " or "1. ".
 */

export interface Edit {
  text: string;
  /** What to select afterwards. */
  start: number;
  end: number;
}

export type Mark = "**" | "*";
export type ListKind = "bullet" | "number";

const BULLET = /^\s*[-•] +/;
// two digits at most, so a year ending a sentence does not start a list
const NUMBER = /^\s*(\d{1,2})\. +/;
const LIST_MARK = /^\s*(?:[-•]|\d{1,2}\.) +/;

/** Format a stretch within one line, or take the format off if it is already there. */
const inLine = (text: string, start: number, end: number, mark: Mark) => {
  let s = start;
  let e = end;
  // spaces and asterisks belong outside the selection, or the markers would not take
  while (s < e && /[\s*]/.test(text[s])) s++;
  while (e > s && /[\s*]/.test(text[e - 1])) e--;
  let before = 0;
  while (text[s - 1 - before] === "*") before++;
  let after = 0;
  while (text[e + after] === "*") after++;
  const stars = Math.min(before, after);
  // one star is italic, two bold, three both
  const has = mark === "**" ? stars >= 2 : stars % 2 === 1;
  const size = mark.length;
  const core = text.slice(s, e);
  return has
    ? { has, text: text.slice(0, s - size) + core + text.slice(e + size), start: s - size, end: e - size }
    : { has, text: text.slice(0, s) + mark + core + mark + text.slice(e), start: s + size, end: e + size };
};

export const toggleInline = (text: string, start: number, end: number, mark: Mark): Edit => {
  const selected = text.slice(start, end);
  if (!selected.includes("\n")) {
    const done = inLine(text, start, end, mark);
    return { text: done.text, start: done.start, end: done.end };
  }
  // markers do not reach across lines, so each line gets its own
  const lines = selected.split("\n").map((line) => {
    const from = LIST_MARK.exec(line)?.[0].length ?? 0;
    return { line, blank: !line.slice(from).trim(), done: inLine(line, from, line.length, mark) };
  });
  const all = lines.every((l) => l.blank || l.done.has);
  const changed = lines.map((l) => (l.blank || (l.done.has && !all) ? l.line : l.done.text)).join("\n");
  return { text: text.slice(0, start) + changed + text.slice(end), start, end: start + changed.length };
};

export const toggleList = (text: string, start: number, end: number, kind: ListKind): Edit => {
  const from = start === 0 ? 0 : text.lastIndexOf("\n", start - 1) + 1;
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const newline = text.indexOf("\n", last);
  const to = newline < 0 ? text.length : newline;
  const lines = text.slice(from, to).split("\n");
  const filled = lines.filter((line) => line.trim());
  const own = kind === "bullet" ? BULLET : NUMBER;
  const remove = filled.length > 0 && filled.every((line) => own.test(line));
  let count = 0;
  const changed = lines
    .map((line) => {
      // blank lines stay blank, unless the list is being started on one
      if (!line.trim() && filled.length) return line;
      const bare = line.replace(LIST_MARK, "");
      if (remove) return bare;
      return `${kind === "bullet" ? "-" : `${++count}.`} ${bare}`;
    })
    .join("\n");
  const stop = from + changed.length;
  return { text: text.slice(0, from) + changed + text.slice(to), start: start === end ? stop : from, end: stop };
};

export interface Block {
  kind: "text" | ListKind;
  lines: string[];
  /** The first number of a numbered list. */
  start?: number;
}

/** Paragraphs and lists, in order. A blank line ends either. */
export const blocksOf = (text: string): Block[] => {
  const blocks: Block[] = [];
  let broken = true;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) {
      broken = true;
      continue;
    }
    const number = NUMBER.exec(line);
    const kind: Block["kind"] = BULLET.test(line) ? "bullet" : number ? "number" : "text";
    if (broken || blocks[blocks.length - 1].kind !== kind)
      blocks.push({ kind, lines: [], ...(number && { start: Number(number[1]) }) });
    broken = false;
    blocks[blocks.length - 1].lines.push(kind === "text" ? line : line.replace(LIST_MARK, ""));
  }
  return blocks;
};
