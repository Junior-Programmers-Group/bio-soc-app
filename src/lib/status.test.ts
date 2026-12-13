import { describe, expect, it } from "vitest";
import { plantStatus } from "./status";

describe("plantStatus", () => {
  it("reads the IUCN code, not the old status text", () => {
    expect(plantStatus({ iucnCategory: "VU" }).key).toBe("VU");
    expect(plantStatus({ iucnCategory: "EW" }).label).toBe("Extinct in the Wild");
    expect(plantStatus({ iucnCategory: "NE" }).key).toBe("NE");
    expect(plantStatus({ iucnCategory: "VU", conservationStatus: "Least Concern" } as { iucnCategory: string }).key).toBe("VU");
  });

  it("shows not recorded for a plant with no code, which is not NE", () => {
    for (const none of [{}, { iucnCategory: "" }, { iucnCategory: "OTS" }]) {
      const status = plantStatus(none);
      expect(status.key).toBe("OTHER");
      expect(status.label).toBe("Not recorded");
    }
  });
});
