import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import modalStyles from "./modalStyles";
import { createPlant, updatePlant } from "../../services/plantAdmin";
import { errorMessage } from "../../services/errors";
import { splitCommonNames } from "../../lib/format";
import { DENR_CLASSIFICATIONS, IUCN_CATEGORIES } from "../../lib/conservation";
import { GROWTH_HABITS, habitsOf, habitText, type GrowthHabit } from "../../lib/growthHabit";
import { INTRODUCED_KINDS, ORIGINS, originGroup, originOf } from "../../lib/origin";
import StatusSelect from "../Flora/StatusSelect";
import Dropdown from "../Flora/Dropdown";
import type { Plant } from "../../types/plant";
import { MAX_SECTION_PHOTOS, type SectionKey } from "../../types/records";
import RichTextArea from "./RichTextArea";
import SectionPhotos from "./SectionPhotos";
import SectionSources, { type SourceRow } from "./SectionSources";
import { SOURCE_KEYS, type SourceKey } from "../../lib/sources";
import { fetchLinkPreview } from "../../services/linkPreview";
import {
  EMPTY_FORM,
  formFromPlant,
  imagesFromForm,
  nextSpecimenCode,
  payloadFromForm,
  validateImage,
  findProblem,
  withPreviews,
  type FormTab,
  type PlantFormData,
} from "./plantForm";
import styles from "./PlantModal.module.css";

export interface GenusOption {
  id: string;
  name: string;
}

