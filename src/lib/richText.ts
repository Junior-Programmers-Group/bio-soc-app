/**
 * The little formatting the plant sections allow, kept as plain text:
 * **bold**, *italic*, lines starting "- " or "1. ". The plant page reads that
 * text, and the admin's editor is loaded from it and saved back to it.
 */

export type ListKind = "bullet" | "number";

// ***both***, **bold**, *italic*; a marker with a space on its inner side is just an asterisk
export const INLINE = /\*\*\*(?=\S)(.*?\S)\*\*\*|\*\*(?=\S)(.*?\S)\*\*(?!\*)|\*(?=[^\s*])(.*?[^\s*])\*(?!\*)/;

const BULLET = /^\s*[-•] +/;
// two digits at most, so a year ending a sentence does not start a list
const NUMBER = /^\s*(\d{1,2})\. +/;
const LIST_MARK = /^\s*(?:[-•]|\d{1,2}\.) +/;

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

/** A part of the editor's document. */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string }[];
}

const textNodes = (text: string, marks: string[] = []): DocNode[] => {
  const plain = (value: string): DocNode[] =>
    value ? [{ type: "text", text: value, ...(marks.length && { marks: marks.map((type) => ({ type })) }) }] : [];
  const match = INLINE.exec(text);
  if (!match) return plain(text);
  const [whole, both, bold, italic] = match;
  const inner = both ? ["bold", "italic"] : [bold ? "bold" : "italic"];
  return [
    ...plain(text.slice(0, match.index)),
    ...textNodes(both || bold || italic, [...marks, ...inner]),
    ...textNodes(text.slice(match.index + whole.length), marks),
  ];
};

const paragraph = (lines: string[]): DocNode => {
  const content = lines.flatMap((line, i) => [...(i ? [{ type: "hardBreak" }] : []), ...textNodes(line)]);
  return { type: "paragraph", ...(content.length && { content }) };
};

/** The editor's document for a section's text. */
export const docFromMarkup = (text: string): DocNode => {
  const content = blocksOf(text).map((block): DocNode => {
    if (block.kind === "text") return paragraph(block.lines);
    return {
      type: block.kind === "bullet" ? "bulletList" : "orderedList",
      ...(block.kind === "number" && { attrs: { start: block.start } }),
      content: block.lines.map((line) => ({ type: "listItem", content: [paragraph([line])] })),
    };
  });
  return { type: "doc", content: content.length ? content : [paragraph([])] };
};

const MARKERS: Record<string, string> = { bold: "**", italic: "*" };

/** One paragraph's text, with a marker wherever the formatting starts or stops. */
const markers = (nodes: DocNode[]) => {
  const has = (node: DocNode | undefined, mark: string) => Boolean(node?.marks?.some((m) => m.type === mark));
  // how many of the following pieces keep a mark: the longest one opens first, so it wraps the others
  const span = (from: number, mark: string) => {
    let i = from;
    while (has(nodes[i], mark)) i++;
    return i - from;
  };
  let out = "";
  const open: string[] = [];
  const closeFrom = (depth: number) => {
    // a closing marker must touch the text, so spaces move outside it
    const spaces = /\s*$/.exec(out)![0];
    out = out.slice(0, out.length - spaces.length);
    while (open.length > depth) out += MARKERS[open.pop()!];
    out += spaces;
  };
  nodes.forEach((node, i) => {
    const text = node.text ?? "";
    if (!text.trim()) {
      out += text;
      return;
    }
    const gone = open.findIndex((mark) => !has(node, mark));
    if (gone >= 0) closeFrom(gone);
    const opening = Object.keys(MARKERS)
      .filter((mark) => has(node, mark) && !open.includes(mark))
      .sort((a, b) => span(i, b) - span(i, a));
    const spaces = /^\s*/.exec(text)![0];
    out += spaces;
    for (const mark of opening) {
      out += MARKERS[mark];
      open.push(mark);
    }
    out += text.slice(spaces.length);
  });
  closeFrom(0);
  return out;
};

/** The lines of a paragraph; a line break inside it starts a new one. */
const linesOf = (node: DocNode): string[] => {
  const lines: DocNode[][] = [[]];
  for (const child of node.content ?? []) {
    if (child.type === "hardBreak") lines.push([]);
    else lines[lines.length - 1].push(child);
  }
  return lines.map(markers);
};

/** A list item's text; the items of a list inside it follow, as the text has no levels. */
const itemsOf = (list: DocNode): string[] =>
  (list.content ?? []).flatMap((item) => {
    const parts = item.content ?? [];
    const own = parts.filter((part) => part.type === "paragraph").flatMap(linesOf);
    const nested = parts.filter((part) => part.type !== "paragraph").flatMap(itemsOf);
    return [own.join(" ").trim(), ...nested].filter(Boolean);
  });

/** The text to save for the editor's document. */
export const markupFromDoc = (doc: DocNode): string =>
  (doc.content ?? [])
    .map((block) => {
      if (block.type === "bulletList") return itemsOf(block).map((line) => `- ${line}`).join("\n");
      if (block.type === "orderedList") {
        const start = Number(block.attrs?.start ?? 1);
        return itemsOf(block).map((line, i) => `${start + i}. ${line}`).join("\n");
      }
      return linesOf(block).join("\n");
    })
    .filter((block) => block.trim())
    .join("\n\n");
