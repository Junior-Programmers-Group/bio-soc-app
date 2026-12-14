import { useLayoutEffect, useRef, useState } from "react";
import RichText from "../Flora/RichText";
import { toggleInline, toggleList, type Edit } from "../../lib/richText";
import styles from "./PlantModal.module.css";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

type Format = (text: string, start: number, end: number) => Edit;

const bold: Format = (text, start, end) => toggleInline(text, start, end, "**");
const italic: Format = (text, start, end) => toggleInline(text, start, end, "*");

const TOOLS: { name: string; icon: string; format: Format }[] = [
  { name: "Bold", icon: "bi-type-bold", format: bold },
  { name: "Italic", icon: "bi-type-italic", format: italic },
  { name: "Bulleted list", icon: "bi-list-ul", format: (t, s, e) => toggleList(t, s, e, "bullet") },
  { name: "Numbered list", icon: "bi-list-ol", format: (t, s, e) => toggleList(t, s, e, "number") },
];

/** A section's text box with formatting buttons and a preview of the plant page. */
export default function RichTextArea({ label, value, onChange }: Props) {
  const [preview, setPreview] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<Edit | null>(null);

  // a changed value moves the cursor to the end, so put the selection back
  useLayoutEffect(() => {
    const wanted = selection.current;
    if (!wanted) return;
    selection.current = null;
    box.current?.focus();
    box.current?.setSelectionRange(wanted.start, wanted.end);
  }, [value]);

  const apply = (format: Format) => {
    if (!box.current) return;
    const edit = format(value, box.current.selectionStart, box.current.selectionEnd);
    selection.current = edit;
    onChange(edit.text);
  };

  return (
    <div className={styles.field}>
      {label}
      <div className={styles.toolbar} role="toolbar" aria-label={`${label} formatting`}>
        {TOOLS.map(({ name, icon, format }) => (
          <button
            key={name}
            type="button"
            className={styles.tool}
            aria-label={name}
            title={name}
            disabled={preview}
            onClick={() => apply(format)}
          >
            <i className={`bi ${icon}`}></i>
          </button>
        ))}
        <button type="button" className={styles.previewToggle} aria-pressed={preview} onClick={() => setPreview((on) => !on)}>
          Preview
        </button>
      </div>
      {preview ? (
        <RichText className={styles.preview} text={value} />
      ) : (
        <textarea
          ref={box}
          className={styles.textarea}
          rows={6}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            const format = { b: bold, i: italic }[e.key.toLowerCase()];
            if (!format || !(e.ctrlKey || e.metaKey)) return;
            e.preventDefault();
            apply(format);
          }}
        />
      )}
    </div>
  );
}
