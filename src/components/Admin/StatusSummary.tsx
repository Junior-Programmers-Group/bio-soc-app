import type { Plant } from "../../types/plant";
import { statusOf, STATUS_OPTIONS, type StatusKey } from "../../lib/status";
import styles from "./StatusSummary.module.css";

interface Props {
  plants: Plant[];
  /** Show the plants of one category. */
  onOpen: (key: StatusKey) => void;
}

/**
 * How the plants spread over the IUCN categories: one bar and the counts.
 * It stays this size however many plants there are.
 */
export default function StatusSummary({ plants, onOpen }: Props) {
  const countOf = (key: StatusKey) => plants.filter((p) => statusOf(p.conservationStatus).key === key).length;
  const rows = STATUS_OPTIONS.map((option) => ({
    key: option.key as StatusKey,
    label: option.label,
    code: option.key as string,
    className: statusOf(option.label).className,
    count: countOf(option.key),
  }));
  // blank or unrecognised text, listed only when there is some
  if (countOf("OTHER")) {
    rows.push({ key: "OTHER", label: "No recognised status", code: "", className: statusOf("").className, count: countOf("OTHER") });
  }

  return (
    <section className={styles.panel} aria-label="Conservation status summary">
      <div className={styles.head}>
        <h3>Conservation status</h3>
        <span>Choose a category to see its plants</span>
      </div>

      <div className={styles.bar} aria-hidden="true">
        {rows
          .filter((row) => row.count)
          .map((row) => (
            <span key={row.key} className={`${styles.slice} ${row.className}`} style={{ flexGrow: row.count }}></span>
          ))}
      </div>

      <div className={styles.legend}>
        {rows.map((row) => (
          <button
            key={row.key}
            type="button"
            className={`${styles.item} ${row.className}`}
            onClick={() => onOpen(row.key)}
            disabled={row.count === 0}
          >
            <span className={styles.dot}></span>
            <span className={styles.name}>
              {row.label}
              {row.code && ` (${row.code})`}
            </span>
            <span className={styles.count}>{row.count}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
