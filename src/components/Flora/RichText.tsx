import { Fragment, type ReactNode } from "react";
import { blocksOf } from "../../lib/richText";
import styles from "./RichText.module.css";

// ***both***, **bold**, *italic*; a marker with a space on its inner side is just an asterisk
const INLINE = /\*\*\*(?=\S)(.*?\S)\*\*\*|\*\*(?=\S)(.*?\S)\*\*(?!\*)|\*(?=[^\s*])(.*?[^\s*])\*(?!\*)/;

/** Built as elements, never as HTML, so typed tags stay text. */
const inline = (text: string): ReactNode[] => {
  const match = INLINE.exec(text);
  if (!match) return [text];
  const [whole, both, bold, italic] = match;
  const at = match.index;
  const element = both ? (
    <strong key={at}>
      <em>{inline(both)}</em>
    </strong>
  ) : bold ? (
    <strong key={at}>{inline(bold)}</strong>
  ) : (
    <em key={at}>{inline(italic)}</em>
  );
  return [text.slice(0, at), element, <Fragment key="rest">{inline(text.slice(at + whole.length))}</Fragment>];
};

interface Props {
  text: string;
  /** Placed at the end of the last paragraph or list item. */
  tail?: ReactNode;
  className?: string;
}

/** A section's text with its bold, italics and lists. */
export default function RichText({ text, tail, className = "" }: Props) {
  const blocks = blocksOf(text);
  const end = (block: number, line: number) =>
    block === blocks.length - 1 && line === blocks[block].lines.length - 1 ? tail : null;

  return (
    <div className={`${styles.prose} ${className}`}>
      {blocks.length === 0 && <p>{tail}</p>}
      {blocks.map((block, b) => {
        if (block.kind === "text")
          return (
            <p key={b}>
              {block.lines.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {inline(line)}
                  {end(b, i)}
                </Fragment>
              ))}
            </p>
          );
        const items = block.lines.map((line, i) => (
          <li key={i}>
            {inline(line)}
            {end(b, i)}
          </li>
        ));
        return block.kind === "bullet" ? (
          <ul key={b}>{items}</ul>
        ) : (
          <ol key={b} start={block.start === 1 ? undefined : block.start}>
            {items}
          </ol>
        );
      })}
    </div>
  );
}
