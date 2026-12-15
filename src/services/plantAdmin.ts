import { originOf } from "../lib/origin";
import pb from "../back-end/db";
import {
  SECTION_KEYS,
  type DetailsRecord,
  type PlantDetailsInput,
  type SectionImages,
  type SpeciesRecord,
} from "../types/records";
import { clearPlantCache } from "./plantService";
import { errorMessage } from "./errors";
import { denrOf, iucnOf, iucnYearOf } from "../lib/conservation";
import { sourcesOf } from "../lib/sources";

/** A species row joined with its `details` row. */
export interface PlantRecord extends SpeciesRecord, Partial<PlantDetailsInput> {}

/** What the admin form can save: the species fields plus the four detail texts. */
export interface PlantInput extends Partial<PlantDetailsInput> {
  commonName: string;
  scientificName?: string;
  /** Specimen code, e.g. NDDU-0001. Set once when the plant is created. */
  code?: string;
  /** Id of the genus row. */
  genus?: string;
  author?: string;
  botanicalAbbreviation?: string;
  year?: number | string;
  conservationStatus?: string;
  growthHabit?: string;
  origin?: string;
  /** Left out of the save when undefined, so a form that does not show it cannot wipe it. */
  iucnCategory?: string;
  denrClassification?: string;
  iucnYear?: number | string;
  iucnUrl?: string;
  denrDao?: string;
  denrListing?: string;
  notes?: string;
}

const hasSources = (details: PlantDetailsInput) => Object.keys(details.sources ?? {}).length > 0;

/**
 * Stop before anything is written when the database cannot keep the sources,
 * so no photo is uploaded twice and no half-made plant is left behind.
 */
async function assertSourcesCanBeStored(details: PlantDetailsInput): Promise<void> {
  if (!hasSources(details)) return;
  const { items } = await pb.collection("details").getList<DetailsRecord>(1, 1, { requestKey: null });
  if (items.length > 0 && !("sources" in items[0])) {
    throw new Error(`Nothing was saved: ${new SourcesNotStoredError().message}. Remove the sources to save the rest.`);
  }
}

/** The same for the origin, which PocketBase would otherwise drop without saying. */
async function assertOriginCanBeStored(origin?: string): Promise<void> {
  if (!originOf(origin)) return;
  const { items } = await pb.collection("species").getList<SpeciesRecord>(1, 1, { requestKey: null });
  if (items.length > 0 && !("origin" in items[0])) {
    throw new Error(
      'Nothing was saved: the database has no "origin" field yet (see docs/07-pocketbase-setup.md). ' +
        'Set the origin back to "Not recorded" to save the rest.'
    );
  }
}

const detailsOf = (data: PlantInput): PlantDetailsInput => ({
  morphology: data.morphology ?? "",
  ecology: data.ecology ?? "",
  distribution: data.distribution ?? "",
  uses: data.uses ?? "",
  ...(data.sources !== undefined && { sources: sourcesOf(data.sources) }),
});

/** The database has no `sources` field, so PocketBase dropped what was entered. */
class SourcesNotStoredError extends Error {
  constructor() {
    super('the database has no "sources" field yet (see docs/07-pocketbase-setup.md)');
  }
}

/** Request body for the `species` collection. Only real schema fields are sent. */
const speciesBody = (data: PlantInput, imageFile?: File): FormData | Record<string, unknown> => {
  const fields = {
    commonName: data.commonName.trim(),
    scientificName: (data.scientificName ?? "").trim(),
    genus: data.genus ?? "",
    author: (data.author ?? "").trim(),
    botanicalAbbreviation: (data.botanicalAbbreviation ?? "").trim(),
    conservationStatus: (data.conservationStatus ?? "").trim(),
    growthHabit: (data.growthHabit ?? "").trim(),
    notes: (data.notes ?? "").trim(),
  };
  const year = data.year ? Number(data.year) : null;
  // Sent only when given, so saving never clears a value the form did not load
  const conservation = {
    ...(data.origin !== undefined && { origin: originOf(data.origin) }),
    ...(data.iucnCategory !== undefined && { iucnCategory: iucnOf(data.iucnCategory) }),
    ...(data.denrClassification !== undefined && { denrClassification: denrOf(data.denrClassification) }),
    ...(data.iucnYear !== undefined && { iucnYear: iucnYearOf(data.iucnYear) ?? "" }),
    ...(data.iucnUrl !== undefined && { iucnUrl: data.iucnUrl.trim() }),
    ...(data.denrDao !== undefined && { denrDao: data.denrDao.trim() }),
    ...(data.denrListing !== undefined && { denrListing: data.denrListing.trim() }),
  };
  // The code is sent only when given (new plants), so editing never renumbers a tagged plant
  const withCode = { ...fields, ...conservation, ...(data.code && { code: data.code }) };

  if (!imageFile) return { ...withCode, year };

  const form = new FormData();
  Object.entries(withCode).forEach(([key, value]) => form.append(key, String(value)));
  if (year) form.append("year", String(year));
  form.append("field", imageFile, imageFile.name);
  return form;
};

