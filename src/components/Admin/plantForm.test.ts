import { describe, expect, it } from "vitest";
import type { Plant } from "../../types/plant";
import {
  EMPTY_FORM,
  formFromPlant,
  imagesFromForm,
  nextSpecimenCode,
  payloadFromForm,
  toggledStatus,
  validateImage,
  validatePlantForm,
  withPreviews,
} from "./plantForm";

const plant = (over: Partial<Plant>): Plant => ({ id: "p1", commonName: "Narra", scientificName: "Pterocarpus indicus", ...over });

describe("nextSpecimenCode", () => {
  it("continues after the highest code", () => {
    expect(nextSpecimenCode([{ code: "NDDU-0003" }, { code: "NDDU-0011" }, { code: "" }])).toBe("NDDU-0012");
  });

  it("starts at 1 when there are no codes", () => {
    expect(nextSpecimenCode([])).toBe("NDDU-0001");
    expect(nextSpecimenCode([{ code: undefined }])).toBe("NDDU-0001");
  });
});

describe("formFromPlant", () => {
  it("keeps every common name so editing does not lose the aliases", () => {
    const form = formFromPlant(plant({ commonName: "Fire Bush", commonNames: "Fire Bush / Firebush", genusId: "g1", year: 1759 }));
    expect(form.commonName).toBe("Fire Bush / Firebush");
    expect(form.genus).toBe("g1");
    expect(form.year).toBe("1759");
  });
});

describe("growth habit", () => {
  it("is kept when editing and sent when saving", () => {
    const form = formFromPlant(plant({ growthHabit: "Shrub" }));
    expect(form.growthHabit).toBe("Shrub");
    expect(payloadFromForm(form).growthHabit).toBe("Shrub");
  });

  it("keeps several habits", () => {
    const form = formFromPlant(plant({ growthHabit: "Shrub, Vine" }));
    expect(payloadFromForm(form).growthHabit).toBe("Shrub, Vine");
  });

  it("starts empty for a new plant and drops unknown text", () => {
    expect(EMPTY_FORM.growthHabit).toBe("");
    expect(formFromPlant(plant({ growthHabit: "Palm" })).growthHabit).toBe("");
  });
});

describe("global and national status", () => {
  it("are carried through editing so saving does not lose them", () => {
    const form = formFromPlant(plant({ iucnCategory: "NT", denrClassification: "OTS" }));
    expect(form.iucnCategory).toBe("NT");
    expect(form.denrClassification).toBe("OTS");
    const payload = payloadFromForm(form);
    expect(payload.iucnCategory).toBe("NT");
    expect(payload.denrClassification).toBe("OTS");
  });

  it("do not copy into each other or from the old status", () => {
    const form = formFromPlant(plant({ conservationStatus: "Vulnerable", iucnCategory: "LC" }));
    expect(form.iucnCategory).toBe("LC");
    expect(form.denrClassification).toBe("");
  });
});

describe("IUCN assessment and DAO references", () => {
  it("are carried through editing", () => {
    const form = formFromPlant(plant({ iucnYear: 2020, iucnUrl: "https://x.org/a", denrDao: "DAO 2017-11", denrListing: "Annex A, entry 12" }));
    expect(form).toMatchObject({ iucnYear: "2020", iucnUrl: "https://x.org/a", denrDao: "DAO 2017-11", denrListing: "Annex A, entry 12" });
    expect(payloadFromForm(form)).toMatchObject({ iucnYear: "2020", denrDao: "DAO 2017-11" });
  });

  it("start empty, with no year filled in", () => {
    const form = formFromPlant(plant({}));
    expect([form.iucnYear, form.iucnUrl, form.denrDao, form.denrListing]).toEqual(["", "", "", ""]);
  });

  it("are optional, but a bad year or link blocks saving", () => {
    const ok = { ...EMPTY_FORM, commonName: "Narra", genus: "g1" };
    expect(validatePlantForm(ok, false)).toBe("");
    expect(validatePlantForm({ ...ok, iucnYear: "1800" }, false)).toMatch(/assessment year/);
    expect(validatePlantForm({ ...ok, iucnUrl: "not a link" }, false)).toMatch(/web address/);
    expect(validatePlantForm({ ...ok, iucnYear: "2020", iucnUrl: "https://x.org" }, false)).toBe("");
  });
});

describe("payloadFromForm", () => {
  it("sends the year as a number and the code only when given", () => {
    const payload = payloadFromForm({ ...EMPTY_FORM, commonName: "Narra", year: "1753" }, "NDDU-0012");
    expect(payload.year).toBe(1753);
    expect(payload.code).toBe("NDDU-0012");
    expect(payloadFromForm(EMPTY_FORM).code).toBeUndefined();
  });
});

describe("botanical abbreviation and section photos", () => {
  it("loads them into the form and saves the abbreviation", () => {
    const form = formFromPlant(plant({ botanicalAbbreviation: "PI", sectionPhotos: { ecology: [{ name: "e.jpg", url: "/e.jpg" }] } }));
    expect(form.sectionPhotos.ecology).toHaveLength(1);
    expect(imagesFromForm(form)).toEqual({});
    expect(payloadFromForm(form).botanicalAbbreviation).toBe("PI");
  });

  it("uploads only new photos and deletes only removed ones", () => {
    const file = new File(["x"], "new.png", { type: "image/png" });
    const images = imagesFromForm({
      ...EMPTY_FORM,
      sectionPhotos: { uses: [{ name: "old.jpg", url: "/old.jpg" }, { file, url: "blob:new" }] },
      removedPhotos: { uses: ["gone.jpg"] },
    });
    expect(images).toEqual({ uses: { add: [file], remove: ["gone.jpg"] } });
  });
});

