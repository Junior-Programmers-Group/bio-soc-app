import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StatusSummary from "./StatusSummary";

const narra = { id: "1", commonName: "Narra", scientificName: "", conservationStatus: "Vulnerable " };

describe("StatusSummary", () => {
  it("counts each category and opens only those with plants", () => {
    const onOpen = vi.fn();
    render(<StatusSummary plants={[narra]} onOpen={onOpen} />);
    expect(screen.getAllByRole("button")).toHaveLength(9);
    fireEvent.click(screen.getByRole("button", { name: /Vulnerable \(VU\)\s*1/ }));
    expect(onOpen).toHaveBeenCalledWith("VU");
    expect((screen.getByRole("button", { name: /Extinct \(EX\)/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
