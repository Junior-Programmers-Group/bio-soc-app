import { useRef, useState } from "react";
import { isWebUrl } from "../../lib/conservation";
import { DESCRIPTION_LIMIT, logoUrl, siteName } from "../../lib/sources";
import { fetchLinkPreview } from "../../services/linkPreview";
import styles from "./PlantModal.module.css";

export interface SourceRow {
  title: string;
  url: string;
  description?: string;
  image?: string;
  /* form state only, never saved; kept on the row so it survives a change of tab */
  editing?: boolean;
  fetching?: boolean;
  error?: string;
}

interface Props {
  /** Section name, e.g. "Ecology". */
  title: string;
  sources: SourceRow[];
  /** Given a function of the newest rows, so a slow fetch cannot undo other edits. */
  onChange: (update: (rows: SourceRow[]) => SourceRow[]) => void;
}

/** The sources of one section: one line each, with the boxes opened only to edit. */
export default function SectionSources({ title, sources, onChange }: Props) {
  const [draft, setDraft] = useState("");
  const addButton = useRef<HTMLButtonElement>(null);

  const edit = (index: number, change: Partial<SourceRow>) =>
    onChange((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  // matched by link, not position: rows can be removed while waiting
  const editLinked = (url: string, change: (row: SourceRow) => Partial<SourceRow>) =>
    onChange((rows) => rows.map((row) => (row.url === url ? { ...row, ...change(row) } : row)));

  const fetchDetails = async (url: string) => {
    editLinked(url, () => ({ fetching: true, error: undefined }));
    try {
      const found = await fetchLinkPreview(url);
      editLinked(url, (row) => {
        const name = row.title.trim() ? row.title : found.title;
        return {
          fetching: false,
          title: name,
          description: found.description.slice(0, DESCRIPTION_LIMIT),
          image: found.image,
          // a page without a title needs one typed
          editing: row.editing || !name,
        };
      });
    } catch (err) {
      editLinked(url, () => ({ fetching: false, error: (err as Error).message, editing: true }));
    }
  };

  /** A link is fetched; other text (a book, say) is the title; nothing opens blank boxes. */
  const add = () => {
    const text = draft.trim();
    setDraft("");
    const url = /^www\./i.test(text) ? `https://${text}` : text;
    if (!text) onChange((rows) => [...rows, { title: "", url: "", editing: true }]);
    else if (isWebUrl(url)) {
      onChange((rows) => [...rows, { title: "", url }]);
      fetchDetails(url);
    } else onChange((rows) => [...rows, { title: text, url: "" }]);
  };

  const remove = (index: number) => (
    <button
      type="button"
      className={styles.sourceIcon}
      onClick={() => onChange((rows) => rows.filter((_, other) => other !== index))}
      aria-label={`Remove ${title} source ${index + 1}`}
    >
      <i className="bi bi-x-lg"></i>
    </button>
  );

  const summaryLine = (row: SourceRow, i: number) => {
    const picture = row.image || logoUrl(row);
    return (
      <div key={i} className={styles.sourceLine}>
        {picture ? (
          <img
            className={row.image ? styles.sourcePicture : styles.sourceLogo}
            src={picture}
            alt=""
            referrerPolicy="no-referrer"
          />
        ) : (
          <i className={`bi bi-journal-text ${styles.sourceLogo}`}></i>
        )}
        <span className={styles.sourceName}>{row.title || row.url}</span>
        <span className={styles.sourceSite}>{row.fetching ? "Fetching details…" : siteName(row)}</span>
        <button
          type="button"
          className={styles.sourceIcon}
          onClick={() => edit(i, { editing: true })}
          disabled={row.fetching}
          aria-label={`Edit ${title} source ${i + 1}`}
        >
          <i className="bi bi-pencil"></i>
        </button>
        {remove(i)}
      </div>
    );
  };

  const boxes = (row: SourceRow, i: number) => (
    <div key={i} className={styles.sourceRow}>
      <input
        className={styles.input}
        value={row.url}
        // the thumbnail and any error belong to the old link
        onChange={(e) => edit(i, { url: e.target.value, image: undefined, error: undefined })}
        readOnly={row.fetching}
        placeholder="https://... (optional)"
        inputMode="url"
        aria-label={`${title} source ${i + 1} link`}
      />
      <button
        type="button"
        className={styles.sourceFetch}
        onClick={() => fetchDetails(row.url)}
        disabled={!isWebUrl(row.url) || row.fetching}
        aria-label={`Fetch details for ${title} source ${i + 1}`}
      >
        {row.fetching ? "Fetching…" : "Fetch details"}
      </button>
      {remove(i)}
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
          <button type="button" className={styles.sourceIcon} onClick={() => edit(i, { image: undefined })}>
            Remove picture
          </button>
        </div>
      )}
      {row.error && (
        <span role="alert" className={styles.sourceError}>
          {row.error}
        </span>
      )}
      <button
        type="button"
        className={styles.sourceFetch}
        onClick={() => edit(i, { editing: false })}
        disabled={!row.title.trim()}
        aria-label={`Done editing ${title} source ${i + 1}`}
      >
        Done
      </button>
    </div>
  );

  return (
    <div className={styles.sources}>
      <span className={styles.label}>Sources</span>
      {sources.map((row, i) => (row.editing ? boxes(row, i) : summaryLine(row, i)))}
      <div className={styles.sourceAdd}>
        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draft.trim()) add();
          }}
          // a pasted link left in the box is not lost on Save or a change of tab
          onBlur={(e) => {
            if (draft.trim() && e.relatedTarget !== addButton.current) add();
          }}
          placeholder="Paste a link, or type a book title"
          aria-label={`New ${title} source`}
        />
        <button
          ref={addButton}
          type="button"
          className={styles.sourceFetch}
          // keeps focus in the box, so leaving it does not add the source a second way
          onMouseDown={(e) => e.preventDefault()}
          onClick={add}
        >
          Add
        </button>
      </div>
    </div>
  );
}
