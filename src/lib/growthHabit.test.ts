import { describe, expect, it } from "vitest";
import { habitsOf, habitText } from "./growthHabit";

describe("habitsOf", () => {
  it("accepts each habit in any case", () => {
    expect(habitsOf("tree")).toEqual(["Tree"]);
    expect(habitsOf(" SHRUB ")).toEqual(["Shrub"]);
    expect(habitsOf("Herbaceous")).toEqual(["Herbaceous"]);
    expect(habitsOf("grass")).toEqual(["Grass"]);
    expect(habitsOf("Vine")).toEqual(["Vine"]);
  });

  it("reads several habits, once each and in the listed order", () => {
    expect(habitsOf("vine, Shrub,shrub")).toEqual(["Shrub", "Vine"]);
  });

  it("treats empty or unknown text as not recorded", () => {
    expect(habitsOf("")).toEqual([]);
    expect(habitsOf(undefined)).toEqual([]);
    expect(habitsOf("Palm")).toEqual([]);
    expect(habitsOf("Palm, Tree")).toEqual(["Tree"]);
  });
});

describe("habitText", () => {
  it("joins habits the way they are stored", () => {
    expect(habitText(["Shrub", "Vine"])).toBe("Shrub, Vine");
    expect(habitText([])).toBe("");
  });
});
