import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const detailBodies: unknown[] = [];
const speciesBodies: Array<Record<string, unknown>> = [];
const state = { detailsFails: false, speciesDeleteFails: false, detailRows: [] as Array<Record<string, string>>, speciesRows: [] as Array<Record<string, string>> };

vi.mock("../back-end/db", () => {
  const collection = (name: string) => ({
    create: vi.fn(async (body: Record<string, unknown>) => {
      calls.push(`${name}.create`);
      if (name === "details") detailBodies.push(body);
      if (name === "species") speciesBodies.push(body);
      if (name === "details" && state.detailsFails) throw new Error("details down");
      return { id: name === "species" ? "plant1plant1plan" : "d1", ...body };
    }),
    update: vi.fn(async () => {
      calls.push(`${name}.update`);
      if (name === "details" && state.detailsFails) throw new Error("details down");
      return { id: "plant1plant1plan" };
    }),
    delete: vi.fn(async (id: string) => {
      calls.push(`${name}.delete:${id}`);
      if (name === "species" && state.speciesDeleteFails) throw new Error("locked");
    }),
    getList: vi.fn(async () => ({ items: name === "details" ? state.detailRows : state.speciesRows })),
    getFullList: vi.fn(async () => (name === "details" ? state.detailRows : [])),
  });
  return { default: { collection, filter: (q: string) => q } };
});

import { createPlant, deletePlant, updatePlant } from "./plantAdmin";

beforeEach(() => {
  calls.length = 0;
  detailBodies.length = 0;
  speciesBodies.length = 0;
  state.detailsFails = false;
  state.speciesDeleteFails = false;
  state.detailRows = [];
  state.speciesRows = [];
});

describe("createPlant", () => {
  it("removes the new plant again when its details cannot be saved", async () => {
    state.detailsFails = true;
    await expect(createPlant({ commonName: "Narra" })).rejects.toThrow(/Nothing was saved/);
    expect(calls).toContain("species.delete:plant1plant1plan");
  });

  it("keeps the plant when everything saves", async () => {
    const plant = await createPlant({ commonName: "Narra", ecology: "forest" });
    expect(plant.ecology).toBe("forest");
    expect(calls.some((c) => c.startsWith("species.delete"))).toBe(false);
  });
});

describe("global and national status fields", () => {
  it("are saved as clean codes and text", async () => {
    await createPlant({
      commonName: "Narra",
      iucnCategory: " vu ",
      iucnYear: "2020",
      iucnUrl: " https://x.org/a ",
      denrClassification: "ots",
      denrDao: " DAO 2017-11 ",
      denrListing: "Annex A",
    });
    expect(speciesBodies[0]).toMatchObject({
      iucnCategory: "VU",
      iucnYear: 2020,
      iucnUrl: "https://x.org/a",
      denrClassification: "OTS",
      denrDao: "DAO 2017-11",
      denrListing: "Annex A",
    });
  });

  it("drop a code from the wrong list or a year that is not a year, instead of saving it", async () => {
    await createPlant({ commonName: "Narra", iucnCategory: "OTS", denrClassification: "LC", iucnYear: "1900" });
    expect(speciesBodies[0]).toMatchObject({ iucnCategory: "", denrClassification: "", iucnYear: "" });
  });

  it("are left out when the form does not have them, so saving cannot wipe them", async () => {
    await createPlant({ commonName: "Narra" });
    for (const key of ["iucnCategory", "iucnYear", "iucnUrl", "denrClassification", "denrDao", "denrListing"]) {
      expect(speciesBodies[0]).not.toHaveProperty(key);
    }
  });
});

