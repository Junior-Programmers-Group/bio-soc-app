import styles from "./status.module.css";
import { DENR_CLASSIFICATIONS, IUCN_CATEGORIES, type DenrCode } from "./conservation";

export type StatusKey = "LC" | "NT" | "VU" | "EN" | "CR" | "EW" | "EX" | "DD" | "NE" | "OTHER";

export interface StatusInfo {
  key: StatusKey;
  /** Text shown in badges, e.g. "Least Concern". */
  label: string;
  /** Short code for tight spaces, e.g. "LC". */
  short: string;
  /** CSS class that sets --s-bg, --s-fg and --s-dot for this status. */
  className: string;
}

/** The IUCN Red List categories, in IUCN order. */
export const STATUS_OPTIONS: Array<{ key: Exclude<StatusKey, "OTHER">; label: string }> = [
  { key: "LC", label: "Least Concern" },
  { key: "NT", label: "Near Threatened" },
  { key: "VU", label: "Vulnerable" },
  { key: "EN", label: "Endangered" },
  { key: "CR", label: "Critically Endangered" },
  { key: "EW", label: "Extinct in the Wild" },
  { key: "EX", label: "Extinct" },
  { key: "DD", label: "Data Deficient" },
  { key: "NE", label: "Not Evaluated" },
];

const classFor: Record<StatusKey, string> = {
  LC: styles.lc,
  NT: styles.nt,
  VU: styles.vu,
  EN: styles.en,
  CR: styles.cr,
  EW: styles.ew,
  EX: styles.ex,
  DD: styles.dd,
  NE: styles.ne,
  OTHER: styles.other,
};

/** The DENR classes IUCN has no category for. */
const nationalClass: Record<string, string> = {
  "other threatened species": styles.ots,
  "other wildlife species": styles.ows,
};

/** The category a stored text begins with, e.g. "Data Deficient (DD)". */
export const categoryOf = (text?: string) => {
  const value = (text ?? "").trim().toLowerCase();
  // longest name first, so "Extinct in the Wild" is not read as "Extinct"
  return [...STATUS_OPTIONS]
    .sort((a, b) => b.label.length - a.label.length)
    .find((s) => value.startsWith(s.label.toLowerCase()));
};

/** "Data Deficient (DD)" -> "DD"; "Not Evaluated (by IUCN)" -> "NE". */
const shortFor = (text: string): string => {
  const code = text.match(/\(([A-Z]{2,3})\)/);
  if (code) return code[1];
  const initials = text
    .replace(/\(.*\)/, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .join("");
  return initials.slice(0, 3) || "-";
};

/**
 * Map the free-text conservation status stored in the database to an IUCN
 * category. Anything else gets a neutral badge that keeps its own wording.
 */
export const statusOf = (text?: string): StatusInfo => {
  const value = (text ?? "").trim();
  const known = categoryOf(value);
  if (known) {
    return { key: known.key, label: known.label, short: known.key, className: classFor[known.key] };
  }
  const label = value.replace(/\s*\(.*\)\s*$/, "").trim() || "Not recorded";
  const className = label === "Not recorded" ? styles.none : (nationalClass[label.toLowerCase()] ?? classFor.OTHER);
  return { key: "OTHER", label, short: shortFor(value || label), className };
};

/**
 * The global (IUCN) status of a plant, from its `iucnCategory` code. A plant with no
 * code gets the neutral "Not recorded" badge, which is not the same as the category NE.
 */
export const plantStatus = (plant: { iucnCategory?: string }): StatusInfo =>
  statusOf(IUCN_CATEGORIES.find((c) => c.code === plant.iucnCategory)?.label);

export type DenrKey = DenrCode | "NONE";

export interface DenrStatusInfo {
  key: DenrKey;
  label: string;
  /** Short code, e.g. "OTS"; "-" when not recorded. */
  short: string;
  /** Same colours as IUCN for CR, EN and VU; the other two classes and "not recorded" have their own. */
  className: string;
}

/**
 * The national (DENR) status of a plant, from its `denrClassification` code. A plant
 * with no code gets the neutral "Not recorded" badge. It is read on its own and never
 * worked out from the IUCN category.
 */
export const denrStatus = (plant: { denrClassification?: string }): DenrStatusInfo => {
  const known = DENR_CLASSIFICATIONS.find((c) => c.code === plant.denrClassification);
  if (!known) return { key: "NONE", label: "Not recorded", short: "-", className: styles.none };
  return { key: known.code, label: known.label, short: known.code, className: statusOf(known.label).className };
};
