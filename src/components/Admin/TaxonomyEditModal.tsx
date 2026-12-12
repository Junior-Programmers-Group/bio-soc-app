import { useState } from "react";
import Modal from "./Modal";
import modalStyles from "./modalStyles";
import styles from "./SmallModals.module.css";

interface Option {
  id: string;
  name: string;
}

interface Props {
  /** "Genus", "Family", ... */
  rankName: string;
  /** Name of the rank above ("family" for a genus); empty for a Domain. */
  parentName: string;
  parents: Option[];
  hasDate: boolean;
  initial: { name: string; description: string; parentId: string; date: string };
  busy: boolean;
  /** Returns an error message to show in the form, or nothing when the values are fine. */
  validate: (values: { name: string; parentId: string }) => string | undefined;
  onSave: (values: { name: string; description: string; parentId: string; date: string }) => void;
  onClose: () => void;
}

/** "Edit genus / family / ...": change the name, description, parent and date of one record. */
export default function TaxonomyEditModal({ rankName, parentName, parents, hasDate, initial, busy, validate, onSave, onClose }: Props) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");
  const set = (field: keyof typeof initial, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.name.trim() || !values.description.trim() || (parentName && !values.parentId)) {
      return setError(parentName ? `Select a ${parentName} and fill in Name and Description.` : "Fill in Name and Description.");
    }
    const problem = validate({ name: values.name, parentId: values.parentId });
    if (problem) return setError(problem);
    onSave(values);
  };

  return (
    <Modal title={`Edit ${rankName.toLowerCase()}`} width={460} onClose={onClose}>
      <form onSubmit={submit}>
        <div className={styles.form}>
          {parentName && (
            <label className={styles.field}>
              {rankName === "Genus" ? "Family" : parentName.charAt(0).toUpperCase() + parentName.slice(1)}
              <select className={styles.input} value={values.parentId} onChange={(e) => set("parentId", e.target.value)}>
                <option value="">Choose a {parentName}…</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={styles.field}>
            Name
            <input className={styles.input} value={values.name} onChange={(e) => set("name", e.target.value)} />
          </label>
          {hasDate && (
            <label className={styles.field}>
              Date described
              <input className={styles.input} value={values.date} onChange={(e) => set("date", e.target.value)} placeholder="e.g. 1836" />
            </label>
          )}
          <label className={styles.field}>
            Description
            <textarea className={styles.input} style={{ height: "auto", padding: "10px 12px" }} rows={4} value={values.description} onChange={(e) => set("description", e.target.value)} />
          </label>
          {error && <span className={styles.helper} role="alert" style={{ color: "var(--danger)" }}>{error}</span>}
        </div>
        <div className={modalStyles.footBar}>
          <span></span>
          <div className={modalStyles.footButtons}>
            <button type="button" className={modalStyles.secondary} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={modalStyles.primary} disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
