import { useEffect, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SectionSources, { type SourceRow } from "./SectionSources";
import { fetchLinkPreview } from "../../services/linkPreview";

vi.mock("../../services/linkPreview", () => ({ fetchLinkPreview: vi.fn() }));

let rows: SourceRow[] = [];
const Form = ({ start }: { start: SourceRow[] }) => {
  const [sources, setSources] = useState(start);
  useEffect(() => {
    rows = sources;
  }, [sources]);
  return <SectionSources title="Ecology" sources={sources} onChange={(update) => setSources(update)} />;
};

const field = (name: string) => screen.getByLabelText(`Ecology source ${name}`) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const two = [
  { title: "", url: "https://a.org" },
  { title: "Mine", url: "https://b.org" },
];

describe("SectionSources", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(fetchLinkPreview).mockReset();
  });

  it("adds, edits and removes rows", () => {
    render(<Form start={[]} />);
    press("Add source");
    type("1 title", "A");
    press("Add source");
    type("2 link", "https://x.org");
    press("Remove Ecology source 1");
    expect(rows).toEqual([{ title: "", url: "https://x.org" }]);
  });

  it("fills the row from the link, keeping a title already typed", async () => {
    vi.mocked(fetchLinkPreview).mockResolvedValue({ title: "Found", description: "Sum", image: "https://x.org/a.jpg" });
    render(<Form start={two} />);
    press("Fetch details for Ecology source 1");
    await waitFor(() => expect(rows[0]).toMatchObject({ title: "Found", description: "Sum", image: "https://x.org/a.jpg" }));
    press("Fetch details for Ecology source 2");
    await waitFor(() => expect(rows[1]).toMatchObject({ title: "Mine", description: "Sum" }));
  });

  it("fills the right row when an earlier one is removed while waiting", async () => {
    let finish!: (value: { title: string; description: string; image: string }) => void;
    vi.mocked(fetchLinkPreview).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<Form start={two} />);
    press("Fetch details for Ecology source 2");
    press("Remove Ecology source 1");
    finish({ title: "Found", description: "Sum", image: "" });
    await waitFor(() => expect(rows).toEqual([{ title: "Mine", url: "https://b.org", description: "Sum", image: "" }]));
  });

  it("shows why the details could not be fetched", async () => {
    vi.mocked(fetchLinkPreview).mockRejectedValue(new Error("Could not fetch. Type them in."));
    render(<Form start={two} />);
    press("Fetch details for Ecology source 1");
    expect((await screen.findByRole("alert")).textContent).toBe("Could not fetch. Type them in.");
  });

  it("cannot fetch without a web link, and drops the thumbnail when the link changes", () => {
    render(<Form start={[{ title: "Book", url: "", image: "https://x.org/a.jpg" }]} />);
    expect((screen.getByRole("button", { name: "Fetch details for Ecology source 1" }) as HTMLButtonElement).disabled).toBe(true);
    type("1 link", "https://y.org");
    expect(rows[0].image).toBeUndefined();
  });
});
