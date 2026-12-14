/**
 * Where the information in each section of a plant profile comes from.
 * Stored as JSON in the `sources` field of the plant's `details` row.
 */
import { SECTION_KEYS } from "../types/records";
import { isWebUrl } from "./conservation";

export const SOURCE_KEYS = ["overview", ...SECTION_KEYS] as const;
export type SourceKey = (typeof SOURCE_KEYS)[number];

export interface Source {
  title: string;
  url?: string;
  /** A short summary of the page. */
  description?: string;
  /** An https thumbnail. */
  image?: string;
}

export type SectionSources = Partial<Record<SourceKey, Source[]>>;

/** Kept short so plant lists stay under the size the web server cuts replies at. */
export const DESCRIPTION_LIMIT = 200;

const textOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Read sources from the database or the form. Anything unusable is left out. */
export const sourcesOf = (value: unknown): SectionSources => {
  const result: SectionSources = {};
  for (const key of SOURCE_KEYS) {
    const list: unknown = (value as Record<string, unknown> | null | undefined)?.[key];
    if (!Array.isArray(list)) continue;
    const clean = list.flatMap((entry) => {
      const title = textOf(entry?.title);
      const url = textOf(entry?.url);
      const description = textOf(entry?.description).slice(0, DESCRIPTION_LIMIT);
      const image = textOf(entry?.image);
      const secure = isWebUrl(image) && image.startsWith("https://");
      return title ? [{ title, ...(url && { url }), ...(description && { description }), ...(secure && { image }) }] : [];
    });
    if (clean.length) result[key] = clean;
  }
  return result;
};

/** The website a source links to, e.g. "worldagroforestry.org", or null without a web link. */
export const siteName = ({ url }: Source): string | null =>
  url && isWebUrl(url) ? new URL(url.trim()).hostname.replace(/^www\./, "") : null;

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** A title worked out from the link itself, for a page that cannot be read. */
export const titleFromUrl = (url: string): string => {
  const { pathname } = new URL(url.trim());
  const words = pathname
    .split("/")
    .reverse()
    .map((part) => decoded(part).replace(/\.(html?|php|aspx?|pdf)$/i, "").replace(/[-_+\s]+/g, " ").trim())
    // not an id number, and not a page name that says nothing
    .find((part) => /[a-z]{3}/i.test(part) && !/^(index|default|view)$/i.test(part) && (part.includes(" ") || !/\d/.test(part)));
  return words ? words[0].toUpperCase() + words.slice(1) : (siteName({ title: "", url }) ?? url);
};

/** The website's icon, from Google's icon service, or null without a web link. */
export const logoUrl = (source: Source): string | null => {
  const site = siteName(source);
  return site ? `https://www.google.com/s2/favicons?domain=${site}&sz=64` : null;
};
