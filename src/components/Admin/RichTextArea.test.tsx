import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import RichTextArea from "./RichTextArea";

let saved = "";
const Form = ({ start }: { start: string }) => {
  const [value, setValue] = useState(start);
  return (
    <RichTextArea
      label="Overview"
      value={value}
      onChange={(next) => {
        saved = next;
        setValue(next);
      }}
    />
  );
};

const box = () => screen.getByRole("textbox", { name: "Overview" });
const key = (name: string) => fireEvent.keyDown(box(), { key: name, ctrlKey: true });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("RichTextArea", () => {
  afterEach(() => {
    cleanup();
    saved = "";
  });

  it("shows bold, italics and lists, not their markers", () => {
    render(<Form start={"**big** *tree*\n\n- shade"} />);
    expect(box().querySelector("strong")!.textContent).toBe("big");
    expect(box().querySelector("em")!.textContent).toBe("tree");
    expect(box().querySelector("li")!.textContent).toBe("shade");
    expect(box().textContent).not.toContain("*");
  });

  it("saves what the buttons and keys do, in the same plain text", async () => {
    render(<Form start="big tree" />);
    key("a");
    press("Bold");
    expect(saved).toBe("**big tree**");
    key("i");
    expect(saved).toBe("***big tree***");
    press("Bulleted list");
    expect(saved).toBe("- ***big tree***");
    press("Numbered list");
    expect(saved).toBe("1. ***big tree***");
    await waitFor(() => expect(screen.getByRole("button", { name: "Bold" }).getAttribute("aria-pressed")).toBe("true"));
  });

  it("changes nothing until the admin edits", () => {
    render(<Form start={"Uses:\n- shade"} />);
    expect(saved).toBe("");
  });
});
