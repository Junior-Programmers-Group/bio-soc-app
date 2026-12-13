import { useEffect, useRef, useState } from "react";
import styles from "./Dropdown.module.css";

export interface DropdownOption<V extends string> {
  value: V;
  label: string;
  /** Small text on the right of the option, such as a count. */
  hint?: string;
}

interface Props<V extends string> {
  options: Array<DropdownOption<V>>;
  value: V;
  onChange: (value: V) => void;
  /** What the drop-down picks, for screen readers: "Genus", "Role of ...". */
  ariaLabel: string;
  /** Shown when no option has the current value. */
  placeholder?: string;
  disabled?: boolean;
  title?: string;
  /** Smaller button, for use inside a table row. */
  small?: boolean;
  /** Tinted border, for a filter that is switched on. */
  active?: boolean;
  /** Show the chosen name in italics (scientific names). */
  italic?: boolean;
}

/**
 * Drop-down with the same look as the conservation status picker, for plain choices.
 * A native <select> cannot be styled, so this one is built by hand.
 */
export default function Dropdown<V extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  placeholder = "Choose…",
  disabled = false,
  title,
  small = false,
  active = false,
  italic = false,
}: Props<V>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    // bring the list into view inside dialogs and the phone filter sheet, and show the chosen option
    list.current?.scrollIntoView?.({ block: "nearest" });
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const move = (step: 1 | -1 | "first" | "last") => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    if (!items.length) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = step === "first" ? 0 : step === "last" ? items.length - 1 : Math.min(Math.max(at + step, 0), items.length - 1);
    items[next].focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation(); // close the list, not the dialog around it
      close();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (!open) return setOpen(true);
      move(e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : e.key === "Home" ? "first" : "last");
    }
  };

  return (
    <div ref={root} className={`${styles.root} ${small ? styles.small : ""}`} onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className={`${styles.button} ${active ? styles.active : ""} ${italic && selected && value !== "" ? styles.italic : ""}`}
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${selected?.label ?? placeholder}`}
      >
        <span className={styles.label}>{selected?.label ?? placeholder}</span>
        <i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`}></i>
      </button>

      {open && (
        <div ref={list} className={styles.list} role="listbox" aria-label={ariaLabel}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={`${styles.option} ${option.value === value ? styles.on : ""}`}
              onClick={() => {
                onChange(option.value);
                close();
              }}
            >
              <span className={styles.optionLabel}>{option.label}</span>
              {option.hint && <span className={styles.hint}>{option.hint}</span>}
              {option.value === value && <i className={`bi bi-check2 ${styles.check}`}></i>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
