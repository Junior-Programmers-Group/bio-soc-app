import { describe, expect, it } from "vitest";
import { denrStatus, plantStatus, statusOf } from "./status";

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

describe("denrStatus", () => {
  it("reads the DENR code on its own, not the IUCN category", () => {
    expect(denrStatus({ denrClassification: "OTS" })).toMatchObject({ key: "OTS", label: "Other Threatened Species" });
    expect(denrStatus({ denrClassification: "VU", iucnCategory: "LC" } as { denrClassification: string }).key).toBe("VU");
  });

  it("shows not recorded when there is no code, or a code that is not DENR", () => {
    for (const none of [{}, { denrClassification: "" }, { denrClassification: "LC" }]) {
      expect(denrStatus(none)).toMatchObject({ key: "NONE", label: "Not recorded" });
    }
  });

  it("uses the same colours as IUCN for CR, EN and VU", () => {
    expect(denrStatus({ denrClassification: "EN" }).className).toBe(plantStatus({ iucnCategory: "EN" }).className);
  });
});

describe("statuses that used to share one grey", () => {
  it("each have their own look", () => {
    const looks = [
      plantStatus({}), // not recorded
      plantStatus({ iucnCategory: "NE" }),
      plantStatus({ iucnCategory: "DD" }),
      denrStatus({ denrClassification: "OTS" }),
      denrStatus({ denrClassification: "OWS" }),
    ].map((status) => status.className);
    expect(new Set(looks).size).toBe(5);
  });

  it("look the same by name, as the drop-downs read them", () => {
    expect(statusOf("Other Threatened Species").className).toBe(denrStatus({ denrClassification: "OTS" }).className);
    expect(statusOf("Other Wildlife Species").className).toBe(denrStatus({ denrClassification: "OWS" }).className);
    expect(statusOf("Not recorded").className).toBe(denrStatus({}).className);
  });
});
