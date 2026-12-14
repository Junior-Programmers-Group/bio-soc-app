import { useState } from "react";
import { isWebUrl } from "../../lib/conservation";
import { DESCRIPTION_LIMIT } from "../../lib/sources";
import { fetchLinkPreview } from "../../services/linkPreview";
import styles from "./PlantModal.module.css";

export interface SourceRow {
  title: string;
  url: string;
  description?: string;
  image?: string;
}

interface Props {
  /** Section name, e.g. "Ecology". */
  title: string;
  sources: SourceRow[];
  /** Given a function of the newest rows, so a slow fetch cannot undo other edits. */
  onChange: (update: (rows: SourceRow[]) => SourceRow[]) => void;
}

/** The sources of one section: a title and an optional link, summary and thumbnail each. */
export default function SectionSources({ title, sources, onChange }: Props) {
  const [fetching, setFetching] = useState("");
  const [error, setError] = useState("");

  const edit = (index: number, change: Partial<SourceRow>) =>
    onChange((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  const fetchDetails = async (url: string) => {
    setFetching(url);
    setError("");
    try {
      const found = await fetchLinkPreview(url);
      // matched by link, not position: rows can be removed while waiting
      onChange((rows) =>
        rows.map((row) =>
          row.url === url
            ? {
                ...row,
                title: row.title.trim() ? row.title : found.title,
                description: found.description.slice(0, DESCRIPTION_LIMIT),
                image: found.image,
              }
            : row
        )
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setFetching("");
    }
  };

  return (
    <div className={styles.sources}>
      {sources.map((row, i) => (
        <div key={i} className={styles.sourceRow}>
          <input
            className={styles.input}
            value={row.url}
            // the thumbnail belongs to the old link
            onChange={(e) => edit(i, { url: e.target.value, image: undefined })}
            placeholder="https://... (optional)"
            inputMode="url"
            aria-label={`${title} source ${i + 1} link`}
          />
          <button
            type="button"
            className={styles.sourceFetch}
            onClick={() => fetchDetails(row.url)}
            disabled={!isWebUrl(row.url) || fetching !== ""}
            aria-label={`Fetch details for ${title} source ${i + 1}`}
          >
            {fetching && fetching === row.url ? "Fetching…" : "Fetch details"}
          </button>
          <button
            type="button"
            className={styles.sourceRemove}
            onClick={() => onChange((rows) => rows.filter((_, other) => other !== i))}
            aria-label={`Remove ${title} source ${i + 1}`}
          >
            <i className="bi bi-x-lg"></i>
          </button>
          <input
            className={`${styles.input} ${styles.sourceWide}`}
            value={row.title}
            onChange={(e) => edit(i, { title: e.target.value })}
            placeholder="Title"
            aria-label={`${title} source ${i + 1} title`}
          />
          <textarea
            className={`${styles.textarea} ${styles.sourceWide}`}
            rows={2}
            maxLength={DESCRIPTION_LIMIT}
            value={row.description ?? ""}
            onChange={(e) => edit(i, { description: e.target.value })}
            placeholder="Short summary (optional)"
            aria-label={`${title} source ${i + 1} summary`}
          />
          {row.image && (
            <div className={styles.sourceThumb}>
              <img src={row.image} alt="" referrerPolicy="no-referrer" />
              <button type="button" className={styles.sourceRemove} onClick={() => edit(i, { image: undefined })}>
                Remove picture
              </button>
            </div>
          )}
        </div>
      ))}
      {error && (
        <span role="alert" className={styles.sourceError}>
          {error}
        </span>
      )}
      <button type="button" className={styles.more} onClick={() => onChange((rows) => [...rows, { title: "", url: "" }])}>
        <i className="bi bi-plus-circle"></i>
        Add source
      </button>
    </div>
  );
}
