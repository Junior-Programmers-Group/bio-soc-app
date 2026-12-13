import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Dropdown from "./Dropdown";

const options = [
  { value: "", label: "Choose a genus" },
  { value: "a", label: "Pterocarpus" },
  { value: "b", label: "Samanea", hint: "2" },
];

describe("Dropdown", () => {
  it("shows the chosen option, opens, picks another and closes", () => {
    const onChange = vi.fn();
    render(<Dropdown ariaLabel="Genus" options={options} value="a" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Genus: Pterocarpus" }));
    expect(screen.getByRole("option", { name: "Pterocarpus" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("option", { name: /Samanea/ }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("closes on Escape without passing it on, so a dialog around it stays open", () => {
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Dropdown ariaLabel="Genus" options={options} value="" onChange={() => {}} />
      </div>
    );
    fireEvent.click(screen.getByRole("button", { name: "Genus: Choose a genus" }));
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(outer).not.toHaveBeenCalled();
  });

  it("cannot be opened when disabled", () => {
    render(<Dropdown ariaLabel="Role" options={options} value="a" onChange={() => {}} disabled />);
    fireEvent.click(screen.getByRole("button", { name: /Role/ }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
