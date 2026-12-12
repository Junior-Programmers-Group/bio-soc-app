import { useState } from "react";
import type { TaxonomyData } from "../../back-end/hooks/useFetchTaxonomy";
import type { BaseTaxonomyRecord } from "../../back-end/types/taxonomyClass";
import type { Plant } from "../../types/plant";
import { errorMessage } from "../../services/errors";
import { ConfirmModal } from "./SmallModals";
import TaxonomyEditModal from "./TaxonomyEditModal";
import styles from "./tabs.module.css";

type RankKey = keyof TaxonomyData;
type TaxRecord = BaseTaxonomyRecord & Record<string, unknown>;

interface Rank {
  key: RankKey;
  name: string;
  plural: string;
  /** The rank above, whose record this one belongs to. */
  parent: RankKey | "";
  /** Domain and Family also take an optional "date described". */
  hasDate: boolean;
  example: string;
}

const RANKS: Rank[] = [
  { key: "domain", name: "Domain", plural: "domains", parent: "", hasDate: true, example: "Eukarya" },
  { key: "kingdom", name: "Kingdom", plural: "kingdoms", parent: "domain", hasDate: false, example: "Plantae" },
  { key: "phylum", name: "Phylum", plural: "phyla", parent: "kingdom", hasDate: false, example: "Tracheophyta" },
  { key: "class", name: "Class", plural: "classes", parent: "phylum", hasDate: false, example: "Magnoliopsida" },
  { key: "order", name: "Order", plural: "orders", parent: "class", hasDate: false, example: "Fabales" },
  { key: "family", name: "Family", plural: "families", parent: "order", hasDate: true, example: "Fabaceae" },
  { key: "genus", name: "Genus", plural: "genera", parent: "family", hasDate: false, example: "Pterocarpus" },
];

interface FormState {
  parentId: string;
  name: string;
  description: string;
  date: string;
}

const EMPTY: FormState = { parentId: "", name: "", description: "", date: "" };

interface Props {
  taxonomy: TaxonomyData | undefined;
  isMobile: boolean;
  /** Used to stop a genus being deleted while plants still belong to it. */
  plants?: Plant[];
  create: (category: string, fields: Record<string, string>) => Promise<void>;
  update: (category: string, id: string, fields: Record<string, string>) => Promise<void>;
  remove: (category: string, id: string) => Promise<void>;
  onCreated: () => Promise<void>;
  notify: (type: "success" | "error", title: string, message: string) => void;
}

