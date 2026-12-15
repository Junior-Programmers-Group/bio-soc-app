import { describe, expect, it } from "vitest";
import { matchesOrigin, originGroup, originLabel, originOf } from "./origin";

describe("originOf", () => {
  it("accepts each origin in any case", () => {
    expect(originOf("native")).toBe("Native");
    expect(originOf(" ENDEMIC ")).toBe("Endemic");
    expect(originOf("Introduced")).toBe("Introduced");
    expect(originOf("invasive")).toBe("Invasive");
  });

  it("treats empty or unknown text as not recorded", () => {
    expect(originOf("")).toBe("");
    expect(originOf(undefined)).toBe("");
    expect(originOf("Martian")).toBe("");
  });
});

describe("originGroup and originLabel", () => {
  it("puts the four kinds under Introduced", () => {
    expect(originGroup("Cultivated")).toBe("Introduced");
    expect(originGroup("Endemic")).toBe("Endemic");
    expect(originLabel("Naturalised")).toBe("Introduced (naturalised)");
    expect(originLabel("Native")).toBe("Native");
    expect(originLabel("")).toBe("");
  });
});

describe("matchesOrigin", () => {
  it("counts endemic plants as native", () => {
    expect(matchesOrigin("Endemic", "Native")).toBe(true);
    expect(matchesOrigin("Native", "Endemic")).toBe(false);
  });

  it("counts every introduced kind as introduced", () => {
    expect(matchesOrigin("Invasive", "Introduced")).toBe(true);
    expect(matchesOrigin("Invasive", "Invasive")).toBe(true);
    expect(matchesOrigin("Introduced", "Invasive")).toBe(false);
  });

  it("lets everything through for any origin", () => {
    expect(matchesOrigin("", "All")).toBe(true);
    expect(matchesOrigin("", "Native")).toBe(false);
  });
});
