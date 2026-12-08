import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StatusSelect from "./StatusSelect";

const choices = [
  { key: "All", label: "All", count: 12 },
  { key: "CR", label: "Critically Endangered", code: "CR", count: 0 },
];

describe("StatusSelect", () => {
  it("opens, picks a category and closes", () => {
    const onChange = vi.fn();
    render(<StatusSelect choices={choices} value="All" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Conservation status: All" }));
    fireEvent.click(screen.getByRole("button", { name: /Critically Endangered \(CR\)/ }));
    expect(onChange).toHaveBeenCalledWith("CR");
    expect(screen.queryByRole("group")).toBeNull();
  });
});
