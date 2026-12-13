import { describe, expect, it } from "vitest";
import { DENR_CLASSIFICATIONS, IUCN_CATEGORIES, conservationView, denrOf, isWebUrl, iucnOf, iucnYearOf } from "./conservation";

describe("conservation lists", () => {
  it("has the nine IUCN categories and the five DENR classifications", () => {
    expect(IUCN_CATEGORIES.map((c) => c.code)).toEqual(["EX", "EW", "CR", "EN", "VU", "NT", "LC", "DD", "NE"]);
    expect(DENR_CLASSIFICATIONS.map((c) => c.code)).toEqual(["CR", "EN", "VU", "OTS", "OWS"]);
  });
});

describe("iucnOf and denrOf", () => {
  it("accept a code in any case", () => {
    expect(iucnOf(" lc ")).toBe("LC");
    expect(denrOf("ots")).toBe("OTS");
  });

  it("keep the two lists apart", () => {
    expect(iucnOf("OTS")).toBe("");
    expect(denrOf("NT")).toBe("");
  });

  it("treat empty as not recorded, which is not NE", () => {
    expect(iucnOf("")).toBe("");
    expect(iucnOf(undefined)).toBe("");
    expect(iucnOf("NE")).toBe("NE");
  });
});

describe("iucnYearOf", () => {
  const now = new Date("2026-12-13");
  it("accepts a four digit year from 1964 to this year", () => {
    expect(iucnYearOf("2017", now)).toBe(2017);
    expect(iucnYearOf(1964, now)).toBe(1964);
    expect(iucnYearOf("2026", now)).toBe(2026);
  });

  it("gives null for empty, future, too early or non-year text, and never defaults to this year", () => {
    for (const bad of ["", undefined, null, "2027", "1900", "20x7", "17"]) expect(iucnYearOf(bad, now)).toBeNull();
  });
});

describe("isWebUrl", () => {
  it("accepts only http and https addresses", () => {
    expect(isWebUrl("https://www.iucnredlist.org/species/1/2")).toBe(true);
    expect(isWebUrl("http://example.org")).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("iucnredlist.org")).toBe(false);
    expect(isWebUrl("")).toBe(false);
  });
});

describe("conservationView", () => {
  it("gives nothing for a plant with no data, so the page shows Not available and hides the rest", () => {
    const view = conservationView({});
    expect(view.global).toEqual({ category: null, year: null, url: null });
    expect(view.national).toEqual({ classification: null, dao: null, listing: null });
  });

  it("shows a real NE as a category, not as missing", () => {
    expect(conservationView({ iucnCategory: "NE" }).global.category).toEqual({ code: "NE", label: "Not Evaluated" });
  });

  it("keeps global and national apart", () => {
    const view = conservationView({ iucnCategory: "LC", denrClassification: "OTS", denrDao: " DAO 2017-11 ", denrListing: "Annex A" });
    expect(view.global.category?.code).toBe("LC");
    expect(view.national).toEqual({ classification: { code: "OTS", label: "Other Threatened Species" }, dao: "DAO 2017-11", listing: "Annex A" });
  });

  it("hides a bad year or a link that is not a web address", () => {
    const view = conservationView({ iucnYear: 1800, iucnUrl: "javascript:alert(1)" });
    expect(view.global.year).toBeNull();
    expect(view.global.url).toBeNull();
    expect(conservationView({ iucnYear: "2020", iucnUrl: "https://x.org" }).global).toMatchObject({ year: 2020, url: "https://x.org" });
  });
});
