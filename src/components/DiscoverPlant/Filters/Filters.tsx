import { useEffect, useRef } from "react";
import {
  MORE_RANKS,
  type HabitFilter,
  type HabitRow,
  type NationalFilter,
  type NationalRow,
  type OriginFilter,
  type OriginRow,
  type RankFilter,
  type RankKey,
  type StatusFilter,
  type StatusRow,
} from "../../../pages/DiscoverPlants/discoverLogic";
import StatusSelect from "../../Flora/StatusSelect";
import Dropdown from "../../Flora/Dropdown";
import styles from "./Filters.module.css";

interface SelectProps {
  filter: RankFilter;
  onChange: (key: RankKey, value: string) => void;
  /** Phone version: taller, bigger text, no option count. */
  compact?: boolean;
}

/** One rank drop-down (Family, Genus, ...). Genus values are italic. */
function TaxSelect({ filter, onChange, compact = false }: SelectProps) {
  const on = filter.value !== "";
  return (
    <div className={`${styles.field} ${compact ? styles.fieldCompact : ""}`}>
      <span className={styles.fieldLabel}>
        {filter.label}
        {!compact && <span className={styles.fieldCount}>{filter.options.length}</span>}
      </span>
      <Dropdown
        ariaLabel={filter.label}
        active={on}
        italic={filter.key === "genus"}
        options={[{ value: "", label: filter.any }, ...filter.options.map((option) => ({ value: option, label: option }))]}
        value={filter.value}
        onChange={(value) => onChange(filter.key, value)}
      />
    </div>
  );
}

