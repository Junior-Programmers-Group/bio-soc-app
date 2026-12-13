import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import DescriptionCell from "./DescriptionCell";

describe("DescriptionCell", () => {
  afterEach(cleanup);

  it("opens a box with the whole text and closes on Escape or an outside click", () => {
    render(<DescriptionCell text="Rosewoods and allies, long text." label="Description of Dalbergia" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Description of Dalbergia/ }));
    expect(screen.getByRole("dialog").textContent).toContain("Rosewoods and allies, long text.");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Description of Dalbergia/ }));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says so when there is no description", () => {
    render(<DescriptionCell text="  " label="Description of X" />);
    expect(screen.getByText("No description")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stays open when its own text is scrolled, and closes when the page scrolls", () => {
    render(<DescriptionCell text="Long text" label="Description of Y" />);
    fireEvent.click(screen.getByRole("button", { name: /Description of Y/ }));
    fireEvent.scroll(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeNull();
    fireEvent.scroll(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
