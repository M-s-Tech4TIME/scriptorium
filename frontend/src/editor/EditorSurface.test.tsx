import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EditorSurface } from "./EditorSurface";

const INITIAL_CONTENT = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Review draft" }],
    },
  ],
};

function renderEditor(onChange = vi.fn()) {
  render(
    <EditorSurface
      initialContent={INITIAL_CONTENT}
      canEdit
      saving={false}
      onSave={vi.fn()}
      onChange={onChange}
      onDirtyChange={vi.fn()}
      onUploadImage={vi.fn()}
    />,
  );
  return { onChange };
}

describe("EditorSurface toolbar", () => {
  it("uses different but related Tabler icons for inline code and code blocks", async () => {
    renderEditor();

    const inlineCode = await screen.findByRole("button", {
      name: "Inline code",
    });
    const codeBlock = screen.getByRole("button", { name: "Code block" });

    expect(inlineCode.querySelector(".tabler-icon-code")).not.toBeNull();
    expect(codeBlock.querySelector(".tabler-icon-codeblock")).not.toBeNull();
    expect(inlineCode.querySelector("svg")?.innerHTML).not.toBe(
      codeBlock.querySelector("svg")?.innerHTML,
    );
  });

  it("renders a standalone Paragraph button beside an icon-only H1–H6 heading menu", async () => {
    const user = userEvent.setup();
    renderEditor();

    const paragraph = await screen.findByRole("button", {
      name: "Paragraph",
    });
    const trigger = screen.getByRole("button", { name: "Heading level" });
    expect(paragraph).toHaveAttribute("aria-pressed", "true");
    expect(paragraph).toHaveClass("active");
    expect(paragraph.querySelector(".tabler-icon-pilcrow")).not.toBeNull();
    expect(paragraph.parentElement).toBe(trigger.parentElement);
    expect(
      paragraph.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(trigger).toHaveAttribute("title", "Heading");
    expect(trigger.querySelector(".tabler-icon-heading")).not.toBeNull();

    expect(
      screen.queryByRole("combobox", { name: "Heading level" }),
    ).not.toBeInTheDocument();
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(
        screen.queryByRole("button", { name: `Heading ${level}` }),
      ).not.toBeInTheDocument();
    }

    await user.click(trigger);

    expect(
      screen.queryByRole("menuitemradio", { name: "Paragraph" }),
    ).not.toBeInTheDocument();
    for (const level of [1, 2, 3, 4, 5, 6]) {
      const item = screen.getByRole("menuitemradio", {
        name: `Heading ${level}`,
      });
      expect(item.querySelector(`.tabler-icon-h-${level}`)).not.toBeNull();
      expect(item).toHaveTextContent("");
    }
  });

  it("applies all heading levels including H6 and uses Paragraph to return from headings", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const paragraph = await screen.findByRole("button", {
      name: "Paragraph",
    });
    const trigger = screen.getByRole("button", { name: "Heading level" });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Heading 6" }),
    );

    await waitFor(() => {
      const content = onChange.mock.calls.at(-1)?.[0] as
        | { content?: Array<{ type: string; attrs?: { level?: number } }> }
        | undefined;
      expect(content?.content?.[0]).toMatchObject({
        type: "heading",
        attrs: { level: 6 },
      });
    });
    await waitFor(() => {
      expect(trigger).toHaveAttribute("title", "Heading 6");
      expect(trigger.querySelector(".tabler-icon-h-6")).not.toBeNull();
      expect(paragraph).toHaveAttribute("aria-pressed", "false");
      expect(paragraph).not.toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(
        screen.getByRole("menuitemradio", { name: `Heading ${level}` }),
      ).toBeInTheDocument();
    }
    await user.keyboard("{Escape}");
    await user.click(paragraph);

    await waitFor(() => {
      const content = onChange.mock.calls.at(-1)?.[0] as
        { content?: Array<{ type: string }> } | undefined;
      expect(content?.content?.[0]?.type).toBe("paragraph");
    });
    await waitFor(() => {
      expect(trigger).toHaveAttribute("title", "Heading");
      expect(trigger.querySelector(".tabler-icon-heading")).not.toBeNull();
      expect(paragraph).toHaveAttribute("aria-pressed", "true");
      expect(paragraph).toHaveClass("active");
    });
  });

  it("restores editor focus after selecting a heading from the menu", async () => {
    const user = userEvent.setup();
    renderEditor();

    const trigger = await screen.findByRole("button", {
      name: "Heading level",
    });
    await user.click(trigger);
    await user.keyboard("{ArrowDown}{Enter}");

    await waitFor(() => {
      expect(trigger).toHaveAttribute("title", "Heading 1");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });
});
