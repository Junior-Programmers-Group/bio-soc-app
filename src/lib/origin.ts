/**
 * Where a plant comes from. Stored as one word in species.origin; the four kinds
 * of introduced plant imply "Introduced". Empty means not recorded.
 */
export const ORIGINS = ["Native", "Endemic", "Introduced"] as const;
export const INTRODUCED_KINDS = ["Cultivated", "Casual", "Naturalised", "Invasive"] as const;
const ALL_ORIGINS = [...ORIGINS, ...INTRODUCED_KINDS];
export type Origin = (typeof ORIGINS)[number] | (typeof INTRODUCED_KINDS)[number];

/** The origin a stored text stands for, ignoring case, or "" when it is none of them. */
export const originOf = (text?: string): Origin | "" =>
  ALL_ORIGINS.find((origin) => origin.toLowerCase() === (text ?? "").trim().toLowerCase()) ?? "";

/** Native, Endemic or Introduced. */
export const originGroup = (text?: string): (typeof ORIGINS)[number] | "" => {
  const origin = originOf(text);
  return (INTRODUCED_KINDS as readonly string[]).includes(origin) ? "Introduced" : (origin as (typeof ORIGINS)[number] | "");
};

/** As shown to visitors, for example "Introduced (invasive)". */
export const originLabel = (text?: string): string => {
  const origin = originOf(text);
  return originGroup(origin) === origin ? origin : `Introduced (${origin.toLowerCase()})`;
};

/** Does a plant with this origin belong under the chosen filter? Endemic plants are native too. */
export const matchesOrigin = (text: string | undefined, filter: "All" | Origin): boolean => {
  if (filter === "All") return true;
  if (filter === "Introduced") return originGroup(text) === "Introduced";
  if (filter === "Native") return originOf(text) === "Native" || originOf(text) === "Endemic";
  return originOf(text) === filter;
};
