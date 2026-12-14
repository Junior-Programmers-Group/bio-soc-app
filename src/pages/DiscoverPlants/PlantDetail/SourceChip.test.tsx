import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import SourceChip from "./SourceChip";

const chip = () => screen.getByRole("button");
const open = () => screen.queryByRole("list") !== null;
const profile = { title: "Profile", url: "https://www.worldagroforestry.org/x" };

describe("SourceChip", () => {
  afterEach(cleanup);

  it("shows nothing without sources", () => {
    expect(render(<SourceChip sources={[]} />).container.innerHTML).toBe("");
    expect(render(<SourceChip />).container.innerHTML).toBe("");
  });

  it("names the first website and how many more", () => {
    render(<SourceChip sources={[profile, { title: "Flora" }]} />);
    expect(chip().textContent).toBe("worldagroforestry.org +1");
  });

  it("uses the title when there is no link", () => {
    render(<SourceChip sources={[{ title: "Flora of Manila" }]} />);
    expect(chip().textContent).toBe("Flora of Manila");
  });

  it("opens on hover and closes when the pointer leaves", () => {
    render(<SourceChip sources={[profile]} />);
    expect(open()).toBe(false);
    fireEvent.mouseEnter(chip().parentElement!);
    expect(open()).toBe(true);
    fireEvent.mouseLeave(chip().parentElement!);
    expect(open()).toBe(false);
  });

  it("stays open when clicked while hovering", () => {
    render(<SourceChip sources={[profile]} />);
    fireEvent.mouseEnter(chip().parentElement!);
    fireEvent.click(chip());
    expect(open()).toBe(true);
  });

  it("opens and closes by click where there is no hover", () => {
    render(<SourceChip sources={[profile]} />);
    fireEvent.click(chip());
    expect(chip().getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(chip());
    expect(open()).toBe(false);
  });

  it("closes on Escape and on a press outside", () => {
    render(<SourceChip sources={[profile]} />);
    fireEvent.click(chip());
    fireEvent.keyDown(document, { key: "Escape" });
    expect(open()).toBe(false);
    fireEvent.click(chip());
    fireEvent.pointerDown(document.body);
    expect(open()).toBe(false);
  });

  it("links an entry with a web link, in a new tab", () => {
    render(<SourceChip sources={[profile]} />);
    fireEvent.click(chip());
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe(profile.url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("shows the site logo, summary and thumbnail", () => {
    const { container } = render(<SourceChip sources={[{ ...profile, description: "About it", image: "https://x.org/a.jpg" }]} />);
    fireEvent.click(chip());
    expect(screen.getByText("About it")).toBeTruthy();
    const images = [...container.querySelectorAll('[role="listitem"] img')];
    expect(images.map((img) => img.getAttribute("src"))).toEqual([
      "https://www.google.com/s2/favicons?domain=worldagroforestry.org&sz=64",
      "https://x.org/a.jpg",
    ]);
    expect(images.every((img) => img.getAttribute("referrerpolicy") === "no-referrer")).toBe(true);
    fireEvent.error(images[1]);
    expect(container.querySelectorAll('[role="listitem"] img')).toHaveLength(1);
  });

  it("uses only inline elements, so it can sit at the end of a paragraph", () => {
    const { container } = render(<SourceChip sources={[{ ...profile, description: "About it" }]} />);
    fireEvent.click(chip());
    expect(container.querySelector("div, ul, ol, li, p")).toBeNull();
  });

  it("does not link anything else", () => {
    render(<SourceChip sources={[{ title: "Book" }, { title: "Bad", url: "javascript:alert(1)" }]} />);
    fireEvent.click(chip());
    expect(screen.queryByRole("link")).toBeNull();
  });
});
