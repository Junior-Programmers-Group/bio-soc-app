import { useEffect, useRef, useState } from "react";
import styles from "./DescriptionCell.module.css";

interface Props {
  text: string;
  /** What the box is about, for screen readers: "Description of Dalbergia". */
  label: string;
  /** Show the text on one line (table) or wrapped to two lines (phone). */
  lines?: 1 | 2;
}

/**
 * A short description that opens into a box with the whole text when it is chosen.
 * The box is positioned against the window so a table's edge never cuts it off.
 */
export default function DescriptionCell({ text, label, lines = 1 }: Props) {
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!box) return;
    const close = () => setBox(null);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    // Scrolling the page closes the box; scrolling inside the box just scrolls its text.
    const onScroll = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [box]);

  if (!text.trim()) return <span className={styles.none}>No description</span>;

  const toggle = () => {
    if (box) return setBox(null);
    const r = button.current!.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
    // Open below the text, or above it when there's no room under it.
    const below = r.bottom + 8;
    const top = below + 200 > window.innerHeight ? Math.max(12, r.top - 8 - 200) : below;
    setBox({ top, left, width });
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${styles.text} ${lines === 2 ? styles.two : styles.one}`}
        onClick={toggle}
        aria-expanded={!!box}
        aria-label={`${label}: ${box ? "hide" : "show full text"}`}
        title="Click to read all"
      >
        {text}
      </button>
      {box && (
        <div ref={panel} className={styles.box} role="dialog" aria-label={label} style={{ top: box.top, left: box.left, width: box.width }}>
          <span className={styles.heading}>{label}</span>
          <p>{text}</p>
        </div>
      )}
    </>
  );
}
