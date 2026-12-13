import { describe, expect, it } from "vitest";
import { habitOf } from "./growthHabit";

describe("habitOf", () => {
  it("accepts the three habits in any case", () => {
    expect(habitOf("tree")).toBe("Tree");
    expect(habitOf(" SHRUB ")).toBe("Shrub");
    expect(habitOf("Herbaceous")).toBe("Herbaceous");
  });

  it("treats empty or unknown text as not recorded", () => {
    expect(habitOf("")).toBe("");
    expect(habitOf(undefined)).toBe("");
    expect(habitOf("Vine")).toBe("");
  });
});
