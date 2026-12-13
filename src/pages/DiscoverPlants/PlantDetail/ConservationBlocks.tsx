import type { Plant } from "../../../types/plant";
import { conservationView } from "../../../lib/conservation";
import { plantStatus } from "../../../lib/status";
import styles from "./ConservationBlocks.module.css";

interface RowProps {
  label: string;
  children: React.ReactNode;
}

const Row = ({ label, children }: RowProps) => (
  <div className={styles.row}>
    <dt className={styles.key}>{label}</dt>
    <dd className={styles.value}>{children}</dd>
  </div>
);

/**
 * Global (IUCN) and national (DENR) status as two separate blocks. The main value
 * always shows, as "Not available" when nothing is recorded; optional lines
 * (year, link, DAO, listing) are left out when empty.
 */
export default function ConservationBlocks({ plant }: { plant: Plant }) {
  const { global, national } = conservationView(plant);
  const status = plantStatus(plant);

  return (
    <div className={styles.blocks}>
      <section className={styles.block} aria-labelledby="global-status-title">
        <h2 id="global-status-title" className={styles.title}>
          Global Status <span className={styles.source}>IUCN Red List</span>
        </h2>
        <dl className={styles.list}>
          <Row label="Category">
            {global.category ? (
              <span className={`${styles.badge} ${status.className}`}>
                <span className={styles.dot}></span>
                {global.category.label} ({global.category.code})
              </span>
            ) : (
              <span className={styles.none}>Not available</span>
            )}
          </Row>
          {global.year !== null && <Row label="Assessed">{global.year}</Row>}
          {global.url && (
            <Row label="Reference">
              <a href={global.url} target="_blank" rel="noopener noreferrer">
                View IUCN assessment
              </a>
            </Row>
          )}
        </dl>
      </section>

      <section className={styles.block} aria-labelledby="national-status-title">
        <h2 id="national-status-title" className={styles.title}>
          National Status <span className={styles.source}>DENR</span>
        </h2>
        <dl className={styles.list}>
          <Row label="Classification">
            {national.classification ? (
              <>
                {national.classification.label} ({national.classification.code})
              </>
            ) : (
              <span className={styles.none}>Not available</span>
            )}
          </Row>
          {national.dao && <Row label="Source">{national.dao}</Row>}
          {national.listing && <Row label="Listing">{national.listing}</Row>}
        </dl>
      </section>
    </div>
  );
}
