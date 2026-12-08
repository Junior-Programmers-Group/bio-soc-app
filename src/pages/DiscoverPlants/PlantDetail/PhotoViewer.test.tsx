import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SectionGallery from "./SectionGallery";

const photos = [
  { name: "a.jpg", url: "/a.jpg" },
  { name: "b.jpg", url: "/b.jpg" },
];

describe("section photos", () => {
  it("opens the viewer, zooms, moves between photos and closes", () => {
    render(<SectionGallery photos={photos} label="Uses of Narra" />);
    fireEvent.click(screen.getByAltText("Uses of Narra, photo 1"));
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByText("150%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByAltText("Uses of Narra, photo 2, full view")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
