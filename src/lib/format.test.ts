import { describe, expect, it } from "vitest";
import { describedBy } from "./format";

describe("describedBy", () => {
  it("joins the author and the year", () => {
    expect(describedBy({ author: "Willd.", year: 1802 })).toBe("Willd., 1802");
  });

  it("shows whichever part exists, and nothing when both are missing", () => {
    expect(describedBy({ author: "L." })).toBe("L.");
    expect(describedBy({ year: 1753 })).toBe("1753");
    expect(describedBy({ author: "  ", year: undefined })).toBe("");
    expect(describedBy({})).toBe("");
  });
});
