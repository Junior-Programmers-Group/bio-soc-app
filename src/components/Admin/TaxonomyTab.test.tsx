import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import type { TaxonomyData } from "../../back-end/hooks/useFetchTaxonomy";
import type { Plant } from "../../types/plant";
import TaxonomyTab from "./TaxonomyTab";

afterEach(cleanup);

const taxonomy = {
  domain: [{ id: "d1", name: "Eukaryota", description: "x" }],
  kingdom: [],
  phylum: [],
  class: [],
  order: [],
  family: [{ id: "f1", name: "Fabaceae", description: "legumes", order: "o1" }],
  genus: [
    { id: "g1", name: "Dalbergia", description: "rosewoods", family: "f1" },
    { id: "g2", name: "Millettia", description: "padauk", family: "f1" },
  ],
} as unknown as TaxonomyData;

/** Open the parent drop-down of the Genus form and pick Fabaceae. */
const chooseFamily = () => {
  fireEvent.click(screen.getByRole("button", { name: /Select family/ }));
  fireEvent.click(screen.getByRole("option", { name: "Fabaceae" }));
};

const setup = () => {
  const create = vi.fn().mockResolvedValue(undefined);
  const update = vi.fn().mockResolvedValue(undefined);
  const remove = vi.fn().mockResolvedValue(undefined);
  const onCreated = vi.fn().mockResolvedValue(undefined);
  const notify = vi.fn();
  const plants = [{ id: "p1", commonName: "Narra", genusId: "g2" }] as unknown as Plant[];
  render(<TaxonomyTab taxonomy={taxonomy} isMobile={false} plants={plants} create={create} update={update} remove={remove} onCreated={onCreated} notify={notify} />);
  return { create, update, remove, onCreated, notify };
};

describe("taxonomy create", () => {
  it("posts name, description and the parent id to the rank's own collection", async () => {
    const { create, notify } = setup();
    // Genus is selected first, and belongs to a family
    chooseFamily();
    fireEvent.change(screen.getByPlaceholderText("e.g. Pterocarpus"), { target: { value: "  Pterocarpus " } });
    fireEvent.change(screen.getByPlaceholderText("A short description of this genus"), { target: { value: " A genus. " } });
    fireEvent.click(screen.getByRole("button", { name: "Create Genus" }));

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith("genus", { name: "Pterocarpus", description: "A genus.", family: "f1" });
    await waitFor(() => expect(notify).toHaveBeenCalledWith("success", "Genus created", "Pterocarpus was added to the classification."));
  });

  it("hides the description and creates nothing when the name already exists under that parent", () => {
    const { create, notify } = setup();
    chooseFamily();
    fireEvent.change(screen.getByPlaceholderText("e.g. Pterocarpus"), { target: { value: " dalbergia " } });
    expect(screen.queryByPlaceholderText("A short description of this genus")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create Genus" }));
    expect(create).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith("success", "Genus already exists", "Dalbergia is already in the classification, so nothing new was added.");
  });

  it("creates a domain with no description", async () => {
    const { create } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Domain/ }));
    fireEvent.change(screen.getByPlaceholderText("e.g. Eukarya"), { target: { value: "Bacteria" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Domain" }));
    await waitFor(() => expect(create).toHaveBeenCalledWith("domain", { name: "Bacteria", description: "" }));
  });

  it("adds the optional date for a Domain", async () => {
    const { create } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Domain/ }));
    fireEvent.change(screen.getByPlaceholderText("e.g. Eukarya"), { target: { value: "Bacteria" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 1836"), { target: { value: "1830" } });
    fireEvent.change(screen.getByPlaceholderText("A short description of this domain"), { target: { value: "Prokaryotes." } });
    fireEvent.click(screen.getByRole("button", { name: "Create Domain" }));

    await waitFor(() => expect(create).toHaveBeenCalledWith("domain", { name: "Bacteria", description: "Prokaryotes.", date_discovered: "1830" }));
  });

  it("does not post, and shows the error toast, until everything is filled in", () => {
    const { create, notify } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Create Genus" }));
    expect(create).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith("error", "Genus", "Select a family and fill in the Name.");
  });

  it("shows the server's message when the create fails", async () => {
    const create = vi.fn().mockRejectedValue(new Error("name: Already exists."));
    const notify = vi.fn();
    render(<TaxonomyTab taxonomy={taxonomy} isMobile={false} create={create} update={vi.fn()} remove={vi.fn()} onCreated={vi.fn()} notify={notify} />);
    fireEvent.click(screen.getByRole("button", { name: /Domain/ }));
    fireEvent.change(screen.getByPlaceholderText("e.g. Eukarya"), { target: { value: "Bacteria" } });
    fireEvent.change(screen.getByPlaceholderText("A short description of this domain"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Domain" }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith("error", "Domain", "name: Already exists."));
  });

  it("edits a record and sends the changed fields to its own collection", async () => {
    const { update, onCreated, notify } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Edit Dalbergia" }));
    fireEvent.change(screen.getByDisplayValue("rosewoods"), { target: { value: " Rosewoods and allies. " } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(update).toHaveBeenCalledWith("genus", "g1", { name: "Dalbergia", description: "Rosewoods and allies.", family: "f1" }));
    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(notify).toHaveBeenCalledWith("success", "Genus saved", "Dalbergia was updated.");
  });

  it("refuses to rename onto a name that already exists under the same parent", () => {
    const { update } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Edit Dalbergia" }));
    fireEvent.change(screen.getByDisplayValue("Dalbergia"), { target: { value: "millettia" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(update).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("already exists");
  });

  it("deletes after confirming", async () => {
    const { remove, notify } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Delete Dalbergia" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith("genus", "g1"));
    expect(notify).toHaveBeenCalledWith("success", "Genus deleted", "Dalbergia was removed from the classification.");
  });

  it("blocks deleting a genus that plants still use", () => {
    setup();
    expect(screen.getByRole("button", { name: "Delete Millettia" })).toBeDisabled();
  });

  it("blocks deleting a family that still has genera", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /Family/ }));
    expect(screen.getByRole("button", { name: "Delete Fabaceae" })).toBeDisabled();
  });
});
