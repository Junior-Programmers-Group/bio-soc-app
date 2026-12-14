import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import RichTextArea from "./RichTextArea";

const Form = ({ start }: { start: string }) => {
  const [value, setValue] = useState(start);
  return <RichTextArea label="Overview" value={value} onChange={setValue} />;
};

const box = () => screen.getByLabelText("Overview") as HTMLTextAreaElement;
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("RichTextArea", () => {
  afterEach(cleanup);

  it("formats the selection from the buttons and keeps it selected", () => {
    render(<Form start="a big tree" />);
    box().setSelectionRange(2, 5);
    press("Bold");
    expect(box().value).toBe("a **big** tree");
    expect([box().selectionStart, box().selectionEnd]).toEqual([4, 7]);
    press("Italic");
    expect(box().value).toBe("a ***big*** tree");
    press("Bulleted list");
    expect(box().value).toBe("- a ***big*** tree");
    press("Numbered list");
    expect(box().value).toBe("1. a ***big*** tree");
  });

  it("answers Ctrl+B and Ctrl+I", () => {
    render(<Form start="big" />);
    box().setSelectionRange(0, 3);
    fireEvent.keyDown(box(), { key: "b", ctrlKey: true });
    expect(box().value).toBe("**big**");
    fireEvent.keyDown(box(), { key: "i", metaKey: true });
    expect(box().value).toBe("***big***");
  });

  it("previews the page formatting and returns to the text", () => {
    render(<Form start="**big**" />);
    press("Preview");
    expect(screen.queryByLabelText("Overview")).toBeNull();
    expect(screen.getByText("big").tagName).toBe("STRONG");
    expect((screen.getByRole("button", { name: "Bold" }) as HTMLButtonElement).disabled).toBe(true);
    press("Preview");
    expect(box().value).toBe("**big**");
  });
});