interface Props {
  /** The plant being edited, or null for "New plant". */
  plant: Plant | null;
  plants: Plant[];
  genera: GenusOption[];
  onSaved: (name: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

const TABS: { key: FormTab; label: string }[] = [
  { key: "basics", label: "Basics" },
  { key: "conservation", label: "Conservation" },
  { key: "content", label: "Content" },
];

const sectionTitle = (key: SourceKey) => key[0].toUpperCase() + key.slice(1);

/** New plant / Edit plant. */
export default function PlantModal({ plant, plants, genera, onSaved, onError, onClose }: Props) {
  const isNew = plant === null;
  const [form, setForm] = useState<PlantFormData>(() => (plant ? formFromPlant(plant) : EMPTY_FORM));
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<FormTab>("basics");
  const [section, setSection] = useState<SourceKey>("overview");
  const fileInput = useRef<HTMLInputElement>(null);
  const objectUrl = useRef("");
  const sectionUrls = useRef<string[]>([]);

  // free the previews of chosen files when the dialog closes
  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    sectionUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const set = <K extends keyof PlantFormData>(key: K, value: PlantFormData[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toggleHabit = (habit: GrowthHabit) =>
    setForm((current) => {
      const chosen = habitsOf(current.growthHabit);
      const next = chosen.includes(habit) ? chosen.filter((h) => h !== habit) : [...chosen, habit];
      return { ...current, growthHabit: habitText(habitsOf(next.join(","))) };
    });

  const chooseFile = (file: File | undefined) => {
    if (!file) return;
    const problem = validateImage(file);
    if (problem) return onError(problem);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    setForm((current) => ({ ...current, imageFile: file, imagePreview: objectUrl.current }));
  };

  const addSectionPhotos = (key: SectionKey, files: File[]) => {
    const room = MAX_SECTION_PHOTOS - (form.sectionPhotos[key]?.length ?? 0);
    const usable = files.filter((file) => !validateImage(file));
    const problem = files.map(validateImage).find(Boolean);
    if (problem) onError(problem);
    else if (usable.length > room) onError(`Each section takes up to ${MAX_SECTION_PHOTOS} photos.`);

    const added = usable.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }));
    sectionUrls.current.push(...added.map((photo) => photo.url));
    setForm((current) => ({
      ...current,
      sectionPhotos: { ...current.sectionPhotos, [key]: [...(current.sectionPhotos[key] ?? []), ...added] },
    }));
  };

  const removeSectionPhoto = (key: SectionKey, index: number) =>
    setForm((current) => {
      const photos = current.sectionPhotos[key] ?? [];
      const name = photos[index]?.name;
      return {
        ...current,
        sectionPhotos: { ...current.sectionPhotos, [key]: photos.filter((_, i) => i !== index) },
        removedPhotos: name
          ? { ...current.removedPhotos, [key]: [...(current.removedPhotos[key] ?? []), name] }
          : current.removedPhotos,
      };
    });

  const setSources = (key: SourceKey, update: (rows: SourceRow[]) => SourceRow[]) =>
    setForm((current) => ({ ...current, sources: { ...current.sources, [key]: update(current.sources[key]) } }));

  const save = async () => {
    const problem = findProblem(form, isNew);
    if (problem) {
      setTab(problem.tab);
      if (problem.section) {
        setSection(problem.section);
        setSources(problem.section, (rows) => rows.map((row, i) => (i === problem.source ? { ...row, editing: true } : row)));
      }
      return onError(problem.message);
    }

    setSaving(true);
    try {
      const image = form.imageFile ?? undefined;
      const complete = { ...form, sources: await withPreviews(form.sources, fetchLinkPreview) };
      if (plant) {
        await updatePlant(plant.id, payloadFromForm(complete), image, imagesFromForm(form));
      } else {
        await createPlant(payloadFromForm(complete, nextSpecimenCode(plants)), image, imagesFromForm(form));
      }
      onSaved(splitCommonNames(form.commonName).name);
    } catch (err) {
      onError(errorMessage(err, "Failed to save plant"));
      setSaving(false);
    }
  };

  const filled = (key: SourceKey) =>
    Boolean(
      (key === "overview" ? form.notes : form[key]).trim() ||
        form.sources[key].length ||
        (key !== "overview" && form.sectionPhotos[key]?.length)
    );
  const textKey = section === "overview" ? "notes" : section;

  return (
    <Modal title={plant ? `Edit ${plant.commonName}` : "New plant"} width={760} titleSize="large" onClose={onClose}>
      <div className={styles.tabs} role="group" aria-label="Form parts">
        {TABS.map(({ key, label }) => (
          <button key={key} type="button" className={styles.tab} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {/* keyed, so each part opens at its top */}
      <div key={`${tab}-${section}`} className={`${styles.body} ${tab === "basics" ? "" : styles.single}`}>
        {tab === "basics" && (
          <>
            <div className={styles.photoCol}>
              <span className={styles.label}>Photo</span>
              <button
                type="button"
                className={styles.dropzone}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  chooseFile(e.dataTransfer.files?.[0]);
                }}
                aria-label={form.imagePreview ? "Change photo" : "Add photo"}
              >
                {form.imagePreview ? (
                  <img src={form.imagePreview} alt="" />
                ) : (
                  <>
                    <i className="bi bi-cloud-arrow-up"></i>
                    <span className={styles.dropTitle}>Drop or browse</span>
                    <span className={styles.dropNote}>JPG or PNG, 5 MB max</span>
                  </>
                )}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png"
                className={styles.fileInput}
                onChange={(e) => {
                  chooseFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
                tabIndex={-1}
              />
            </div>

            <div className={styles.fields}>
              <div className={styles.row2}>
                <label className={styles.field}>
                  Common name
                  <input
                    className={styles.input}
                    value={form.commonName}
                    onChange={(e) => set("commonName", e.target.value)}
                    placeholder="e.g. Narra"
                  />
                </label>
                <label className={styles.field}>
                  Scientific name
                  <input
                    className={`${styles.input} ${styles.italic}`}
                    value={form.scientificName}
                    onChange={(e) => set("scientificName", e.target.value)}
                    placeholder="e.g. Pterocarpus indicus"
                  />
                </label>
              </div>

              <div className={styles.row3}>
                <div className={styles.field}>
                  Genus
                  <Dropdown
                    ariaLabel="Genus"
                    italic
                    options={[{ value: "", label: "Choose a genus" }, ...genera.map((g) => ({ value: g.id, label: g.name }))]}
                    value={form.genus}
                    onChange={(id) => set("genus", id)}
                  />
                </div>
                <label className={styles.field}>
                  Botanical abbreviation
                  <input
                    className={styles.input}
                    value={form.botanicalAbbreviation}
                    onChange={(e) => set("botanicalAbbreviation", e.target.value)}
                  />
                </label>
                <label className={styles.field}>
                  Year
                  <input
                    className={styles.input}
                    value={form.year}
                    onChange={(e) => set("year", e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                  />
                </label>
              </div>
              <span className={styles.helper}>Family, order and class are filled in from the genus.</span>

              <label className={styles.field}>
                Author
                <input className={styles.input} value={form.author} onChange={(e) => set("author", e.target.value)} />
              </label>

              <div className={styles.field}>
                Growth habit
                <div className={styles.pills} role="group" aria-label="Growth habit">
                  {GROWTH_HABITS.map((habit) => (
                    <button
                      key={habit}
                      type="button"
                      className={styles.pill}
                      aria-pressed={habitsOf(form.growthHabit).includes(habit)}
                      onClick={() => toggleHabit(habit)}
                    >
                      {habit}
                    </button>
                  ))}
                </div>
              </div>
              <span className={styles.helper}>Pick all that apply.</span>

              <div className={styles.field}>
                Origin
                <div className={styles.pills} role="group" aria-label="Origin">
                  {ORIGINS.map((origin) => {
                    const on = originGroup(form.origin) === origin;
                    return (
                      <button
                        key={origin}
                        type="button"
                        className={styles.pill}
                        aria-pressed={on}
                        onClick={() => set("origin", on ? "" : origin)}
                      >
                        {origin}
                      </button>
                    );
                  })}
                </div>
              </div>
              {originGroup(form.origin) === "Introduced" && (
                <div className={styles.field}>
                  Kind of introduced plant
                  <div className={styles.pills} role="group" aria-label="Kind of introduced plant">
                    {INTRODUCED_KINDS.map((kind) => {
                      const on = originOf(form.origin) === kind;
                      return (
                        <button
                          key={kind}
                          type="button"
                          className={styles.pill}
                          aria-pressed={on}
                          onClick={() => set("origin", on ? "Introduced" : kind)}
                        >
                          {kind}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {tab === "conservation" && (
          <div className={styles.fields}>
          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Global Conservation Status</legend>
            <div className={styles.field}>
              IUCN category
              <StatusSelect
                ariaLabel="IUCN category"
                choices={[{ key: "", label: "Not recorded" }, ...IUCN_CATEGORIES.map((c) => ({ key: c.code, label: c.label, code: c.code }))]}
                value={form.iucnCategory}
                onChange={(key) => set("iucnCategory", key)}
              />
            </div>
            <div className={styles.row2}>
              <label className={styles.field}>
                IUCN assessment year
                <input
                  className={styles.input}
                  value={form.iucnYear}
                  onChange={(e) => set("iucnYear", e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  placeholder="e.g. 2020"
                />
              </label>
              <label className={styles.field}>
                IUCN reference URL
                <input
                  className={styles.input}
                  value={form.iucnUrl}
                  onChange={(e) => set("iucnUrl", e.target.value)}
                  placeholder="https://www.iucnredlist.org/..."
                  inputMode="url"
                />
              </label>
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>National Conservation Status</legend>
            <div className={styles.field}>
              DENR classification
              <StatusSelect
                ariaLabel="DENR classification"
                choices={[{ key: "", label: "Not recorded" }, ...DENR_CLASSIFICATIONS.map((c) => ({ key: c.code, label: c.label, code: c.code }))]}
                value={form.denrClassification}
                onChange={(key) => set("denrClassification", key)}
              />
            </div>
            <div className={styles.row2}>
              <label className={styles.field}>
                DENR Administrative Order
                <input
                  className={styles.input}
                  value={form.denrDao}
                  onChange={(e) => set("denrDao", e.target.value)}
                  placeholder="e.g. DAO 2026-20"
                />
              </label>
              <label className={styles.field}>
                DENR listing reference
                <input
                  className={styles.input}
                  value={form.denrListing}
                  onChange={(e) => set("denrListing", e.target.value)}
                  placeholder="Page, annex, section or entry (optional)"
                />
              </label>
            </div>
          </fieldset>
          {form.conservationStatus && (
            <span className={styles.helper}>
              Previous single status, kept until it is checked: {form.conservationStatus}. It is not copied into either section.
            </span>
          )}
          </div>
        )}

        {tab === "content" && (
          <div className={styles.fields}>
            <div className={styles.pills} role="group" aria-label="Sections">
              {SOURCE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={styles.pill}
                  aria-pressed={section === key}
                  data-filled={filled(key)}
                  title={filled(key) ? "Has content" : undefined}
                  onClick={() => setSection(key)}
                >
                  {sectionTitle(key)}
                </button>
              ))}
            </div>
            <RichTextArea label={sectionTitle(section)} value={form[textKey]} onChange={(text) => set(textKey, text)} />
            {section !== "overview" && (
              <SectionPhotos
                title={sectionTitle(section)}
                photos={form.sectionPhotos[section] ?? []}
                onAdd={(files) => addSectionPhotos(section, files)}
                onRemove={(index) => removeSectionPhoto(section, index)}
              />
            )}
            <SectionSources
              title={sectionTitle(section)}
              sources={form.sources[section]}
              onChange={(update) => setSources(section, update)}
            />
          </div>
        )}
      </div>

      <div className={modalStyles.footBar}>
        <span className={modalStyles.footNote}>A QR tag is generated when you save.</span>
        <div className={modalStyles.footButtons}>
          <button type="button" className={modalStyles.secondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={modalStyles.primary} onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save plant"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