describe("section photos", () => {
  it("adds every chosen photo and leaves the other sections alone", async () => {
    const add = ["leaf.png", "bark.png"].map((name) => new File(["x"], name, { type: "image/png" }));
    await createPlant({ commonName: "Narra" }, undefined, { ecology: { add, remove: [] } });
    const body = detailBodies[0] as FormData;
    expect(body.getAll("ecologyImage+").map((f) => (f as File).name)).toEqual(["leaf.png", "bark.png"]);
    expect(body.has("usesImage+")).toBe(false);
  });

  it("names the photos to delete", async () => {
    await createPlant({ commonName: "Narra" }, undefined, { uses: { add: [], remove: ["a.jpg"] } });
    expect((detailBodies[0] as FormData).getAll("usesImage-")).toEqual(["a.jpg"]);
  });
});

describe("updatePlant", () => {
  it("says so when only part of the save worked", async () => {
    state.detailsFails = true;
    await expect(updatePlant("plant1plant1plan", { commonName: "Narra" })).rejects.toThrow(
      /plant information was saved, but the description sections/
    );
  });
});

describe("deletePlant", () => {
  it("puts the details back when the plant cannot be deleted", async () => {
    state.detailRows = [{ id: "d1", species: "plant1plant1plan", ecology: "forest" }];
    state.speciesDeleteFails = true;
    await expect(deletePlant("plant1plant1plan")).rejects.toThrow("locked");
    expect(calls).toEqual(["details.delete:d1", "species.delete:plant1plant1plan", "details.create"]);
  });
});

describe("section sources", () => {
  const sources = { ecology: [{ title: "Flora of Manila" }] };

  it("are saved with the plant details", async () => {
    await createPlant({ commonName: "Narra", sources });
    expect(detailBodies[0]).toMatchObject({ sources });
  });

  it("go as JSON when photos are sent too", async () => {
    const add = [new File(["x"], "leaf.png", { type: "image/png" })];
    // the mock cannot echo a FormData body, so the save reports the sources as not stored
    await createPlant({ commonName: "Narra", sources }, undefined, { ecology: { add, remove: [] } }).catch(() => {});
    expect((detailBodies[0] as FormData).get("sources")).toBe(JSON.stringify(sources));
  });

  it("report an error when the database did not store them", async () => {
    // the update mock answers without a `sources` property, like a database without the field
    state.detailRows = [{ id: "d1", species: "plant1plant1plan" }];
    await expect(updatePlant("plant1plant1plan", { commonName: "Narra", sources })).rejects.toThrow(
      /Nothing was saved.*"sources" field/
    );
  });

  it("do not cause an error when there are none", async () => {
    state.detailRows = [{ id: "d1", species: "plant1plant1plan" }];
    await expect(updatePlant("plant1plant1plan", { commonName: "Narra", sources: {} })).resolves.toBeTruthy();
  });

  it("come back when a delete fails", async () => {
    state.detailRows = [{ id: "d1", species: "plant1plant1plan", sources: sources as unknown as string }];
    state.speciesDeleteFails = true;
    await expect(deletePlant("plant1plant1plan")).rejects.toThrow("locked");
    expect(detailBodies[0]).toMatchObject({ sources });
  });

  it("stop before anything is written when the database has no field for them", async () => {
    state.detailRows = [{ id: "d1", species: "plant1plant1plan" }];
    const add = [new File(["x"], "leaf.png", { type: "image/png" })];
    const images = { ecology: { add, remove: [] } };

    await expect(createPlant({ commonName: "Narra", sources }, undefined, images)).rejects.toThrow(/Nothing was saved/);
    await expect(updatePlant("plant1plant1plan", { commonName: "Narra", sources }, undefined, images)).rejects.toThrow(
      /Nothing was saved/
    );
    expect(calls).toEqual([]);
  });
});

describe("origin", () => {
  it("is saved with the plant", async () => {
    await createPlant({ commonName: "Narra", origin: "native" });
    expect(speciesBodies[0]).toMatchObject({ origin: "Native" });
  });

  it("stops the save when the database has no origin field", async () => {
    state.speciesRows = [{ commonName: "Molave" }];
    await expect(updatePlant("plant1plant1plan", { commonName: "Narra", origin: "Endemic" })).rejects.toThrow(
      /no "origin" field/
    );
    expect(calls).toEqual([]);
  });
});
