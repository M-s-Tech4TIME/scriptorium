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

  it("keeps style selection in an icon-only dropdown with H1–H6", async () => {
    const user = userEvent.setup();
    renderEditor();

    expect(
      screen.queryByRole("combobox", { name: "Text style" }),
    ).not.toBeInTheDocument();
    for (const level of [1, 2, 3]) {
      expect(
        screen.queryByRole("button", { name: `Heading ${level}` }),
      ).not.toBeInTheDocument();
    }

    const trigger = await screen.findByRole("button", { name: "Text style" });
    expect(trigger).toHaveAttribute("title", "Paragraph");
    expect(trigger.querySelector(".tabler-icon-pilcrow")).not.toBeNull();

    await user.click(trigger);

    expect(
      await screen.findByRole("menuitemradio", { name: "Paragraph" }),
    ).toHaveClass("heading-menu-item");
    const levels = [1, 2, 3, 4, 5, 6];
    for (const level of levels) {
      const item = screen.getByRole("menuitemradio", {
        name: `Heading ${level}`,
      });
      expect(item.querySelector(`.tabler-icon-h-${level}`)).not.toBeNull();
      expect(item).toHaveTextContent("");
    }
  });

  it("applies all heading levels including H6 and can return to paragraph", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const trigger = await screen.findByRole("button", { name: "Text style" });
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
    });

    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Paragraph" }),
    );

    await waitFor(() => {
      const content = onChange.mock.calls.at(-1)?.[0] as
        { content?: Array<{ type: string }> } | undefined;
      expect(content?.content?.[0]?.type).toBe("paragraph");
    });
    await waitFor(() => {
      expect(trigger).toHaveAttribute("title", "Paragraph");
      expect(trigger.querySelector(".tabler-icon-pilcrow")).not.toBeNull();
    });
  });
});
