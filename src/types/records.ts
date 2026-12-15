import type { SectionSources } from "../lib/sources";

// Shapes of the PocketBase records the app reads. They mirror the live schema:
// `species` has exactly these fields; morphology/ecology/distribution/uses live in `details`.

/** A taxonomy row (genus, family, order, ...). Parents arrive in `expand` when requested. */
export interface TaxonRecord {
  id: string;
  name?: string;
  /** Only on kingdom rows: id of the domain. */
  domain?: string | string[];
  expand?: Record<string, TaxonRecord | TaxonRecord[] | undefined>;
}

/** A row of the `species` collection. */
export interface SpeciesRecord {
  id: string;
  collectionId?: string;
  collectionName?: string;
  commonName?: string;
  scientificName?: string;
  /** Specimen code, e.g. NDDU-0001. */
  code?: string;
  created?: string;
  updated?: string;
  /** Id of the genus row. */
  genus?: string;
  author?: string;
  /** Shown beside the scientific name; separate from the author. */
  botanicalAbbreviation?: string;
  year?: number;
  conservationStatus?: string;
  /** Tree, Shrub or Herbaceous. Empty when not recorded. */
  growthHabit?: string;
  /** One of the words in lib/origin. Empty when not recorded. */
  origin?: string;
  /** Global status as an IUCN code (EX, EW, CR, EN, VU, NT, LC, DD, NE). Empty when not recorded. */
  iucnCategory?: string;
  /** National status as a DENR code (CR, EN, VU, OTS, OWS). Empty when not recorded. */
  denrClassification?: string;
  /** Year of the IUCN assessment. Stored like `year`, so it can arrive as text. */
  iucnYear?: number | string;
  iucnUrl?: string;
  /** DENR Administrative Order, e.g. "DAO 2017-11". */
  denrDao?: string;
  /** Page, annex, section or entry in that order. */
  denrListing?: string;
  notes?: string;
  /** File name of the main image. */
  field?: string;
  expand?: { genus?: TaxonRecord | TaxonRecord[] };
}

/** A row of the `details` collection (one per species). */
export interface DetailsRecord {
  id: string;
  collectionId?: string;
  collectionName?: string;
  species: string;
  morphology?: string;
  ecology?: string;
  distribution?: string;
  uses?: string;
  /** Optional photo file names for each section. */
  morphologyImage?: string[];
  ecologyImage?: string[];
  distributionImage?: string[];
  usesImage?: string[];
  /** JSON: sources per section, including the overview. Read it with `sourcesOf`. */
  sources?: unknown;
}

/** The sections stored in `details`: each has a text and optional `<key>Image` photos. */
export const SECTION_KEYS = ["morphology", "ecology", "distribution", "uses"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Matches "max select" on the `<key>Image` fields in PocketBase. */
export const MAX_SECTION_PHOTOS = 5;

/** A stored section photo. */
export interface SectionPhoto {
  /** File name, needed to remove it. */
  name: string;
  url: string;
}

/** Photo changes to save, per section: files to upload and file names to delete. */
export type SectionImages = Partial<Record<SectionKey, { add: File[]; remove: string[] }>>;

/** The long-text fields stored in `details`. */
export interface PlantDetailsInput {
  morphology: string;
  ecology: string;
  distribution: string;
  uses: string;
  /** Left out of the save when undefined, so it cannot be wiped by accident. */
  sources?: SectionSources;
}
