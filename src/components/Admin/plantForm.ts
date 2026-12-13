import type { PlantInput } from "../../services/plantAdmin";
import type { Plant } from "../../types/plant";
import { SECTION_KEYS, type SectionImages, type SectionKey } from "../../types/records";
import { habitOf } from "../../lib/growthHabit";
import { denrOf, iucnOf, isWebUrl, iucnYearOf, FIRST_IUCN_YEAR } from "../../lib/conservation";
import { categoryOf, type StatusKey } from "../../lib/status";

/** A section photo in the form: stored ones have a `name`, newly chosen ones a `file`. */
export interface FormPhoto {
  url: string;
  name?: string;
  file?: File;
}

/** What the New plant / Edit plant form holds while it is open. */
export interface PlantFormData {
  /** Every common name, separated by " / ", as stored. The first one is the display name. */
  commonName: string;
  scientificName: string;
  /** Id of the selected genus row. */
  genus: string;
  author: string;
  botanicalAbbreviation: string;
  year: string;
  /** The status text saved to the database. */
  conservationStatus: string;
  /** Tree, Shrub or Herbaceous; empty when not recorded. */
  growthHabit: string;
  /** IUCN code ("" = not recorded). Kept so editing a plant does not lose it; the form fields come with the plant form item. */
  iucnCategory: string;
  /** DENR code ("" = not recorded). */
  denrClassification: string;
  /** Four digits, or "" when not recorded. */
  iucnYear: string;
  iucnUrl: string;
  denrDao: string;
  denrListing: string;
  /** "Overview" in the form. */
  notes: string;
  morphology: string;
  ecology: string;
  distribution: string;
  uses: string;
  imageFile: File | null;
  imagePreview: string;
  /** The photos each section will have after saving. */
  sectionPhotos: Partial<Record<SectionKey, FormPhoto[]>>;
  /** Names of stored photos taken off in this form. */
  removedPhotos: Partial<Record<SectionKey, string[]>>;
}

export const EMPTY_FORM: PlantFormData = {
  commonName: "",
  scientificName: "",
  genus: "",
  author: "",
  botanicalAbbreviation: "",
  year: "",
  conservationStatus: "",
  growthHabit: "",
  iucnCategory: "",
  denrClassification: "",
  iucnYear: "",
  iucnUrl: "",
  denrDao: "",
  denrListing: "",
  notes: "",
  morphology: "",
  ecology: "",
  distribution: "",
  uses: "",
  imageFile: null,
  imagePreview: "",
  sectionPhotos: {},
  removedPhotos: {},
};

/** Fill the form from an existing plant. */
export const formFromPlant = (plant: Plant): PlantFormData => ({
  commonName: plant.commonNames || plant.commonName,
  scientificName: plant.scientificName,
  genus: plant.genusId ?? "",
  author: plant.author ?? "",
  botanicalAbbreviation: plant.botanicalAbbreviation ?? "",
  year: plant.year ? String(plant.year) : "",
  conservationStatus: plant.conservationStatus ?? "",
  growthHabit: habitOf(plant.growthHabit),
  iucnCategory: iucnOf(plant.iucnCategory),
  denrClassification: denrOf(plant.denrClassification),
  iucnYear: plant.iucnYear ? String(plant.iucnYear) : "",
  iucnUrl: plant.iucnUrl ?? "",
  denrDao: plant.denrDao ?? "",
  denrListing: plant.denrListing ?? "",
  notes: plant.notes ?? "",
  morphology: plant.morphology ?? "",
  ecology: plant.ecology ?? "",
  distribution: plant.distribution ?? "",
  uses: plant.uses ?? "",
  imageFile: null,
  imagePreview: plant.image ?? "",
  sectionPhotos: { ...plant.sectionPhotos },
  removedPhotos: {},
});

/** What the form saves. The image is passed to the service separately. */
export const payloadFromForm = (data: PlantFormData, code?: string): PlantInput => ({
  commonName: data.commonName,
  scientificName: data.scientificName,
  genus: data.genus,
  author: data.author,
  botanicalAbbreviation: data.botanicalAbbreviation,
  year: data.year ? Number(data.year) : undefined,
  conservationStatus: data.conservationStatus,
  growthHabit: data.growthHabit,
  iucnCategory: data.iucnCategory,
  denrClassification: data.denrClassification,
  iucnYear: data.iucnYear,
  iucnUrl: data.iucnUrl,
  denrDao: data.denrDao,
  denrListing: data.denrListing,
  notes: data.notes,
  morphology: data.morphology,
  ecology: data.ecology,
  distribution: data.distribution,
  uses: data.uses,
  code,
});

/** The photo uploads and deletions the form asks for. */
export const imagesFromForm = (data: PlantFormData): SectionImages => {
  const images: SectionImages = {};
  for (const key of SECTION_KEYS) {
    const add = (data.sectionPhotos[key] ?? []).flatMap((photo) => (photo.file ? [photo.file] : []));
    const remove = data.removedPhotos[key] ?? [];
    if (add.length || remove.length) images[key] = { add, remove };
  }
  return images;
};

/** The next free specimen code: NDDU-0012 after NDDU-0011. */
export const nextSpecimenCode = (plants: Array<Pick<Plant, "code">>): string => {
  const highest = plants.reduce((max, plant) => {
    const n = Number(/^NDDU-(\d+)$/.exec(plant.code ?? "")?.[1] ?? 0);
    return Math.max(max, n);
  }, 0);
  return `NDDU-${String(highest + 1).padStart(4, "0")}`;
};

/** Check an image chosen for upload. Returns a message, or "" when it is fine. */
export const validateImage = (file: File): string => {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Please choose an image file (JPG, PNG or WebP).";
  if (file.size > 5 * 1024 * 1024) return "That image is over 5 MB.";
  return "";
};

/** What is missing before the plant can be saved, or "" when it is ready. */
export const validatePlantForm = (data: PlantFormData, isNew: boolean): string => {
  const missing: string[] = [];
  if (!data.commonName.trim()) missing.push("a common name");
  if (!data.genus) missing.push("a genus");
  if (isNew && !data.imageFile) missing.push("a photo");
  if (missing.length) return `Add ${missing.join(", ")} before saving.`;
  if (data.iucnYear.trim() && iucnYearOf(data.iucnYear) === null)
    return `The IUCN assessment year must be a year from ${FIRST_IUCN_YEAR} to now, or left empty.`;
  if (data.iucnUrl.trim() && !isWebUrl(data.iucnUrl)) return "The IUCN reference must be a web address starting with http:// or https://.";
  return "";
};

/** Which status button is on (none for unrecognised text). */
export const toggledStatus = (conservationStatus: string): Exclude<StatusKey, "OTHER"> | null =>
  categoryOf(conservationStatus)?.key ?? null;