/** Request body for the `details` collection: plain data unless a photo changed. */
const detailsBody = (
  plantId: string,
  details: PlantDetailsInput,
  images: SectionImages
): FormData | Record<string, unknown> => {
  const fields = { species: plantId, ...details };
  const changed = SECTION_KEYS.filter((key) => images[key]);
  if (changed.length === 0) return fields;

  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) =>
    form.append(key, typeof value === "string" ? value : JSON.stringify(value))
  );
  // PocketBase: "name+" adds files to a field, "name-" deletes the named ones
  changed.forEach((key) => {
    images[key]?.remove.forEach((name) => form.append(`${key}Image-`, name));
    images[key]?.add.forEach((file) => form.append(`${key}Image+`, file, file.name));
  });
  return form;
};

/** Update the plant's `details` row, creating it if it does not exist. */
async function saveDetails(
  plantId: string,
  details: PlantDetailsInput,
  images: SectionImages
): Promise<void> {
  const existing = await pb.collection("details").getList<DetailsRecord>(1, 1, {
    filter: pb.filter("species = {:id}", { id: plantId }),
    requestKey: null,
  });

  const body = detailsBody(plantId, details, images);
  const saved =
    existing.items.length > 0
      ? await pb.collection("details").update<DetailsRecord>(existing.items[0].id, body)
      : await pb.collection("details").create<DetailsRecord>(body);

  // PocketBase silently drops unknown fields; only reached when there was no row to check first
  if (hasSources(details) && !("sources" in saved)) throw new SourcesNotStoredError();
}

/**
 * Create a plant and its details. If the details cannot be saved the new plant is
 * removed again, so the database never keeps a plant without details.
 */
export async function createPlant(
  data: PlantInput,
  imageFile?: File,
  sectionImages: SectionImages = {}
): Promise<PlantRecord> {
  await assertSourcesCanBeStored(detailsOf(data));
  await assertOriginCanBeStored(data.origin);

  try {
    const record = await pb.collection("species").create<SpeciesRecord>(speciesBody(data, imageFile));

    try {
      await saveDetails(record.id, detailsOf(data), sectionImages);
    } catch (detailsError) {
      try {
        await pb.collection("species").delete(record.id);
      } catch {
        throw new Error(
          `"${data.commonName}" was created, but its description sections could not be saved ` +
            `(${errorMessage(detailsError)}) and the plant could not be removed again. ` +
            `Find it in the list, open Edit and save it again.`
        );
      }
      throw new Error(
        `Nothing was saved: the description sections could not be stored (${errorMessage(detailsError)}).`
      );
    }

    return { ...record, ...detailsOf(data) };
  } finally {
    clearPlantCache();
  }
}

/** Update a plant and its details. Tells the admin if only part of the save worked. */
export async function updatePlant(
  id: string,
  data: PlantInput,
  imageFile?: File,
  sectionImages: SectionImages = {}
): Promise<PlantRecord> {
  await assertSourcesCanBeStored(detailsOf(data));
  await assertOriginCanBeStored(data.origin);

  try {
    const record = await pb.collection("species").update<SpeciesRecord>(id, speciesBody(data, imageFile));

    try {
      await saveDetails(id, detailsOf(data), sectionImages);
    } catch (detailsError) {
      // everything else in the details row was stored
      if (detailsError instanceof SourcesNotStoredError) {
        throw new Error(`Everything except the sources was saved: ${detailsError.message}.`);
      }
      throw new Error(
        `The plant information was saved, but the description sections ` +
          `(morphology, ecology, distribution, uses) were not: ${errorMessage(detailsError)}. ` +
          `Please save again.`
      );
    }

    return { ...record, ...detailsOf(data) };
  } finally {
    clearPlantCache();
  }
}

/**
 * Delete a plant and its details. The details go first (they point at the plant);
 * if the plant itself cannot be deleted, the details are put back.
 */
export async function deletePlant(id: string): Promise<void> {
  const rows = await pb.collection("details").getFullList<DetailsRecord>({
    filter: pb.filter("species = {:id}", { id }),
    requestKey: null,
  });

  const removed: DetailsRecord[] = [];
  try {
    for (const row of rows) {
      await pb.collection("details").delete(row.id);
      removed.push(row);
    }
    await pb.collection("species").delete(id);
  } catch (error) {
    const restored = await Promise.allSettled(
      removed.map((row) =>
        pb.collection("details").create({
          id: row.id,
          species: row.species,
          morphology: row.morphology ?? "",
          ecology: row.ecology ?? "",
          distribution: row.distribution ?? "",
          uses: row.uses ?? "",
          ...(row.sources != null && { sources: row.sources }),
        })
      )
    );
    if (restored.some((result) => result.status === "rejected")) {
      throw new Error(
        `The plant could not be deleted (${errorMessage(error)}) and its description sections ` +
          `could not be restored. Open the plant and re-enter them.`
      );
    }
    // deleting a row also deletes its files, so photos cannot be put back
    if (removed.some((row) => SECTION_KEYS.some((key) => row[`${key}Image`]?.length))) {
      throw new Error(
        `The plant could not be deleted (${errorMessage(error)}). Its text was kept, but the ` +
          `section photos were removed. Open the plant and add them again.`
      );
    }
    throw error;
  } finally {
    clearPlantCache();
  }
}
