import { useEffect, useRef, useState } from "react";
import { statusOf } from "../../lib/status";
import styles from "./StatusSelect.module.css";

export interface StatusChoice<K extends string> {
  key: K;
  /** Category name; also decides the colour of the dot. */
  label: string;
  /** IUCN code, shown in brackets. Leave out for "Any status". */
  code?: string;
  count?: number;
}

interface Props<K extends string> {
  choices: Array<StatusChoice<K>>;
  value: K | null;
  onChange: (key: K) => void;
  /** Shown when nothing is chosen. */
  placeholder?: string;
  /** What the drop-down picks; defaults to "Conservation status". */
  ariaLabel?: string;
}

/** The colour class of a choice, by its name; "Any status" and the like stay neutral. */
const colourOf = <K extends string>(choice?: StatusChoice<K>) => statusOf(choice?.label).className;

function Content<K extends string>({ choice }: { choice: StatusChoice<K> }) {
  return (
    <>
      <span className={styles.dot}></span>
      <span className={styles.label}>
        {choice.label}
        {choice.code && ` (${choice.code})`}
      </span>
      {choice.count !== undefined && <span className={styles.count}>{choice.count}</span>}
    </>
  );
}

/** Conservation status drop-down. Built by hand: a <select> cannot show the colours. */
export default function StatusSelect<K extends string>({ choices, value, onChange, placeholder, ariaLabel = "Conservation status" }: Props<K>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = choices.find((choice) => choice.key === value);

  useEffect(() => {
    if (!open) return;
    // bring the list into view inside dialogs and the phone filter sheet
    list.current?.scrollIntoView?.({ block: "nearest" });
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div
      ref={root}
      className={styles.root}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation(); // close the list, not the dialog around it
        close();
      }}
    >
      <button
        ref={button}
        type="button"
        className={`${styles.button} ${colourOf(selected)}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${selected?.label ?? placeholder ?? "none"}`}
      >
        {selected ? <Content choice={selected} /> : <span className={styles.label}>{placeholder}</span>}
        <i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`}></i>
      </button>

      {open && (
        <div ref={list} className={styles.list} role="group" aria-label={`${ariaLabel} options`}>
          {choices.map((choice) => (
            <button
              key={choice.key}
              type="button"
              className={`${styles.option} ${colourOf(choice)} ${choice.key === value ? styles.on : ""}`}
              onClick={() => {
                onChange(choice.key);
                close();
              }}
              aria-pressed={choice.key === value}
            >
              <Content choice={choice} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
