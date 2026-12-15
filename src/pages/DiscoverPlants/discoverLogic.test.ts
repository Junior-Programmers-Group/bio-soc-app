import { describe, expect, it } from "vitest";
import type { Plant } from "../../types/plant";
import {
  buildHabitRows, buildOriginRows,
  buildNationalRows,
  buildRankFilters,
  buildStatusRows,
  chooseRank,
  matchesQuery,
  visiblePlants,
} from "./discoverLogic";

const plant = (over: Partial<Plant>): Plant => ({
  id: "x",
  commonName: "Plant",
  scientificName: "Genus species",
  kingdom: "Plantae",
  phylum: "Tracheophyta",
  klass: "Magnoliopsida",
  order: "Fabales",
  family: "Fabaceae",
  genus: "Genus",
  iucnCategory: "LC",
  aliases: [],
  ...over,
});

const narra = plant({
  id: "1",
  commonName: "Narra",
  scientificName: "Pterocarpus indicus",
  genus: "Pterocarpus",
  iucnCategory: "VU",
  aliases: ["Philippine rosewood"],
});
const mahogany = plant({
  id: "2",
  commonName: "Mahogany",
  scientificName: "Swietenia macrophylla",
  order: "Sapindales",
  family: "Meliaceae",
  genus: "Swietenia",
  iucnCategory: "VU",
});
const papaya = plant({
  id: "3",
  commonName: "Papaya",
  scientificName: "Carica papaya",
  order: "Brassicales",
  family: "Caricaceae",
  genus: "Carica",
  iucnCategory: "DD",
});
const all = [narra, mahogany, papaya];

describe("matchesQuery", () => {
  it("matches names, scientific names, family and aliases by default", () => {
    expect(matchesQuery(narra, "rosewood", "all")).toBe(true);
    expect(matchesQuery(narra, "fabaceae", "all")).toBe(true);
    expect(matchesQuery(narra, "PTERO", "all")).toBe(true);
    expect(matchesQuery(narra, "mahogany", "all")).toBe(false);
  });

  it("matches the start of a word, not letters inside one", () => {
    expect(matchesQuery(narra, "ind", "all")).toBe(true);
    expect(matchesQuery(narra, "arra", "all")).toBe(false);
    expect(matchesQuery(narra, "carpus", "sci")).toBe(false);
  });

  it("limits the fields in the other modes", () => {
    expect(matchesQuery(narra, "pterocarpus", "name")).toBe(false);
    expect(matchesQuery(narra, "rosewood", "name")).toBe(true);
    expect(matchesQuery(narra, "narra", "sci")).toBe(false);
    expect(matchesQuery(narra, "indicus", "sci")).toBe(true);
  });
});

describe("rank filters", () => {
  it("narrow lower ranks by the ranks already chosen", () => {
    const narrowed = buildRankFilters(all, { order: "Fabales" }).find((f) => f.key === "family")!;
    expect(narrowed.options).toEqual(["Fabaceae"]);
    const open = buildRankFilters(all, {}).find((f) => f.key === "family")!;
    expect(open.options).toEqual(["Caricaceae", "Fabaceae", "Meliaceae"]);
  });

  it("clear a lower choice that no plant matches any more", () => {
    const next = chooseRank({ family: "Fabaceae", genus: "Pterocarpus" }, all, "order", "Sapindales");
    expect(next).toEqual({ order: "Sapindales" });
  });

  it("clear a rank when it is set to empty", () => {
    expect(chooseRank({ family: "Fabaceae" }, all, "family", "")).toEqual({});
  });
});

describe("status", () => {
  it("counts every IUCN category", () => {
    const rows = buildStatusRows(all, {});
    expect(rows.map((r) => r.key)).toEqual(["All", "LC", "NT", "VU", "EN", "CR", "EW", "EX", "DD", "NE"]);
    expect(rows.find((r) => r.key === "All")?.count).toBe(3);
    expect(rows.find((r) => r.key === "VU")?.count).toBe(2);
  });
});

