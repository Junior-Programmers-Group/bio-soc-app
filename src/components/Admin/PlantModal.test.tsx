import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PlantModal from "./PlantModal";
import { updatePlant } from "../../services/plantAdmin";
import type { Plant } from "../../types/plant";

vi.mock("../../services/plantAdmin", () => ({ createPlant: vi.fn(), updatePlant: vi.fn() }));
vi.mock("../../services/linkPreview", () => ({ fetchLinkPreview: vi.fn() }));

const onError = vi.fn();
const open = (plant: Partial<Plant> | null) =>
  render(
    <PlantModal
      plant={plant as Plant | null}
      plants={[]}
      genera={[{ id: "g1", name: "Samanea" }]}
      onSaved={() => {}}
      onError={onError}
      onClose={() => {}}
    />
  );

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const pressed = (name: string | RegExp) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
const akasya = { id: "p1", commonName: "Akasya", scientificName: "Samanea saman", genusId: "g1" };

describe("PlantModal tabs", () => {
  afterEach(() => {
    cleanup();
    onError.mockReset();
    vi.mocked(updatePlant).mockReset();
  });

  it("shows one tab at a time, starting with Basics", () => {
    open(null);
    expect(pressed("Basics")).toBe("true");
    expect(screen.getByLabelText("Common name")).toBeTruthy();
    expect(screen.queryByLabelText("Overview")).toBeNull();
    press("Conservation");
    expect(screen.queryByLabelText("Common name")).toBeNull();
    expect(screen.getByLabelText("DENR Administrative Order")).toBeTruthy();
    press("Content");
    expect(screen.getByLabelText("Overview")).toBeTruthy();
    expect(screen.queryByLabelText("Ecology")).toBeNull();
    press("Ecology");
    expect(screen.getByLabelText("Ecology")).toBeTruthy();
    expect(screen.queryByLabelText("Overview")).toBeNull();
  });

  it("keeps what was typed when tabs change", () => {
    open(null);
    fireEvent.change(screen.getByLabelText("Common name"), { target: { value: "Narra" } });
    press("Content");
    press("Basics");
    expect((screen.getByLabelText("Common name") as HTMLInputElement).value).toBe("Narra");
  });

  it("marks the sections that have something", () => {
    open({ ...akasya, ecology: "Grows fast", sources: { uses: [{ title: "Book" }] } });
    press("Content");
    expect(screen.getByRole("button", { name: "Ecology" }).dataset.filled).toBe("true");
    expect(screen.getByRole("button", { name: "Uses" }).dataset.filled).toBe("true");
    expect(screen.getByRole("button", { name: "Morphology" }).dataset.filled).toBe("false");
  });

  it("opens the tab that holds the problem when saving is refused", () => {
    open(null);
    press("Content");
    press("Save plant");
    expect(onError).toHaveBeenCalledWith("Add a common name, a genus, a photo before saving.");
    expect(pressed("Basics")).toBe("true");
  });

  it("opens the section holding a half-filled source", () => {
    open({ ...akasya, sources: { ecology: [{ title: "A", url: "not a link" }] } });
    press("Save plant");
    expect(onError).toHaveBeenCalledWith("Ecology source 1: the link must start with http:// or https://.");
    expect(pressed("Content")).toBe("true");
    expect(pressed("Ecology")).toBe("true");
    expect(screen.getByLabelText("Ecology source 1 link")).toBeTruthy();
    expect(updatePlant).not.toHaveBeenCalled();
  });
});

describe("PlantModal growth habit", () => {
  afterEach(cleanup);

  it("lets several habits be picked and unpicked", () => {
    open({ ...akasya, growthHabit: "Shrub" });
    expect(pressed("Shrub")).toBe("true");
    expect(pressed("Vine")).toBe("false");
    press("Vine");
    expect(pressed("Shrub")).toBe("true");
    expect(pressed("Vine")).toBe("true");
    press("Shrub");
    expect(pressed("Shrub")).toBe("false");
    expect(pressed("Vine")).toBe("true");
  });
});

describe("PlantModal origin", () => {
  afterEach(cleanup);

  it("offers the kinds of introduced plants only for introduced ones", () => {
    open({ ...akasya, origin: "Native" });
    expect(pressed("Native")).toBe("true");
    expect(screen.queryByRole("button", { name: "Invasive" })).toBeNull();
    press("Introduced");
    expect(pressed("Native")).toBe("false");
    press("Invasive");
    expect(pressed("Introduced")).toBe("true");
    expect(pressed("Invasive")).toBe("true");
    press("Introduced");
    expect(pressed("Introduced")).toBe("false");
    expect(screen.queryByRole("button", { name: "Invasive" })).toBeNull();
  });
});
