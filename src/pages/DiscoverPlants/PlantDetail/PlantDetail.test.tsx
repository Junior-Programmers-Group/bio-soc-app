import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlantDetail from "./PlantDetail";
import { fetchPlantById } from "../../../services/plantService";
import type { Plant } from "../../../types/plant";

vi.mock("../../../services/plantService", () => ({ fetchPlantById: vi.fn() }));
vi.mock("../../../hooks/useMediaQuery", () => ({ useIsMobile: () => false }));

const open = async (plant: Partial<Plant>) => {
  vi.mocked(fetchPlantById).mockResolvedValue({ id: "p1", commonName: "Narra", scientificName: "Pterocarpus indicus", ...plant } as Plant);
  const view = render(
    <MemoryRouter initialEntries={["/plant/p1"]}>
      <Routes>
        <Route path="/plant/:id" element={<PlantDetail />} />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByRole("button", { name: "View photo of Narra" });
  return view;
};
const shown = () => screen.getAllByAltText("Narra").map((img) => img.getAttribute("src"));

describe("the plant photo", () => {
  beforeEach(() => {
    // the "On this page" list watches the sections; jsdom has no such watcher
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("is the medium copy, on the page and full screen", async () => {
    const { baseElement } = await open({ image: "full.jpg", medium: "medium.jpg" });
    expect(shown()).toEqual(["medium.jpg"]);
    fireEvent.click(screen.getByRole("button", { name: "View photo of Narra" }));
    const all = Array.from(baseElement.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(all.filter((src) => src === "medium.jpg")).toHaveLength(2);
    expect(all).not.toContain("full.jpg");
  });

  it("is the original when there is no medium copy", async () => {
    await open({ image: "full.jpg" });
    expect(shown()).toEqual(["full.jpg"]);
  });
});