describe("visiblePlants", () => {
  it("filters by status and sorts by name", () => {
    const vulnerable = visiblePlants(all, "", "all", {}, "VU", "az").map((p) => p.commonName);
    expect(vulnerable).toEqual(["Mahogany", "Narra"]);
    const reversed = visiblePlants(all, "", "all", {}, "All", "za").map((p) => p.commonName);
    expect(reversed).toEqual(["Papaya", "Narra", "Mahogany"]);
  });

  it("filters by growth habit and ignores plants with none recorded", () => {
    const withHabit = [
      { ...narra, growthHabit: "Tree" },
      { ...mahogany, growthHabit: "tree" },
      { ...papaya, growthHabit: "" },
    ];
    expect(visiblePlants(withHabit, "", "all", {}, "All", "az", ["Tree"]).map((p) => p.commonName)).toEqual(["Mahogany", "Narra"]);
    expect(visiblePlants(withHabit, "", "all", {}, "All", "az", ["Shrub"])).toEqual([]);
    expect(visiblePlants(withHabit, "", "all", {}, "All", "az")).toHaveLength(3);
  });
});

describe("plants with several growth habits", () => {
  const climbers = [{ ...narra, growthHabit: "Shrub, Vine" }, { ...papaya, growthHabit: "Grass" }];

  it("show under each of their habits", () => {
    const named = (...habits: Array<"Shrub" | "Vine" | "Tree" | "Grass">) =>
      visiblePlants(climbers, "", "all", {}, "All", "az", habits).map((p) => p.commonName);
    expect(named("Shrub")).toEqual(["Narra"]);
    expect(named("Vine")).toEqual(["Narra"]);
    expect(named("Tree")).toEqual([]);
  });

  it("show when they have any of the chosen habits", () => {
    const named = (...habits: Array<"Shrub" | "Vine" | "Tree" | "Grass">) =>
      visiblePlants(climbers, "", "all", {}, "All", "az", habits).map((p) => p.commonName);
    expect(named("Grass", "Vine")).toEqual(["Narra", "Papaya"]);
    expect(named("Tree", "Grass")).toEqual(["Papaya"]);
    expect(named()).toEqual(["Narra", "Papaya"]);
  });

  it("are counted under each of their habits", () => {
    expect(buildHabitRows(climbers, {}).map((r) => [r.key, r.count])).toEqual([
      ["Tree", 0],
      ["Shrub", 1],
      ["Grass", 1],
      ["Vine", 1],
      ["Herbaceous", 0],
    ]);
  });
});

describe("buildHabitRows", () => {
  it("counts each habit within the current search", () => {
    const rows = buildHabitRows([{ ...narra, growthHabit: "Tree" }, { ...papaya, growthHabit: "Shrub" }, mahogany], {});
    expect(rows.map((r) => [r.key, r.count])).toEqual([
      ["Tree", 1],
      ["Shrub", 1],
      ["Grass", 0],
      ["Vine", 0],
      ["Herbaceous", 0],
    ]);
  });
});

describe("national status", () => {
  const withDenr = [
    { ...narra, denrClassification: "VU" },
    { ...mahogany, denrClassification: "OTS" },
    { ...papaya },
  ];

  it("filters by DENR classification, independent of the IUCN status", () => {
    // narra and mahogany are both IUCN VU, but only narra is DENR VU
    expect(visiblePlants(withDenr, "", "all", {}, "VU", "az", [], "VU").map((p) => p.commonName)).toEqual(["Narra"]);
    expect(visiblePlants(withDenr, "", "all", {}, "All", "az", [], "NONE").map((p) => p.commonName)).toEqual(["Papaya"]);
    expect(visiblePlants(withDenr, "", "all", {}, "All", "az")).toHaveLength(3);
  });

  it("counts each classification and lists Not recorded only when some plant has none", () => {
    const rows = buildNationalRows(withDenr, {});
    expect(rows.map((r) => [r.key, r.count])).toEqual([
      ["All", 3], ["CR", 0], ["EN", 0], ["VU", 1], ["OTS", 1], ["OWS", 0], ["NONE", 1],
    ]);
    expect(buildNationalRows([withDenr[0]], {}).some((r) => r.key === "NONE")).toBe(false);
  });
});

describe("origin", () => {
  const rooted = [{ ...narra, origin: "Endemic" }, { ...papaya, origin: "Cultivated" }, mahogany];

  it("filters by origin", () => {
    const named = (origin: "Native" | "Introduced") =>
      visiblePlants(rooted, "", "all", {}, "All", "az", [], "All", origin).map((p) => p.commonName);
    expect(named("Native")).toEqual(["Narra"]);
    expect(named("Introduced")).toEqual(["Papaya"]);
  });

  it("counts each origin", () => {
    expect(buildOriginRows(rooted, {}).map((r) => [r.key, r.count])).toEqual([
      ["All", 3], ["Native", 1], ["Endemic", 1], ["Introduced", 1],
      ["Cultivated", 1], ["Casual", 0], ["Naturalised", 0], ["Invasive", 0],
    ]);
  });
});
