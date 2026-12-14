import { useRef, useState } from "react";
import { isWebUrl } from "../../lib/conservation";
import { DESCRIPTION_LIMIT, logoUrl, siteName, titleFromUrl } from "../../lib/sources";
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
  /** The title was filled in, not typed, so it goes with the link it came from. */
  auto?: boolean;
  /** The link changed and its details have not been fetched yet. */
  stale?: boolean;
}

interface Props {
  /** Section name, e.g. "Ecology". */
  title: string;
  sources: SourceRow[];
  /** Given a function of the newest rows, so a slow fetch cannot undo other edits. */
  onChange: (update: (rows: SourceRow[]) => SourceRow[]) => void;
}

/** "www.x.org" is a link too. */
const asLink = (text: string) => (/^www\./i.test(text) ? `https://${text}` : text);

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
    editLinked(url, () => ({ fetching: true, stale: false, error: undefined }));
    try {
      const found = await fetchLinkPreview(url);
      editLinked(url, (row) => {
        const typed = Boolean(row.title.trim()) && !row.auto;
        const name = typed ? row.title : found.title || row.title;
        return {
          fetching: false,
          title: name,
          auto: !typed,
          description: found.description.slice(0, DESCRIPTION_LIMIT),
          image: found.image,
          // a page without a title needs one typed
          editing: row.editing || !name,
        };
      });
    } catch (err) {
      const { message } = err as Error;
      editLinked(url, (row) => {
        const guess = !row.title.trim() || row.auto;
        return {
          fetching: false,
          editing: true,
          ...(guess && { title: titleFromUrl(url), auto: true }),
          error: guess ? `${message} The title comes from the link.` : message,
        };
      });
    }
  };

  /** A link is fetched; other text (a book, say) is the title; nothing opens blank boxes. */
  const add = (typed = draft) => {
    const text = typed.trim();
    setDraft("");
    const url = asLink(text);
    if (!text) onChange((rows) => [...rows, { title: "", url: "", editing: true }]);
    else if (isWebUrl(url)) {
      onChange((rows) => [...rows, { title: "", url }]);
      fetchDetails(url);
    } else onChange((rows) => [...rows, { title: text, url: "" }]);
  };

  /** A new link in the opened boxes: what belonged to the old one goes. */
  const relink = (index: number, row: SourceRow, url: string) =>
    edit(index, { url, stale: true, image: undefined, error: undefined, ...(row.auto && { title: "", auto: false }) });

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
        onChange={(e) => relink(i, row, e.target.value)}
        // the details are fetched as soon as a link is pasted, or typed and left
        onPaste={(e) => {
          const url = asLink(e.clipboardData.getData("text").trim());
          const { selectionStart, selectionEnd, value } = e.currentTarget;
          if (row.fetching || !isWebUrl(url) || selectionStart !== 0 || selectionEnd !== value.length) return;
          e.preventDefault();
          relink(i, row, url);
          fetchDetails(url);
        }}
        onBlur={() => {
          const url = asLink(row.url.trim());
          if (!row.stale || row.fetching || !isWebUrl(url)) return;
          if (url !== row.url) edit(i, { url });
          fetchDetails(url);
        }}
        readOnly={row.fetching}
        placeholder="https://... (optional)"
        inputMode="url"
        aria-label={`${title} source ${i + 1} link`}
      />
      {remove(i)}
      {row.fetching && <span className={styles.sourceStatus}>Fetching details…</span>}
      <input
        className={`${styles.input} ${styles.sourceWide}`}
        value={row.title}
        onChange={(e) => edit(i, { title: e.target.value, auto: false })}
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
        <>
          <span role="alert" className={styles.sourceError}>
            {row.error}
          </span>
          <button
            type="button"
            className={styles.sourceFetch}
            onClick={() => fetchDetails(row.url)}
            aria-label={`Try again for ${title} source ${i + 1}`}
          >
            Try again
          </button>
        </>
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
          // a pasted link needs no button: its title and summary are fetched at once
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text").trim();
            if (draft.trim() || !isWebUrl(asLink(pasted))) return;
            e.preventDefault();
            add(pasted);
          }}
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
          onClick={() => add()}
        >
          Add
        </button>
      </div>
    </div>
  );
}