/** The origin drop-down. Native includes endemic, and Introduced includes its four kinds. */
function OriginSelect({ rows, value, onChange, compact = false }: {
  rows: OriginRow[];
  value: OriginFilter;
  onChange: (origin: OriginFilter) => void;
  compact?: boolean;
}) {
  return (
    <div className={`${styles.field} ${compact ? styles.fieldCompact : ""}`}>
      <span className={styles.fieldLabel}>Origin</span>
      <Dropdown
        ariaLabel="Origin"
        active={value !== "All"}
        options={rows.map((row) => ({
          value: row.key,
          label: row.label,
          hint: row.key === "All" ? undefined : String(row.count),
        }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}

/** One button per growth habit; several can be on, and a plant with any of them shows. */
function HabitPicker({ rows, value, onChange }: {
  rows: HabitRow[];
  value: HabitFilter;
  onChange: (habits: HabitFilter) => void;
}) {
  return (
    <>
      {rows.map(({ key, count }) => {
        const on = value.includes(key);
        return (
          <button
            key={key}
            type="button"
            className={styles.habit}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((h) => h !== key) : [...value, key])}
          >
            {key}
            <span className={styles.habitCount}>{count}</span>
          </button>
        );
      })}
    </>
  );
}

const nationalChoices = (rows: NationalRow[]) =>
  rows.map((row) => ({ ...row, code: row.key === "All" || row.key === "NONE" ? undefined : row.key }));

const statusChoices = (rows: StatusRow[]) =>
  rows.map((row) => ({ ...row, code: row.key === "All" ? undefined : row.key }));

interface CommonProps {
  rankFilters: RankFilter[];
  statusRows: StatusRow[];
  status: StatusFilter;
  onStatus: (status: StatusFilter) => void;
  nationalRows: NationalRow[];
  national: NationalFilter;
  onNational: (status: NationalFilter) => void;
  originRows: OriginRow[];
  origin: OriginFilter;
  onOrigin: (origin: OriginFilter) => void;
  habitRows: HabitRow[];
  habit: HabitFilter;
  onHabit: (habit: HabitFilter) => void;
  onRank: (key: RankKey, value: string) => void;
  onClear: () => void;
  hasFilter: boolean;
  moreOpen: boolean;
  onToggleMore: () => void;
}

const mainRanks = (filters: RankFilter[]) => filters.filter((f) => !MORE_RANKS.includes(f.key));
const moreRanks = (filters: RankFilter[]) => filters.filter((f) => MORE_RANKS.includes(f.key));

/** Desktop filter sidebar. */
export function FilterSidebar(props: CommonProps) {
  const { originRows, origin, onOrigin, rankFilters, statusRows, status, onStatus, nationalRows, national, onNational, habitRows, habit, onHabit, onRank, onClear, hasFilter, moreOpen, onToggleMore } = props;
  const moreCount = moreRanks(rankFilters).filter((f) => f.value).length;
  const sidebar = useRef<HTMLElement>(null);

  // CSS cannot read an element's own height, which the sticky position needs
  useEffect(() => {
    const el = sidebar.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => el.style.setProperty("--height", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <aside ref={sidebar} className={styles.sidebar} aria-label="Filters">
      <div className={styles.sidebarHead}>
        <span className={styles.sidebarTitle}>Filters</span>
        {hasFilter && (
          <button type="button" className={styles.clearAll} onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      {mainRanks(rankFilters).map((filter) => (
        <TaxSelect key={filter.key} filter={filter} onChange={onRank} />
      ))}

      <div className={styles.statusBlock}>
        <span className={styles.statusTitle}>Global conservation status</span>
        <StatusSelect ariaLabel="Global conservation status" choices={statusChoices(statusRows)} value={status} onChange={onStatus} />
      </div>

      <div className={styles.statusBlock}>
        <span className={styles.statusTitle}>National conservation status</span>
        <StatusSelect ariaLabel="National conservation status" choices={nationalChoices(nationalRows)} value={national} onChange={onNational} />
      </div>

      <OriginSelect rows={originRows} value={origin} onChange={onOrigin} />

      <div className={styles.statusBlock}>
        <span className={styles.statusTitle}>Growth habit</span>
        <div className={styles.habits} role="group" aria-label="Growth habit">
          <HabitPicker rows={habitRows} value={habit} onChange={onHabit} />
        </div>
      </div>

      <div className={styles.moreBlock}>
        <button type="button" className={styles.moreToggle} onClick={onToggleMore} aria-expanded={moreOpen}>
          <span>More classification</span>
          <span className={styles.moreRight}>
            {moreCount > 0 && <span className={styles.moreCount}>{moreCount}</span>}
            <i className={`bi ${moreOpen ? "bi-chevron-up" : "bi-chevron-down"}`}></i>
          </span>
        </button>
        {moreOpen &&
          moreRanks(rankFilters).map((filter) => (
            <TaxSelect key={filter.key} filter={filter} onChange={onRank} />
          ))}
      </div>
    </aside>
  );
}

interface SheetProps extends CommonProps {
  count: number;
  countWord: string;
  onClose: () => void;
}

/** Phone filter bottom sheet. */
export function FilterSheet(props: SheetProps) {
  const { originRows, origin, onOrigin, rankFilters, statusRows, status, onStatus, nationalRows, national, onNational, habitRows, habit, onHabit, onRank, onClear, moreOpen, onToggleMore, count, countWord, onClose } = props;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Filters">
        <span className={styles.grab}></span>
        <div className={styles.sheetHead}>
          <h3>Filters</h3>
          <button type="button" className={styles.reset} onClick={onClear}>
            Reset
          </button>
        </div>

        <div className={styles.sheetGrid}>
          {mainRanks(rankFilters).map((filter) => (
            <TaxSelect key={filter.key} filter={filter} onChange={onRank} compact />
          ))}
        </div>

        <div className={styles.chipsBlock}>
          <span className={styles.chipsTitle}>Global conservation status</span>
          <StatusSelect ariaLabel="Global conservation status" choices={statusChoices(statusRows)} value={status} onChange={onStatus} />
        </div>

        <div className={styles.chipsBlock}>
          <span className={styles.chipsTitle}>National conservation status</span>
          <StatusSelect ariaLabel="National conservation status" choices={nationalChoices(nationalRows)} value={national} onChange={onNational} />
        </div>

        <div className={styles.sheetGrid}>
          <OriginSelect rows={originRows} value={origin} onChange={onOrigin} compact />
        </div>

        <div className={styles.chipsBlock}>
          <span className={styles.chipsTitle}>Growth habit</span>
          <div className={styles.habits} role="group" aria-label="Growth habit">
            <HabitPicker rows={habitRows} value={habit} onChange={onHabit} />
          </div>
        </div>

        <button type="button" className={styles.sheetMore} onClick={onToggleMore} aria-expanded={moreOpen}>
          <span>More classification</span>
          <i className={`bi ${moreOpen ? "bi-chevron-up" : "bi-chevron-down"}`}></i>
        </button>
        {moreOpen && (
          <div className={styles.sheetGrid}>
            {moreRanks(rankFilters).map((filter) => (
              <TaxSelect key={filter.key} filter={filter} onChange={onRank} compact />
            ))}
          </div>
        )}

        <button type="button" className={styles.show} onClick={onClose}>
          Show {count} {countWord}
        </button>
      </div>
    </div>
  );
}
