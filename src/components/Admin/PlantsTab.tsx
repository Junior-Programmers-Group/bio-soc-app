import { useState } from "react";
import type { Plant } from "../../types/plant";
import { denrStatus, plantStatus, STATUS_OPTIONS, type DenrKey, type StatusKey } from "../../lib/status";
import { DENR_CLASSIFICATIONS } from "../../lib/conservation";
import { startsAWord } from "../../lib/search";
import { formatMonthDay } from "../../lib/format";
import PlantPhoto from "../Flora/PlantPhoto";
import StatusSelect from "../Flora/StatusSelect";
import styles from "./tabs.module.css";

interface Props {
  plants: Plant[];
  isMobile: boolean;
  /** Category to start filtered by, when arriving from the Overview. */
  initialStatus?: StatusKey;
  /** Classification to start filtered by, when arriving from the Overview. */
  initialNational?: DenrKey;
  onQr: (plant: Plant) => void;
  onEdit: (plant: Plant) => void;
  onDelete: (plant: Plant) => void;
}

type Filter = "All" | StatusKey;
type NationalFilter = "All" | DenrKey;

const FILTERS: Array<{ key: Filter; label: string; code?: string }> = [
  { key: "All", label: "All" },
  ...STATUS_OPTIONS.map((s) => ({ key: s.key, label: s.label, code: s.key })),
];

export default function PlantsTab({ plants, isMobile, initialStatus, initialNational, onQr, onEdit, onDelete }: Props) {
  const [filter, setFilter] = useState<Filter>(initialStatus ?? "All");
  const [national, setNational] = useState<NationalFilter>(initialNational ?? "All");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const searched = plants.filter(
    (p) => !q || startsAWord([p.commonName, p.scientificName, p.code], q)
  );
  const countOf = (key: Filter) =>
    key === "All" ? searched.length : searched.filter((p) => plantStatus(p).key === key).length;
  const nationalCount = (key: NationalFilter) =>
    key === "All" ? searched.length : searched.filter((p) => denrStatus(p).key === key).length;
  const items = searched
    .filter((p) => filter === "All" || plantStatus(p).key === filter)
    .filter((p) => national === "All" || denrStatus(p).key === national);

  const nationalFilter = (
    <StatusSelect
      ariaLabel="National status"
      choices={[
        { key: "All" as NationalFilter, label: "All national" },
        ...DENR_CLASSIFICATIONS.map((c) => ({ key: c.code as NationalFilter, label: c.label, code: c.code })),
        // only when some plant has no DENR classification recorded
        ...(plants.some((p) => denrStatus(p).key === "NONE") ? [{ key: "NONE" as NationalFilter, label: "Not recorded" }] : []),
      ].map((f) => ({ ...f, count: nationalCount(f.key) }))}
      value={national}
      onChange={setNational}
    />
  );

  const statusFilter = (
    <StatusSelect
      ariaLabel="Global status"
      choices={[
        ...FILTERS,
        // only when some plant has no IUCN category recorded
        ...(plants.some((p) => plantStatus(p).key === "OTHER")
          ? [{ key: "OTHER" as const, label: "Not recorded" }]
          : []),
      ].map((f) => ({ ...f, count: countOf(f.key) }))}
      value={filter}
      onChange={setFilter}
    />
  );

  /* ---------------- phone ---------------- */
  if (isMobile) {
    return (
      <>
        <div className={styles.mSearch}>
          <i className="bi bi-search"></i>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search plants" aria-label="Search plants" />
        </div>
        {statusFilter}
        {nationalFilter}
        {items.map((plant) => {
          const status = plantStatus(plant);
          return (
            <div key={plant.id} className={`${styles.mCard} ${status.className}`}>
              {plant.image ? (
                <div className={styles.mThumb}>
                  <PlantPhoto src={plant.thumbnail || plant.image} alt="" />
                </div>
              ) : (
                <span className={styles.mNoThumb}>
                  <i className="bi bi-image"></i>
                </span>
              )}
              <div className={styles.mName}>
                <b>{plant.commonName}</b>
                <span className={styles.mMeta}>
                  <span className={styles.mono}>{plant.code}</span>
                  <span className={styles.shortStatus}>
                    <span className={styles.pillDot}></span>
                    {status.short}
                  </span>
                </span>
              </div>
              <button type="button" className={styles.mIcon} onClick={() => onQr(plant)} title="QR tag" aria-label="QR tag">
                <i className="bi bi-qr-code"></i>
              </button>
              <button type="button" className={styles.mIcon} onClick={() => onEdit(plant)} title="Edit" aria-label="Edit">
                <i className="bi bi-pencil"></i>
              </button>
            </div>
          );
        })}
        {items.length === 0 && <p className={styles.empty}>No plants found</p>}
      </>
    );
  }

  /* ---------------- desktop ---------------- */
  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <div className={styles.statusFilter}>{statusFilter}</div>
          <div className={styles.statusFilter}>{nationalFilter}</div>
        </div>
        <div className={styles.search}>
          <i className="bi bi-search"></i>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or code" aria-label="Search by name or code" />
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.plantHead}>
          <span>Code</span>
          <span>Plant</span>
          <span>Family</span>
          <span>Status</span>
          <span>Updated</span>
          <span>Actions</span>
        </div>
        {items.map((plant) => {
          const status = plantStatus(plant);
          return (
            <div key={plant.id} className={`${styles.plantRow} ${status.className}`}>
              <span className={styles.code}>{plant.code}</span>
              <div className={styles.plantCell}>
                {plant.image ? (
                  <div className={styles.thumb}>
                    <PlantPhoto src={plant.thumbnail || plant.image} alt="" />
                  </div>
                ) : (
                  <span className={styles.noThumb}>
                    <i className="bi bi-image"></i>
                  </span>
                )}
                <div className={styles.plantName}>
                  <b>{plant.commonName}</b>
                  <i>{plant.scientificName}</i>
                </div>
              </div>
              <span className={styles.family}>{plant.family}</span>
              <span className={styles.pill}>
                <span className={styles.pillDot}></span>
                {status.label}
              </span>
              <span className={styles.updated}>{formatMonthDay(plant.updated)}</span>
              <div className={styles.actions}>
                <button type="button" className={styles.iconBtn} onClick={() => onQr(plant)} title="QR tag" aria-label="QR tag">
                  <i className="bi bi-qr-code"></i>
                </button>
                <button type="button" className={styles.iconBtn} onClick={() => onEdit(plant)} title="Edit" aria-label="Edit">
                  <i className="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                  onClick={() => onDelete(plant)}
                  title="Delete"
                  aria-label="Delete"
                >
                  <i className="bi bi-trash3"></i>
                </button>
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className={styles.empty}>No plants found</p>}
      </div>
    </>
  );
}
