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
const addBox = () => screen.getByLabelText("New Ecology source") as HTMLInputElement;
const add = (value: string) => {
  fireEvent.change(addBox(), { target: { value } });
  press("Add");
};
const two = [
  { title: "Book", url: "" },
  { title: "Mine", url: "https://b.org/page" },
];
const found = { title: "Found", description: "Sum", image: "https://x.org/a.jpg" };
type Found = typeof found;

describe("SectionSources", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(fetchLinkPreview).mockReset();
  });

  it("shows a saved source as one line until it is edited", () => {
    render(<Form start={two} />);
    expect(screen.getByText("Mine")).toBeTruthy();
    expect(screen.getByText("b.org")).toBeTruthy();
    expect(screen.queryByLabelText("Ecology source 2 title")).toBeNull();
    press("Edit Ecology source 2");
    type("2 title", "Renamed");
    press("Done editing Ecology source 2");
    expect(screen.queryByLabelText("Ecology source 2 title")).toBeNull();
    expect(rows[1].title).toBe("Renamed");
  });

  it("removes a source", () => {
    render(<Form start={two} />);
    press("Remove Ecology source 1");
    expect(rows.map((row) => row.title)).toEqual(["Mine"]);
  });

  it("adds a link and fetches its details by itself", async () => {
    vi.mocked(fetchLinkPreview).mockResolvedValue(found);
    render(<Form start={[]} />);
    add("www.x.org/a");
    expect(addBox().value).toBe("");
    expect(screen.getByText("Fetching details…")).toBeTruthy();
    await waitFor(() => expect(rows[0]).toMatchObject({ url: "https://www.x.org/a", ...found }));
    expect(screen.queryByLabelText("Ecology source 1 title")).toBeNull();
    expect(fetchLinkPreview).toHaveBeenCalledWith("https://www.x.org/a");
  });

  it("adds on Enter, and when the box is left", () => {
    vi.mocked(fetchLinkPreview).mockReturnValue(new Promise(() => {}));
    render(<Form start={[]} />);
    fireEvent.change(addBox(), { target: { value: "https://a.org" } });
    fireEvent.keyDown(addBox(), { key: "Enter" });
    fireEvent.change(addBox(), { target: { value: "https://b.org" } });
    fireEvent.blur(addBox());
    expect(rows.map((row) => row.url)).toEqual(["https://a.org", "https://b.org"]);
  });

  it("takes text that is not a link as the title", () => {
    render(<Form start={[]} />);
    add("Flora de Filipinas, 1837");
    expect(rows[0]).toMatchObject({ title: "Flora de Filipinas, 1837", url: "" });
    expect(fetchLinkPreview).not.toHaveBeenCalled();
  });

  it("opens blank boxes when Add is pressed with nothing typed", () => {
    render(<Form start={[]} />);
    press("Add");
    expect(field("1 title").value).toBe("");
  });

  it("opens the boxes and says why when the details cannot be fetched", async () => {
    vi.mocked(fetchLinkPreview).mockRejectedValue(new Error("Could not fetch."));
    render(<Form start={[]} />);
    add("https://a.org");
    expect((await screen.findByRole("alert")).textContent).toBe("Could not fetch. The title comes from the link.");
    expect(field("1 link").value).toBe("https://a.org");
  });

  it("fills the right row when an earlier one is removed while waiting", async () => {
    let finish!: (value: Found) => void;
    vi.mocked(fetchLinkPreview).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<Form start={[two[0]]} />);
    add("https://x.org");
    press("Remove Ecology source 1");
    finish(found);
    await waitFor(() => expect(rows).toHaveLength(1));
    await waitFor(() => expect(rows[0].title).toBe("Found"));
  });

  it("fetches on leaving a changed link, keeping a typed title and locking the link meanwhile", async () => {
    let finish!: (value: Found) => void;
    vi.mocked(fetchLinkPreview).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<Form start={two} />);
    press("Edit Ecology source 2");
    type("2 link", "https://c.org");
    fireEvent.blur(field("2 link"));
    expect(fetchLinkPreview).toHaveBeenCalledWith("https://c.org");
    expect(field("2 link").readOnly).toBe(true);
    expect(screen.getByText("Fetching details…")).toBeTruthy();
    finish(found);
    await waitFor(() => expect(rows[1]).toMatchObject({ title: "Mine", description: "Sum" }));
    expect(field("2 link").readOnly).toBe(false);
  });

  it("does not fetch when a link is only clicked through, and has no button for it", () => {
    render(<Form start={two} />);
    press("Edit Ecology source 2");
    fireEvent.blur(field("2 link"));
    expect(fetchLinkPreview).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Fetch details|Try again/ })).toBeNull();
  });

  it("replaces a title it fetched itself when the link changes", async () => {
    vi.mocked(fetchLinkPreview)
      .mockResolvedValueOnce(found)
      .mockResolvedValueOnce({ ...found, title: "Other" });
    render(<Form start={[]} />);
    add("https://x.org/a");
    await waitFor(() => expect(rows[0].title).toBe("Found"));
    press("Edit Ecology source 1");
    type("1 link", "https://x.org/b");
    fireEvent.blur(field("1 link"));
    await waitFor(() => expect(field("1 title").value).toBe("Other"));
  });

  it("drops the thumbnail when the link changes", () => {
    render(<Form start={[{ title: "Book", url: "", image: "https://x.org/a.jpg" }]} />);
    press("Edit Ecology source 1");
    type("1 link", "https://y.org");
    expect(rows[0].image).toBeUndefined();
  });
});

describe("titles are filled in for the admin", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(fetchLinkPreview).mockReset();
  });

  it("fetches as soon as a link is pasted into the add box", async () => {
    vi.mocked(fetchLinkPreview).mockResolvedValue(found);
    render(<Form start={[]} />);
    fireEvent.paste(addBox(), { clipboardData: { getData: () => " https://x.org/a " } });
    await waitFor(() => expect(rows[0]).toMatchObject({ url: "https://x.org/a", title: "Found" }));
    expect(addBox().value).toBe("");
  });

  it("fetches when a link is typed or pasted into the opened boxes", async () => {
    vi.mocked(fetchLinkPreview).mockResolvedValue(found);
    render(<Form start={[]} />);
    press("Add");
    type("1 link", "https://x.org/a");
    fireEvent.blur(field("1 link"));
    await waitFor(() => expect(field("1 title").value).toBe("Found"));
    press("Add");
    fireEvent.paste(field("2 link"), { clipboardData: { getData: () => "https://x.org/b" } });
    await waitFor(() => expect(field("2 title").value).toBe("Found"));
    expect(rows[1].url).toBe("https://x.org/b");
  });

  it("takes the title from the link when the site cannot be read, until a fetch works", async () => {
    vi.mocked(fetchLinkPreview).mockRejectedValueOnce(new Error("No luck.")).mockResolvedValue(found);
    render(<Form start={[]} />);
    add("https://x.org/rain-tree");
    expect((await screen.findByRole("alert")).textContent).toBe("No luck. The title comes from the link.");
    expect(field("1 title").value).toBe("Rain tree");
    press("Try again for Ecology source 1");
    await waitFor(() => expect(field("1 title").value).toBe("Found"));
  });
});
