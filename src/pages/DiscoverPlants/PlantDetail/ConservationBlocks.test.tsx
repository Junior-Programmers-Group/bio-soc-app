import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { denrStatus } from "../../../lib/status";
import type { Plant } from "../../../types/plant";
import ConservationBlocks from "./ConservationBlocks";

const show = (denrDao: string) => render(<ConservationBlocks plant={{ denrDao } as Plant} />);

const DAO_2026 = "https://apidb.denr.gov.ph/infores/uploads/DAO-2026-20.pdf";
const DAO_2017 = "https://elibrary.bmb.gov.ph/elibrary/wp-content/uploads/2023/05/dao2017-11.pdf";

describe("ConservationBlocks DENR source", () => {
  afterEach(cleanup);

  it.each([
    ["DENR DAO No. 2026-20", DAO_2026],
    ["DAO 2026–20", DAO_2026],
    ["DAO 2017-11", DAO_2017],
  ])("links %s to the order's PDF in a new tab", (text, url) => {
    show(text);
    const link = screen.getByRole("link", { name: text });
    expect(link.getAttribute("href")).toBe(url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it.each(["DAO 2007-01", "DAO 2026-200", "DAO 12026-20"])("leaves %s as plain text", (text) => {
    show(text);
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("ConservationBlocks DENR classification", () => {
  afterEach(cleanup);

  it.each([
    ["CR", "Critically Endangered (CR)"],
    ["VU", "Vulnerable (VU)"],
    ["OTS", "Other Threatened Species (OTS)"],
  ])("shows %s as a badge in its status colour", (code, text) => {
    render(<ConservationBlocks plant={{ denrClassification: code } as Plant} />);
    const { className } = denrStatus({ denrClassification: code });
    expect(className).toBeTruthy();
    expect(screen.getByText(text).classList).toContain(className);
  });
});