export default function TaxonomyTab({ taxonomy, isMobile, plants = [], create, update, remove, onCreated, notify }: Props) {
  const [rankKey, setRankKey] = useState<RankKey>("genus");
  const [forms, setForms] = useState<Partial<Record<RankKey, FormState>>>({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<TaxRecord | null>(null);
  const [deleting, setDeleting] = useState<TaxRecord | null>(null);

  const records = (key: RankKey) => ((taxonomy?.[key] ?? []) as unknown as TaxRecord[]).slice().sort((a, b) => a.name.localeCompare(b.name));
  const rank = RANKS.find((r) => r.key === rankKey)!;
  const parentRank = RANKS.find((r) => r.key === rank.parent);
  const form = forms[rankKey] ?? EMPTY;
  const setField = (field: keyof FormState, value: string) =>
    setForms((all) => ({ ...all, [rankKey]: { ...(all[rankKey] ?? EMPTY), [field]: value } }));

  const rows = records(rankKey);
  // Same name (ignoring case) under the same parent is already in the taxonomy: reuse it, no description needed.
  const typedName = form.name.trim().toLowerCase();
  const existing =
    typedName && (!rank.parent || form.parentId)
      ? rows.find((r) => r.name.trim().toLowerCase() === typedName && (!rank.parent || r[rank.parent] === form.parentId))
      : undefined;
  const valid = !!form.name.trim() && (!!existing || !!form.description.trim()) && (!rank.parent || !!form.parentId);
  const parentName = parentRank?.name.toLowerCase() ?? "";
  const parentRecords = parentRank ? records(parentRank.key) : [];
  const nameOf = (id: unknown) => parentRecords.find((r) => r.id === id)?.name || "—";

  /** What still points at a record: the records one rank down, or the plants of a genus. */
  const usageOf = (row: TaxRecord): string => {
    const parts: string[] = [];
    RANKS.filter((r) => r.parent === rank.key).forEach((child) => {
      const n = records(child.key).filter((c) => c[rank.key] === row.id).length;
      if (n) parts.push(`${n} ${n === 1 ? child.name.toLowerCase() : child.plural}`);
    });
    if (rank.key === "genus") {
      const n = plants.filter((p) => p.genusId === row.id).length;
      if (n) parts.push(`${n} ${n === 1 ? "plant" : "plants"}`);
    }
    return parts.join(" and ");
  };
  const blockedReason = (row: TaxRecord) => {
    const used = usageOf(row);
    return used ? `Used by ${used}. Remove or move them first.` : "";
  };

  const sameNameElsewhere = (name: string, parentId: string, exceptId: string) =>
    rows.some(
      (r) => r.id !== exceptId && r.name.trim().toLowerCase() === name.trim().toLowerCase() && (!rank.parent || r[rank.parent] === parentId)
    );

  const saveEdit = async (values: { name: string; description: string; parentId: string; date: string }) => {
    if (!editing) return;
    setSaving(true);
    try {
      const payload: Record<string, string> = { name: values.name.trim(), description: values.description.trim() };
      if (rank.parent) payload[rank.parent] = values.parentId;
      if (rank.hasDate && (values.date.trim() || editing.date_discovered)) payload.date_discovered = values.date.trim();
      await update(rank.key, editing.id, payload);
      await onCreated();
      notify("success", `${rank.name} saved`, `${payload.name} was updated.`);
      setEditing(null);
    } catch (err) {
      notify("error", rank.name, errorMessage(err, "Could not save the changes. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await remove(rank.key, deleting.id);
      await onCreated();
      notify("success", `${rank.name} deleted`, `${deleting.name} was removed from the classification.`);
    } catch (err) {
      notify("error", rank.name, errorMessage(err, "Could not delete it. Please try again."));
    } finally {
      setDeleting(null);
      setSaving(false);
    }
  };

  const submit = async () => {
    if (!valid) {
      return notify("error", rank.name, rank.parent ? `Select a ${parentName} and fill in Name and Description.` : "Fill in Name and Description.");
    }
    if (existing) {
      setForms((all) => ({ ...all, [rankKey]: EMPTY }));
      return notify("success", `${rank.name} already exists`, `${existing.name} is already in the classification, so nothing new was added.`);
    }
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        description: form.description.trim(),
      };
      if (rank.parent) payload[rank.parent] = form.parentId;
      if (rank.hasDate && form.date.trim()) payload.date_discovered = form.date.trim();

      await create(rank.key, payload);
      await onCreated();
      setForms((all) => ({ ...all, [rankKey]: EMPTY }));
      notify("success", `${rank.name} created`, `${form.name.trim()} was added to the classification.`);
    } catch (err) {
      notify("error", rank.name, errorMessage(err, "Could not create it. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const parentField = rank.parent && (
    <label className={styles.field}>
      <span>
        Select {parentName}
        <span className={styles.req}> *</span>
      </span>
      <div className={styles.selectWrap}>
        <select className={styles.select} value={form.parentId} onChange={(e) => setField("parentId", e.target.value)}>
          <option value="">Choose a {parentName}…</option>
          {parentRecords.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <i className="bi bi-chevron-down"></i>
      </div>
    </label>
  );

  const nameField = (
    <label className={styles.field}>
      <span>
        Name<span className={styles.req}> *</span>
      </span>
      <input className={styles.input} value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder={`e.g. ${rank.example}`} />
    </label>
  );

  const dateField = rank.hasDate && (
    <label className={styles.field}>
      <span>Date described</span>
      <input className={styles.input} value={form.date} onChange={(e) => setField("date", e.target.value)} placeholder="e.g. 1836" />
    </label>
  );

  const descriptionField = existing ? (
    <p className={styles.hierarchyNote}>
      {existing.name} already exists in the classification. It will be reused, so no description is needed.
    </p>
  ) : (
    <label className={styles.field}>
      <span>
        Description<span className={styles.req}> *</span>
      </span>
      <textarea
        className={styles.textarea}
        rows={3}
        value={form.description}
        onChange={(e) => setField("description", e.target.value)}
        placeholder={`A short description of this ${rank.name.toLowerCase()}`}
      />
    </label>
  );

  const rowButtons = (row: TaxRecord, mobile: boolean) => {
    const blocked = blockedReason(row);
    const btn = mobile ? styles.mIcon : styles.iconBtn;
    const danger = mobile ? styles.mIconDanger : styles.iconBtnDanger;
    return (
      <div className={mobile ? undefined : styles.actions} style={mobile ? { display: "flex" } : undefined}>
        <button type="button" className={btn} onClick={() => setEditing(row)} title="Edit" aria-label={`Edit ${row.name}`}>
          <i className="bi bi-pencil"></i>
        </button>
        <button
          type="button"
          className={`${btn} ${danger}`}
          onClick={() => setDeleting(row)}
          disabled={!!blocked}
          title={blocked || "Delete"}
          aria-label={`Delete ${row.name}`}
        >
          <i className="bi bi-trash3"></i>
        </button>
      </div>
    );
  };

  const modals = (
    <>
      {editing && (
        <TaxonomyEditModal
          rankName={rank.name}
          parentName={parentName}
          parents={parentRecords.map((r) => ({ id: r.id, name: r.name }))}
          hasDate={rank.hasDate}
          initial={{
            name: editing.name,
            description: editing.description ?? "",
            parentId: rank.parent ? String(editing[rank.parent] ?? "") : "",
            date: String(editing.date_discovered ?? ""),
          }}
          busy={saving}
          validate={({ name, parentId }) =>
            sameNameElsewhere(name, parentId, editing.id) ? `A ${rank.name.toLowerCase()} named ${name.trim()} already exists here.` : undefined
          }
          onSave={saveEdit}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmModal
          title={`Delete ${rank.name.toLowerCase()}`}
          message={`Delete ${deleting.name}? This can't be undone.`}
          confirmLabel="Delete"
          busy={saving}
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );

  /* ---------------- phone ---------------- */
  if (isMobile) {
    return (
      <>
        <div className={styles.mRankChips}>
          {RANKS.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`${styles.mChip} ${rankKey === r.key ? styles.mChipOn : ""}`}
              onClick={() => setRankKey(r.key)}
            >
              {r.name}
              <span>{records(r.key).length}</span>
            </button>
          ))}
        </div>

        <div className={styles.mCreate}>
          <div className={styles.mCreateHead}>
            <h3>Create {rank.name}</h3>
            <span>{rank.key}</span>
          </div>
          {parentField}
          {nameField}
          {dateField}
          {descriptionField}
          <button
            type="button"
            className={`${styles.mCreateBtn} ${valid ? "" : styles.mCreateBtnOff}`}
            onClick={submit}
            disabled={saving}
          >
            Create {rank.name}
          </button>
        </div>

        <span className={styles.mHeading}>
          Existing {rank.plural} · {rows.length}
        </span>
        {rows.map((row) => (
          <div key={row.id} className={styles.mExisting}>
            <div className={styles.mExistingText}>
              <b className={rank.key === "genus" ? styles.italic : undefined}>{row.name}</b>
              <span>{parentRank ? `${parentRank.name}: ${nameOf(row[parentRank.key])}` : "Top level"}</span>
            </div>
            {rowButtons(row, true)}
          </div>
        ))}
        {modals}
      </>
    );
  }

  /* ---------------- desktop ---------------- */
  return (
    <div className={styles.taxLayout}>
      <div className={styles.hierarchy}>
        <span className={styles.hierarchyLabel}>Hierarchy</span>
        {RANKS.map((r, i) => (
          <button
            key={r.key}
            type="button"
            className={`${styles.rankBtn} ${rankKey === r.key ? styles.rankOn : ""}`}
            onClick={() => setRankKey(r.key)}
          >
            <span className={styles.rankNum}>{i + 1}</span>
            <span className={styles.rankName}>{r.name}</span>
            <span className={styles.rankCount}>{records(r.key).length}</span>
          </button>
        ))}
        <p className={styles.hierarchyNote}>Create from the top down. Each level needs its parent to exist first.</p>
      </div>

      <div className={styles.taxMain}>
        <div className={styles.createCard}>
          <div className={styles.createHead}>
            <div>
              <h3>Create {rank.name}</h3>
              <span>{rank.parent ? `Belongs to a ${parentName} · ${rows.length} existing` : "Top level of the classification"}</span>
            </div>
            <span className={styles.keyTag}>{rank.key}</span>
          </div>
          <div className={styles.createBody}>
            <div className={styles.col}>
              {parentField}
              {nameField}
              {dateField}
            </div>
            <div className={styles.col}>{descriptionField}</div>
          </div>
          <div className={styles.createFoot}>
            <span>
              <span className={styles.req}>*</span> Required
            </span>
            <div className={styles.createFootButtons}>
              <button type="button" className={styles.clearBtn} onClick={() => setForms((all) => ({ ...all, [rankKey]: EMPTY }))}>
                Clear
              </button>
              <button
                type="button"
                className={`${styles.createBtn} ${valid ? "" : styles.createBtnOff}`}
                onClick={submit}
                disabled={saving}
              >
                Create {rank.name}
              </button>
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.existingHead}>
            <h3>Existing {rank.plural}</h3>
            <span>{rows.length}</span>
          </div>
          <div className={styles.existingCols}>
            <span>Name</span>
            <span>{parentRank ? parentRank.name : "Date described"}</span>
            <span>Description</span>
            <span></span>
          </div>
          {rows.map((row) => (
            <div key={row.id} className={styles.existingRow}>
              <b className={rank.key === "genus" ? styles.italic : undefined}>{row.name}</b>
              <span>{parentRank ? nameOf(row[parentRank.key]) : String(row.date_discovered || "—")}</span>
              <span className={styles.ellipsis}>{row.description}</span>
              {rowButtons(row, false)}
            </div>
          ))}
        </div>
      </div>
      {modals}
    </div>
  );
}
