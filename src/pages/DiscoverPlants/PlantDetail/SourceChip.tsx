import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { logoUrl, siteName, type Source } from "../../../lib/sources";
import styles from "./SourceChip.module.css";

/** A picture from another website; left out if it cannot be loaded. */
function RemoteImage({ src, className }: { src?: string | null; className: string }) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src) return null;
  return <img src={src} alt="" className={className} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}

/** A chip under a section that lists where the information comes from: on hover, click or tap. */
export default function SourceChip({ sources }: { sources?: Source[] }) {
  const [open, setOpen] = useState(false);
  const hovering = useRef(false);
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLSpanElement>(null);

  // the floating list must stay on screen: shift it left, or drop it below the chip
  useLayoutEffect(() => {
    const list = panel.current;
    const chip = root.current;
    if (!open || !list || !chip || getComputedStyle(list).position !== "absolute") return;
    const at = chip.getBoundingClientRect();
    list.style.left = `${Math.min(0, window.innerWidth - 16 - at.left - list.offsetWidth)}px`;
    list.classList.toggle(styles.below, at.top < list.offsetHeight);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPress = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  if (!sources?.length) return null;
  const [first] = sources;

  return (
    <span
      ref={root}
      className={styles.sources}
      onMouseEnter={() => {
        hovering.current = true;
        setOpen(true);
      }}
      onMouseLeave={() => {
        hovering.current = false;
        setOpen(false);
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && !hovering.current && setOpen(false)}
    >
      <button
        type="button"
        className={styles.chip}
        aria-expanded={open}
        // a click while hovering must not close what the hover just opened
        onClick={() => setOpen((was) => hovering.current || !was)}
      >
        <RemoteImage src={logoUrl(first)} className={styles.logo} />
        <span className={styles.first}>{siteName(first) ?? first.title}</span>
        {sources.length > 1 && <span> +{sources.length - 1}</span>}
      </button>
      {open && (
        <span ref={panel} className={styles.panel}>
          <span className={styles.list} role="list">
            {sources.map((source, i) => {
              const site = siteName(source);
            const body = (
              <>
                {site && (
                  <span className={styles.site}>
                    <RemoteImage src={logoUrl(source)} className={styles.logo} />
                    {site}
                  </span>
                )}
                <span className={styles.row}>
                  <span className={styles.text}>
                    <span className={styles.title}>{source.title}</span>
                    {source.description && <span className={styles.summary}>{source.description}</span>}
                  </span>
                  <RemoteImage src={source.image} className={styles.thumb} />
                </span>
              </>
            );
            return (
              <span key={i} className={styles.item} role="listitem">
                {site ? (
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    {body}
                  </a>
                ) : (
                  <span className={styles.entry}>{body}</span>
                )}
              </span>
            );
            })}
          </span>
        </span>
      )}
    </span>
  );
}
