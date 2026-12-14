/**
 * Global (IUCN Red List) and national (DENR) conservation classifications.
 * They are stored as short codes in two independent species fields, `iucnCategory`
 * and `denrClassification`. An empty value means "not recorded", which is not the
 * same as the IUCN category NE (Not Evaluated). Neither one is worked out from the other.
 */
export const IUCN_CATEGORIES = [
  { code: "EX", label: "Extinct" },
  { code: "EW", label: "Extinct in the Wild" },
  { code: "CR", label: "Critically Endangered" },
  { code: "EN", label: "Endangered" },
  { code: "VU", label: "Vulnerable" },
  { code: "NT", label: "Near Threatened" },
  { code: "LC", label: "Least Concern" },
  { code: "DD", label: "Data Deficient" },
  { code: "NE", label: "Not Evaluated" },
] as const;
export type IucnCode = (typeof IUCN_CATEGORIES)[number]["code"];

export const DENR_CLASSIFICATIONS = [
  { code: "CR", label: "Critically Endangered" },
  { code: "EN", label: "Endangered" },
  { code: "VU", label: "Vulnerable" },
  { code: "OTS", label: "Other Threatened Species" },
  { code: "OWS", label: "Other Wildlife Species" },
] as const;
export type DenrCode = (typeof DENR_CLASSIFICATIONS)[number]["code"];

/** The IUCN code a stored text stands for, ignoring case, or "" when it is empty or unknown. */
export const iucnOf = (text?: string): IucnCode | "" =>
  IUCN_CATEGORIES.find((c) => c.code === (text ?? "").trim().toUpperCase())?.code ?? "";

/** The DENR code a stored text stands for, ignoring case, or "" when it is empty or unknown. */
export const denrOf = (text?: string): DenrCode | "" =>
  DENR_CLASSIFICATIONS.find((c) => c.code === (text ?? "").trim().toUpperCase())?.code ?? "";

/** The IUCN Red List began in 1964, so an earlier assessment year cannot be right. */
export const FIRST_IUCN_YEAR = 1964;

/** The assessment year as a number, or null when empty or not a plausible year (never defaults to this year). */
export const iucnYearOf = (value?: string | number | null, now = new Date()): number | null => {
  const text = String(value ?? "").trim();
  if (!/^\d{4}$/.test(text)) return null;
  const year = Number(text);
  return year >= FIRST_IUCN_YEAR && year <= now.getFullYear() ? year : null;
};

/** True for an http or https web address. */
export const isWebUrl = (value?: string): boolean => {
  try {
    const url = new URL((value ?? "").trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

/** PDF of each DENR Administrative Order we have a copy of, by order number. Add a new order here. */
const DENR_ORDER_PDFS: Record<string, string> = {
  "2026-20": "https://apidb.denr.gov.ph/infores/uploads/DAO-2026-20.pdf",
  "2017-11": "https://elibrary.bmb.gov.ph/elibrary/wp-content/uploads/2023/05/dao2017-11.pdf",
};

/** The PDF of the order named in a free text source such as "DENR DAO No. 2026-20", or null. */
export const denrOrderUrl = (source: string): string | null => {
  const order = source.match(/(?<!\d)\d{4}[-–]\d+/)?.[0].replace("–", "-");
  return (order && DENR_ORDER_PDFS[order]) || null;
};

export interface ConservationView {
  global: {
    /** The IUCN category, or null when none is recorded (shown as "Not available"). */
    category: { code: IucnCode; label: string } | null;
    /** Only when a valid year is recorded. */
    year: number | null;
    /** Only when the link is a web address. */
    url: string | null;
  };
  national: {
    classification: { code: DenrCode; label: string } | null;
    dao: string | null;
    listing: string | null;
  };
}

/** What the plant page shows for global and national status. Missing optional values are null, so they can be hidden. */
export const conservationView = (plant: {
  iucnCategory?: string;
  iucnYear?: number | string;
  iucnUrl?: string;
  denrClassification?: string;
  denrDao?: string;
  denrListing?: string;
}): ConservationView => {
  const iucn = IUCN_CATEGORIES.find((c) => c.code === iucnOf(plant.iucnCategory));
  const denr = DENR_CLASSIFICATIONS.find((c) => c.code === denrOf(plant.denrClassification));
  const url = (plant.iucnUrl ?? "").trim();
  return {
    global: {
      category: iucn ? { code: iucn.code, label: iucn.label } : null,
      year: iucnYearOf(plant.iucnYear),
      url: isWebUrl(url) ? url : null,
    },
    national: {
      classification: denr ? { code: denr.code, label: denr.label } : null,
      dao: (plant.denrDao ?? "").trim() || null,
      listing: (plant.denrListing ?? "").trim() || null,
    },
  };
};