describe("validatePlantForm", () => {
  it("asks for the missing essentials", () => {
    expect(validatePlantForm(EMPTY_FORM, true)).toBe("Add a common name, a genus, a photo before saving.");
    expect(validatePlantForm({ ...EMPTY_FORM, commonName: "Narra", genus: "g1" }, false)).toBe("");
  });
});

describe("validateImage", () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], "x", { type });

  it("accepts a normal image and rejects other files or big ones", () => {
    expect(validateImage(file("image/jpeg", 1000))).toBe("");
    expect(validateImage(file("application/pdf", 1000))).toMatch(/image file/);
    expect(validateImage(file("image/png", 6 * 1024 * 1024))).toMatch(/5 MB/);
  });
});

describe("toggledStatus", () => {
  it("recognises the IUCN categories as stored", () => {
    expect(toggledStatus("Vulnerable ")).toBe("VU");
    expect(toggledStatus("Data Deficient (DD)")).toBe("DD");
    expect(toggledStatus("Not Evaluated (by International Union for Conservation of Nature)")).toBe("NE");
    expect(toggledStatus("Extinct in the Wild")).toBe("EW");
    expect(toggledStatus("Extinct")).toBe("EX");
    expect(toggledStatus("Critically Endangered")).toBe("CR");
    expect(toggledStatus("unknown")).toBeNull();
  });
});

describe("section sources", () => {
  const ready = { ...EMPTY_FORM, commonName: "Narra", genus: "g1" };
  const withEcology = (title: string, url: string) => ({ ...ready, sources: { ...ready.sources, ecology: [{ title, url }] } });

  it("are loaded into rows, and blank rows are not saved", () => {
    const form = formFromPlant(plant({ sources: { uses: [{ title: "PROSEA" }] } }));
    expect(form.sources.uses).toEqual([{ title: "PROSEA", url: "" }]);
    expect(form.sources.ecology).toEqual([]);
    form.sources.uses.push({ title: " ", url: "" });
    expect(payloadFromForm(form).sources).toEqual({ uses: [{ title: "PROSEA" }] });
  });

  it("need a title when there is a link", () => {
    // saving fills the title in
    expect(validatePlantForm(withEcology("", "https://x.org"), false)).toBe("");
  });

  it("need a full web address as the link", () => {
    expect(validatePlantForm(withEcology("ICRAF", "worldagroforestry.org/x"), false)).toBe(
      "Ecology source 1: the link must start with http:// or https://."
    );
    expect(validatePlantForm(withEcology("ICRAF", "javascript:alert(1)"), false)).toMatch(/must start with/);
    expect(validatePlantForm(withEcology("Flora of Manila", ""), false)).toBe("");
  });
});

describe("withPreviews", () => {
  const found = { title: "Found", description: "Sum", image: "https://x.org/a.jpg" };
  const rows = (ecology: Array<{ title: string; url: string; description?: string; image?: string }>) => ({ ...EMPTY_FORM.sources, ecology });

  it("fills linked sources that were never fetched, keeping their titles", async () => {
    const result = await withPreviews(rows([{ title: "Mine", url: "https://x.org" }]), async () => found);
    expect(result.ecology).toEqual([{ title: "Mine", url: "https://x.org", description: "Sum", image: "https://x.org/a.jpg" }]);
  });

  it("leaves alone books, and anything the admin has already filled or cleared", async () => {
    const kept = [{ title: "Book", url: "" }, { title: "A", url: "https://a.org", description: "" }, { title: "B", url: "https://b.org", image: "https://b.org/i.jpg" }];
    const result = await withPreviews(rows(kept), async () => found);
    expect(result.ecology).toEqual(kept);
  });

  it("keeps the row when a site cannot be fetched", async () => {
    const kept = [{ title: "Mine", url: "https://x.org" }];
    const result = await withPreviews(rows(kept), async () => Promise.reject(new Error("blocked")));
    expect(result.ecology).toEqual(kept);
  });
});

describe("saving while a source is still being fetched", () => {
  it("asks to wait", () => {
    const form = {
      ...EMPTY_FORM,
      commonName: "Narra",
      genus: "g1",
      sources: { ...EMPTY_FORM.sources, uses: [{ title: "", url: "https://x.org", fetching: true }] },
    };
    expect(validatePlantForm(form, false)).toBe("Still fetching details for Uses source 1. Try again in a moment.");
  });
});

describe("saving a link that has no title", () => {
  const rowsWith = (row: { title: string; url: string; description?: string }) => ({ ...EMPTY_FORM.sources, uses: [row] });

  it("takes the page's title, keeping a summary already typed", async () => {
    const filled = await withPreviews(rowsWith({ title: "", url: "https://x.org/a", description: "Mine" }), async () => ({
      title: "Found",
      description: "Theirs",
      image: "",
    }));
    expect(filled.uses[0]).toMatchObject({ title: "Found", description: "Mine" });
  });

  it("takes the title from the link when the page cannot be read", async () => {
    const filled = await withPreviews(rowsWith({ title: " ", url: "https://x.org/rain-tree" }), async () => {
      throw new Error("blocked");
    });
    expect(filled.uses[0].title).toBe("Rain tree");
  });
});
