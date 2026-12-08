import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PlantPhoto from "./PlantPhoto";

const address = () => screen.getByRole("img").getAttribute("src");

describe("PlantPhoto", () => {
  it("asks again for a photo that fails, then shows the placeholder", () => {
    const view = render(<PlantPhoto src="/a.jpg?thumb=400x300" alt="Narra" />);
    for (const attempt of [2, 3, 4]) {
      fireEvent.error(screen.getByRole("img"));
      expect(address()).toBe(`/a.jpg?thumb=400x300&try=${attempt}`);
    }
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("img", { name: "Narra (no photo yet)" })).toBeTruthy();

    view.rerender(<PlantPhoto src="/b.jpg" alt="Narra" />);
    expect(address()).toBe("/b.jpg");
  });
});
