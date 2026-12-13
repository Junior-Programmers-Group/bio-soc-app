import type { Plant } from "../../types/plant";
import { DENR_CLASSIFICATIONS } from "../../lib/conservation";
import { denrStatus, plantStatus, statusOf, STATUS_OPTIONS, type DenrKey, type StatusKey } from "../../lib/status";
import styles from "./StatusSummary.module.css";

interface Row<K extends string> {
  key: K;
  label: string;
  code: string;
  className: string;
  count: number;
}

interface PanelProps<K extends string> {
  title: string;
  rows: Array<Row<K>>;
  onOpen: (key: K) => void;
}

/** One bar and the counts. It stays this size however many plants there are. */
function SummaryPanel<K extends string>({ title, rows, onOpen }: PanelProps<K>) {
  return (
    <section className={styles.panel} aria-label={`${title} summary`}>
      <div className={styles.head}>
        <h3>{title}</h3>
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

interface Props<K extends string> {
  plants: Plant[];
  /** Show the plants of one category. */
  onOpen: (key: K) => void;
}

/** How the plants spread over the global (IUCN) categories. */
export default function StatusSummary({ plants, onOpen }: Props<StatusKey>) {
  const countOf = (key: StatusKey) => plants.filter((p) => plantStatus(p).key === key).length;
  const rows: Array<Row<StatusKey>> = STATUS_OPTIONS.map((option) => ({
    key: option.key,
    label: option.label,
    code: option.key,
    className: statusOf(option.label).className,
    count: countOf(option.key),
  }));
  // no IUCN category recorded, listed only when there is some
  if (countOf("OTHER")) {
    rows.push({ key: "OTHER", label: "Not recorded", code: "", className: statusOf("").className, count: countOf("OTHER") });
  }
  return <SummaryPanel title="Global conservation status" rows={rows} onOpen={onOpen} />;
}

/** How the plants spread over the national (DENR) classifications. Counted on its own, apart from IUCN. */
export function NationalStatusSummary({ plants, onOpen }: Props<DenrKey>) {
  const countOf = (key: DenrKey) => plants.filter((p) => denrStatus(p).key === key).length;
  const rows: Array<Row<DenrKey>> = DENR_CLASSIFICATIONS.map((c) => ({
    key: c.code,
    label: c.label,
    code: c.code,
    className: denrStatus({ denrClassification: c.code }).className,
    count: countOf(c.code),
  }));
  if (countOf("NONE")) {
    rows.push({ key: "NONE", label: "Not recorded", code: "", className: denrStatus({}).className, count: countOf("NONE") });
  }
  return <SummaryPanel title="National conservation status" rows={rows} onOpen={onOpen} />;
}
