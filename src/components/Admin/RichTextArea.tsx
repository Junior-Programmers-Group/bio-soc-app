import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { docFromMarkup, markupFromDoc } from "../../lib/richText";
import styles from "./PlantModal.module.css";

interface Props {
  label: string;
  /** Read once, when the box opens: afterwards the editor holds the text. */
  value: string;
  onChange: (value: string) => void;
}

const TOOLS = [
  { name: "Bold", icon: "bi-type-bold", mark: "bold" },
  { name: "Italic", icon: "bi-type-italic", mark: "italic" },
  { name: "Bulleted list", icon: "bi-list-ul", mark: "bulletList" },
  { name: "Numbered list", icon: "bi-list-ol", mark: "orderedList" },
] as const;

/** A section's text box, showing bold, italics and lists as the plant page will. */
export default function RichTextArea({ label, value, onChange }: Props) {
  const editor = useEditor({
    // only what the saved text can hold
    extensions: [
      StarterKit.configure({
        blockquote: false,
        code: false,
        codeBlock: false,
        heading: false,
        horizontalRule: false,
        link: false,
        strike: false,
        underline: false,
      }),
    ],
    content: docFromMarkup(value),
    editorProps: {
      attributes: {
        class: `${styles.textarea} ${styles.editor}`,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor }) => onChange(markupFromDoc(editor.getJSON())),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor }) => TOOLS.map((tool) => editor.isActive(tool.mark)),
  });

  const apply = (mark: (typeof TOOLS)[number]["mark"]) => {
    const chain = editor.chain().focus();
    if (mark === "bold") chain.toggleBold().run();
    else if (mark === "italic") chain.toggleItalic().run();
    else if (mark === "bulletList") chain.toggleBulletList().run();
    else chain.toggleOrderedList().run();
  };

  return (
    <div className={styles.field}>
      {label}
      <div className={styles.toolbar} role="toolbar" aria-label={`${label} formatting`}>
        {TOOLS.map(({ name, icon, mark }, i) => (
          <button
            key={name}
            type="button"
            className={styles.tool}
            aria-label={name}
            aria-pressed={active[i]}
            title={name}
            // keeps the selection in the text while a button is clicked
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(mark)}
          >
            <i className={`bi ${icon}`}></i>
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
