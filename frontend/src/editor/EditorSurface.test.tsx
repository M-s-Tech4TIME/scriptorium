import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ADMONITION_TITLE_REQUIRED, ADMONITION_TYPES } from "./admonitions";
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

const ADMONITION_CONTENT = {
  type: "doc",
  content: [
    {
      type: "admonition",
      attrs: { kind: "note" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Keep this body" }],
        },
      ],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "After" }],
    },
  ],
};

interface JsonNode {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: JsonNode[];
  text?: string;
}

function collectNodes(value: unknown, type: string): JsonNode[] {
  const found: JsonNode[] = [];
  const visit = (node: unknown) => {
    if (typeof node !== "object" || node === null) return;
    const item = node as JsonNode;
    if (item.type === type) found.push(item);
    item.content?.forEach(visit);
  };
  visit(value);
  return found;
}

function collectText(value: unknown): string {
  const pieces: string[] = [];
  const visit = (node: unknown) => {
    if (typeof node !== "object" || node === null) return;
    const item = node as JsonNode;
    if (typeof item.text === "string") pieces.push(item.text);
    item.content?.forEach(visit);
  };
  visit(value);
  return pieces.join("");
}

function renderEditor(
  onChange = vi.fn(),
  options: {
    initialContent?: unknown;
    canEdit?: boolean;
    onSave?: (json: unknown) => void;
    floatingPanelControl?: ReactNode;
  } = {},
) {
  const onSave = options.onSave ?? vi.fn();
  render(
    <EditorSurface
      initialContent={options.initialContent ?? INITIAL_CONTENT}
      canEdit={options.canEdit ?? true}
      saving={false}
      onSave={onSave}
      onChange={onChange}
      onDirtyChange={vi.fn()}
      onUploadImage={vi.fn()}
      floatingPanelControl={options.floatingPanelControl}
    />,
  );
  return { onChange, onSave };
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

  it("renders the floating panel control as a sibling overlay of the scroll region", async () => {
    renderEditor(vi.fn(), {
      floatingPanelControl: (
        <button
          type="button"
          className="panel-toggle panel-expand-toggle"
          aria-label="Expand the contents panel"
        >
          Expand
        </button>
      ),
    });

    const control = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    const viewport = document.querySelector(".editor-viewport");
    const scroll = document.querySelector(".editor-scroll");
    expect(viewport).not.toBeNull();
    expect(scroll).not.toBeNull();
    expect(viewport?.firstElementChild).toBe(control);
    expect(viewport?.contains(scroll as Node)).toBe(true);
    expect(scroll?.contains(control)).toBe(false);
    expect(control.closest(".editor-scroll")).toBeNull();
    expect(control.closest(".editor-toolbar")).toBeNull();
    expect(control.closest(".editor-head")).toBeNull();
    expect(control).toHaveClass("panel-toggle", "panel-expand-toggle");
  });

  it("renders the icon-only H1–H6 heading menu before the standalone Paragraph button", async () => {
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
      trigger.compareDocumentPosition(paragraph) &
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

describe("EditorSurface text alignment", () => {
  it("renders the dedicated icon-only alignment group after Paragraph/Admonition", async () => {
    const user = userEvent.setup();
    renderEditor();

    const left = await screen.findByRole("button", { name: "Left align" });
    const center = screen.getByRole("button", { name: "Center align" });
    const right = screen.getByRole("button", { name: "Right align" });
    const justify = screen.getByRole("button", { name: "Justify" });
    const group = screen.getByRole("group", { name: "Text alignment" });

    for (const [button, label, iconClass] of [
      [left, "Left align", ".tabler-icon-align-left"],
      [center, "Center align", ".tabler-icon-align-center"],
      [right, "Right align", ".tabler-icon-align-right"],
      [justify, "Justify", ".tabler-icon-align-justified"],
    ] as const) {
      expect(button).toHaveAttribute("title", label);
      expect(button).toHaveTextContent("");
      expect(button.querySelector(iconClass)).not.toBeNull();
    }
    expect(left).toHaveAttribute("aria-pressed", "true");
    for (const button of [center, right, justify]) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
    expect(left.querySelector("svg")?.innerHTML).not.toBe(
      center.querySelector("svg")?.innerHTML,
    );

    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Left align", "Center align", "Right align", "Justify"]);

    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    const toolGroups = toolbar.querySelectorAll(".tool-group");
    expect(
      toolGroups[0]?.querySelector('[aria-label="Heading level"]'),
    ).not.toBeNull();
    expect(
      toolGroups[0]?.querySelector('[aria-label="Paragraph"]'),
    ).not.toBeNull();
    expect(
      toolGroups[0]?.querySelector('[aria-label="Admonition"]'),
    ).not.toBeNull();
    expect(toolGroups[1]).toBe(group);

    await user.click(center);
    await waitFor(() => {
      expect(left).toHaveAttribute("aria-pressed", "false");
      expect(center).toHaveAttribute("aria-pressed", "true");
    });
  });

  it("applies center/right/justify, clears on left, and returns focus to the editor", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const left = await screen.findByRole("button", { name: "Left align" });
    const center = screen.getByRole("button", { name: "Center align" });
    const right = screen.getByRole("button", { name: "Right align" });
    const justify = screen.getByRole("button", { name: "Justify" });

    for (const [button, value, className] of [
      [center, "center", "sd-align-center"],
      [right, "right", "sd-align-right"],
      [justify, "justify", "sd-align-justify"],
    ] as const) {
      await user.click(button);
      await waitFor(() => {
        const json = onChange.mock.calls.at(-1)?.[0];
        expect(collectNodes(json, "paragraph")[0]?.attrs).toEqual({
          textAlign: value,
        });
      });
      const paragraph = document.querySelector(".tiptap p");
      expect(paragraph).toHaveClass(className);
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(left).toHaveAttribute("aria-pressed", "false");
      await waitFor(() => {
        expect(document.activeElement).toBe(document.querySelector(".tiptap"));
      });
    }

    await user.click(left);
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "paragraph")[0]?.attrs).toBeUndefined();
    });
    expect(document.querySelector(".tiptap p")?.className).toBe("");
    expect(left).toHaveAttribute("aria-pressed", "true");
    expect(justify).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("aligns headings while preserving their level and clears back to default", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Section" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Body" }],
          },
        ],
      },
    });

    const right = await screen.findByRole("button", { name: "Right align" });
    const left = screen.getByRole("button", { name: "Left align" });
    await user.click(right);
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "heading")[0]?.attrs).toEqual({
        level: 2,
        textAlign: "right",
      });
      expect(collectNodes(json, "paragraph")[0]?.attrs).toBeUndefined();
    });
    expect(document.querySelector(".tiptap h2")).toHaveClass("sd-align-right");

    await user.click(left);
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "heading")[0]?.attrs).toEqual({ level: 2 });
    });
    expect(document.querySelector(".tiptap h2")?.className).toBe("");
  });

  it("supports keyboard activation and restores editor focus", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const center = await screen.findByRole("button", { name: "Center align" });
    center.focus();
    expect(document.activeElement).toBe(center);
    await user.keyboard("{Enter}");

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "paragraph")[0]?.attrs).toEqual({
        textAlign: "center",
      });
      expect(collectNodes(json, "paragraph")).toHaveLength(1);
    });
    expect(center).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    const right = screen.getByRole("button", { name: "Right align" });
    right.focus();
    await user.keyboard(" ");
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "paragraph")[0]?.attrs).toEqual({
        textAlign: "right",
      });
      expect(collectNodes(json, "paragraph")).toHaveLength(1);
    });
    expect(right).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("aligns paragraphs nested in a blockquote without affecting other blocks", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "blockquote",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Quoted" }],
              },
            ],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "After" }],
          },
        ],
      },
    });

    const justify = await screen.findByRole("button", { name: "Justify" });
    await user.click(justify);

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "blockquote")[0]?.content?.[0]?.attrs).toEqual({
        textAlign: "justify",
      });
      expect(collectNodes(json, "paragraph")[1]?.attrs).toBeUndefined();
    });
    expect(document.querySelector(".tiptap blockquote p")).toHaveClass(
      "sd-align-justify",
    );
  });

  it("aligns all selected nested paragraphs/headings in one undoable transaction and shows no active state for mixed selections", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "center" },
            content: [{ type: "text", text: "Top" }],
          },
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Section" }],
          },
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Nested list" }],
                  },
                ],
              },
            ],
          },
          {
            type: "blockquote",
            content: [
              {
                type: "paragraph",
                attrs: { textAlign: "justify" },
                content: [{ type: "text", text: "Nested quote" }],
              },
            ],
          },
          {
            type: "paragraph",
            attrs: { textAlign: "right" },
            content: [{ type: "text", text: "Bottom" }],
          },
        ],
      },
    });
    const buttons = {
      left: await screen.findByRole("button", { name: "Left align" }),
      center: screen.getByRole("button", { name: "Center align" }),
      right: screen.getByRole("button", { name: "Right align" }),
      justify: screen.getByRole("button", { name: "Justify" }),
    };
    const blockAttrs = () => {
      const blocks: Array<Record<string, unknown>> = [];
      const visit = (nodes: JsonNode[] | undefined) => {
        for (const node of nodes ?? []) {
          if (node.type === "paragraph" || node.type === "heading") {
            blocks.push(node.attrs ?? {});
          }
          visit(node.content);
        }
      };
      const json = onChange.mock.calls.at(-1)?.[0] as
        { content?: JsonNode[] } | undefined;
      visit(json?.content);
      return blocks;
    };

    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}a{/Control}");
    for (const button of Object.values(buttons)) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
    await user.click(buttons.center);
    await waitFor(() => {
      expect(blockAttrs()).toEqual([
        { textAlign: "center" },
        { level: 2, textAlign: "center" },
        { textAlign: "center" },
        { textAlign: "center" },
        { textAlign: "center" },
      ]);
      expect(buttons.center).toHaveAttribute("aria-pressed", "true");
      expect(buttons.left).toHaveAttribute("aria-pressed", "false");
      expect(buttons.right).toHaveAttribute("aria-pressed", "false");
      expect(buttons.justify).toHaveAttribute("aria-pressed", "false");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
    expect(
      Array.from(document.querySelectorAll(".tiptap p, .tiptap h2")).every(
        (element) => element.classList.contains("sd-align-center"),
      ),
    ).toBe(true);

    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => {
      expect(blockAttrs()).toEqual([
        { textAlign: "center" },
        { level: 2 },
        {},
        { textAlign: "justify" },
        { textAlign: "right" },
      ]);
    });
    for (const button of Object.values(buttons)) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("aligns list item paragraphs and removes left from saved JSON", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { onChange } = renderEditor(vi.fn(), {
      onSave,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Item" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    const center = await screen.findByRole("button", { name: "Center align" });
    await user.click(center);
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "listItem")[0]?.content?.[0]?.attrs).toEqual({
        textAlign: "center",
      });
    });
    expect(document.querySelector(".tiptap li p")).toHaveClass(
      "sd-align-center",
    );
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.keyboard("{Control>}s{/Control}");
    await waitFor(() => {
      expect(onSave).toHaveBeenCalled();
    });
    const saved = onSave.mock.calls.at(-1)?.[0];
    expect(collectNodes(saved, "paragraph")[0]?.attrs).toEqual({
      textAlign: "center",
    });
  });

  it("omits default left alignment from Ctrl+S saves", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderEditor(vi.fn(), {
      onSave,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "left" },
            content: [{ type: "text", text: "Left" }],
          },
          {
            type: "heading",
            attrs: { level: 1, textAlign: "right" },
            content: [{ type: "text", text: "Title" }],
          },
        ],
      },
    });

    await screen.findByRole("button", { name: "Left align" });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}s{/Control}");
    await waitFor(() => {
      expect(onSave).toHaveBeenCalled();
    });
    const saved = onSave.mock.calls.at(-1)?.[0];
    expect(collectNodes(saved, "paragraph")[0]?.attrs).toBeUndefined();
    expect(collectNodes(saved, "heading")[0]?.attrs).toEqual({
      level: 1,
      textAlign: "right",
    });
  });

  it("preserves unknown alignment values on save so the server rejects them loudly", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderEditor(vi.fn(), {
      onSave,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "middle" },
            content: [{ type: "text", text: "Unknown" }],
          },
        ],
      },
    });

    await screen.findByRole("button", { name: "Left align" });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}s{/Control}");
    await waitFor(() => {
      expect(onSave).toHaveBeenCalled();
    });
    const saved = onSave.mock.calls.at(-1)?.[0];
    expect(collectNodes(saved, "paragraph")[0]?.attrs).toEqual({
      textAlign: "middle",
    });
  });
});

describe("EditorSurface admonitions", () => {
  it("offers an icon-only Admonition menu with all 11 kinds and labels", async () => {
    const user = userEvent.setup();
    renderEditor();

    const trigger = await screen.findByRole("button", {
      name: "Admonition",
    });
    expect(trigger).toHaveAttribute("title", "Admonition");
    expect(trigger).toHaveTextContent("");
    expect(trigger.querySelector(".tabler-icon-message-circle")).not.toBeNull();

    await user.click(trigger);
    const items = await screen.findAllByRole("menuitemradio");
    expect(items).toHaveLength(ADMONITION_TYPES.length);
    expect(items.map((item) => item.getAttribute("aria-label"))).toEqual(
      ADMONITION_TYPES.map((entry) => entry.label),
    );
    for (const item of items) {
      expect(item.querySelector("svg")).not.toBeNull();
      expect(item.textContent?.trim()).not.toBe("");
    }
    expect(
      screen.queryByRole("menuitem", { name: "Remove admonition" }),
    ).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("inserts a typed callout at the cursor with canonical attrs and a fixed title", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const trigger = await screen.findByRole("button", {
      name: "Admonition",
    });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Note" }),
    );

    await waitFor(() => {
      const admonitions = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "admonition",
      );
      expect(admonitions).toHaveLength(1);
      expect(admonitions[0]?.attrs).toEqual({ kind: "note" });
      expect(admonitions[0]?.attrs).not.toHaveProperty("title");
    });
    expect(collectText(onChange.mock.calls.at(-1)?.[0])).toContain(
      "Review draft",
    );
    const callout = document.querySelector<HTMLElement>(".admonition.note");
    expect(callout).not.toBeNull();
    expect(callout?.querySelector(".admonition-title")?.textContent).toBe(
      "Note",
    );
    expect(callout?.querySelector(".admonition-title-input")).toBeNull();
    expect(
      callout?.querySelector(".admonition-body")?.textContent,
    ).not.toContain("Review draft");
    await waitFor(() => {
      expect(trigger).toHaveAttribute("data-kind", "note");
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    expect(
      await screen.findByRole("menuitemradio", { name: "Note" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("menuitemradio", { name: "Warning" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("inserts a custom callout with a focused selected title input and validates empty titles", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const trigger = await screen.findByRole("button", {
      name: "Admonition",
    });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", {
        name: "Custom admonition",
      }),
    );

    const input = (await screen.findByRole("textbox", {
      name: "Admonition title",
    })) as HTMLInputElement;
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });
    expect(input.value).toBe("Admonition");
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("Admonition".length);
    expect(
      collectNodes(onChange.mock.calls.at(-1)?.[0], "admonition")[0]?.attrs,
    ).toEqual({ kind: "admonition", title: "Admonition" });

    await user.clear(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent(ADMONITION_TITLE_REQUIRED);
    expect(error).toBeVisible();
    expect(
      collectNodes(onChange.mock.calls.at(-1)?.[0], "admonition")[0]?.attrs,
    ).toEqual({ kind: "admonition", title: "Admonition" });

    await user.type(input, "  Release notes  ");
    await waitFor(() => {
      expect(input).toHaveAttribute("aria-invalid", "false");
      expect(error).not.toBeVisible();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "admonition")[0]?.attrs,
      ).toEqual({ kind: "admonition", title: "Release notes" });
    });
    await user.keyboard("{Enter}");
    expect(input.value).toBe("Release notes");
  });

  it("reflects the active kind and converts callouts without losing their body", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: ADMONITION_CONTENT,
    });

    const trigger = await screen.findByRole("button", {
      name: "Admonition",
    });
    await waitFor(() => {
      expect(trigger).toHaveAttribute("data-kind", "note");
    });
    await user.click(trigger);
    expect(
      await screen.findByRole("menuitemradio", { name: "Note" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("menuitem", { name: "Remove admonition" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("menuitemradio", { name: "Warning" }));

    await waitFor(() => {
      const admonitions = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "admonition",
      );
      expect(admonitions[0]?.attrs).toEqual({ kind: "warning" });
      expect(collectText(admonitions[0])).toBe("Keep this body");
      expect(trigger).toHaveAttribute("data-kind", "warning");
    });
    expect(
      document.querySelector(".admonition.warning .admonition-title")
        ?.textContent,
    ).toBe("Warning");
    expect(
      document.querySelector(".admonition.warning .admonition-body")
        ?.textContent,
    ).toBe("Keep this body");

    await waitFor(() => {
      expect(
        screen.queryByRole("menu", { name: "Admonition" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", {
        name: "Custom admonition",
      }),
    );
    const input = (await screen.findByRole("textbox", {
      name: "Admonition title",
    })) as HTMLInputElement;
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
      const admonitions = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "admonition",
      );
      expect(admonitions[0]?.attrs).toEqual({
        kind: "admonition",
        title: "Admonition",
      });
      expect(collectText(admonitions[0])).toBe("Keep this body");
    });
    await user.clear(input);
    await user.type(input, "Custom title");

    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Danger" }),
    );
    await waitFor(() => {
      const admonitions = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "admonition",
      );
      expect(admonitions[0]?.attrs).toEqual({ kind: "danger" });
      expect(admonitions[0]?.attrs).not.toHaveProperty("title");
      expect(collectText(admonitions[0])).toBe("Keep this body");
    });
    expect(
      document.querySelector(".admonition.danger .admonition-title")
        ?.textContent,
    ).toBe("Danger");
    expect(
      document.querySelector(".admonition-title-input"),
    ).not.toBeInTheDocument();
  });

  it("removes an admonition by unwrapping its body", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: ADMONITION_CONTENT,
    });

    const trigger = await screen.findByRole("button", {
      name: "Admonition",
    });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Remove admonition" }),
    );

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "admonition")).toHaveLength(0);
      expect(collectText(json)).toBe("Keep this bodyAfter");
    });
    expect(document.querySelector(".admonition")).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("removes a sole admonition and leaves its body as the document", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [ADMONITION_CONTENT.content[0]],
      },
    });

    await user.click(await screen.findByRole("button", { name: "Admonition" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Remove admonition" }),
    );

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0] as {
        content?: Array<{ type: string }>;
      };
      expect(json.content?.map((node) => node.type)).toEqual(["paragraph"]);
      expect(collectText(json)).toBe("Keep this body");
    });
    expect(document.querySelector(".admonition")).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("removes an admonition while preserving a nested admonition body", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "admonition",
            attrs: { kind: "note" },
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Outer" }],
              },
              {
                type: "admonition",
                attrs: { kind: "warning" },
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Inner" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    await user.click(await screen.findByRole("button", { name: "Admonition" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Remove admonition" }),
    );

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      const admonitions = collectNodes(json, "admonition");
      expect(admonitions).toHaveLength(1);
      expect(admonitions[0]?.attrs).toEqual({ kind: "warning" });
      expect(collectText(json)).toBe("OuterInner");
    });
    expect(document.querySelector(".admonition.note")).toBeNull();
    expect(document.querySelector(".admonition.warning")).not.toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("renders fixed typed titles and static custom titles in read-only mode", async () => {
    renderEditor(vi.fn(), {
      canEdit: false,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "admonition",
            attrs: { kind: "warning" },
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Careful" }],
              },
            ],
          },
          {
            type: "admonition",
            attrs: { kind: "admonition", title: "Custom title" },
            content: [
              { type: "paragraph", content: [{ type: "text", text: "Body" }] },
            ],
          },
        ],
      },
    });

    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    const warning = document.querySelector(".admonition.warning");
    expect(warning?.querySelector(".admonition-title")?.textContent).toBe(
      "Warning",
    );
    const generic = document.querySelector(
      '.admonition[data-admonition-kind="admonition"]',
    );
    expect(generic?.querySelector(".admonition-title")?.textContent).toBe(
      "Custom title",
    );
    expect(document.querySelector(".admonition-title-input")).toBeNull();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

const CODE_CONTENT = {
  type: "doc",
  content: [
    {
      type: "codeBlock",
      attrs: { language: "python" },
      content: [{ type: "text", text: "print('ok')" }],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "After" }],
    },
  ],
};

describe("EditorSurface code blocks", () => {
  it("mirrors the published chrome and offers a searchable language combobox", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: CODE_CONTENT,
    });

    const trigger = await screen.findByRole("button", {
      name: "Code block language: Python",
    });
    const block = document.querySelector<HTMLElement>(".sd-cb");
    expect(block).not.toBeNull();
    expect(block?.querySelector(".sd-cb-head")).toHaveAttribute(
      "contenteditable",
      "false",
    );
    expect(trigger).toHaveClass("sd-cb-lang");
    expect(trigger.querySelector(".sd-icon")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Copy code" }),
    ).toBeInTheDocument();

    const pre = block?.querySelector("pre");
    expect(pre?.parentElement).toBe(block);
    const code = pre?.querySelector("code");
    expect(code?.textContent).toBe("print('ok')");

    await user.click(trigger);
    const input = await screen.findByRole("combobox", {
      name: "Search languages",
    });
    expect(input).toHaveAttribute("placeholder", "Search languages…");
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });
    expect(screen.getAllByRole("option")).toHaveLength(42);
    const python = screen.getByRole("option", { name: "Python" });
    expect(python).toHaveAttribute("aria-selected", "true");
    expect(python.querySelector(".sd-icon")).not.toBeNull();
    expect(screen.getByRole("option", { name: "Code" })).toHaveAttribute(
      "aria-selected",
      "false",
    );

    await user.type(input, "yml");
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["YAML"]);
    await user.clear(input);
    await user.type(input, "rust");
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["Rust"]);
    await user.keyboard("{ArrowDown}{Enter}");

    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      const blocks = collectNodes(json, "codeBlock");
      expect(blocks[0]?.attrs).toEqual({ language: "rust" });
      expect(blocks[0]?.content?.[0]?.text).toBe("print('ok')");
    });
    expect(
      screen.queryByRole("combobox", { name: "Search languages" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("button", {
        name: "Code block language: Rust",
      }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(
      screen.getByRole("button", { name: "Code block language: Rust" }),
    );
    expect(await screen.findByRole("option", { name: "Rust" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("option", { name: "Code" }));
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      const blocks = collectNodes(json, "codeBlock");
      expect(blocks[0]?.attrs).toBeUndefined();
    });
    expect(
      await screen.findByRole("button", { name: "Code block language: Code" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("supports keyboard navigation, shorthand filtering, and Escape focus restoration", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: CODE_CONTENT,
    });
    const trigger = await screen.findByRole("button", {
      name: "Code block language: Python",
    });
    await user.click(trigger);
    const input = await screen.findByRole("combobox", {
      name: "Search languages",
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });

    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "codeBlock")[0]?.attrs).toEqual({
        language: "javascript",
      });
    });
    expect(
      screen.queryByRole("combobox", { name: "Search languages" }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(
      await screen.findByRole("button", {
        name: "Code block language: JavaScript",
      }),
    );
    const secondInput = await screen.findByRole("combobox", {
      name: "Search languages",
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(secondInput);
    });
    await user.type(secondInput, "c++");
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["C++"]);
    await user.keyboard("{Enter}");
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "codeBlock")[0]?.attrs).toEqual({
        language: "cpp",
      });
    });
    expect(
      screen.queryByRole("combobox", { name: "Search languages" }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(
      await screen.findByRole("button", { name: "Code block language: C++" }),
    );
    await screen.findByRole("combobox", { name: "Search languages" });
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("combobox", { name: "Search languages" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("shows Code for language-less blocks and clears language via the Code option", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "codeBlock",
            content: [{ type: "text", text: "plain" }],
          },
        ],
      },
    });
    const trigger = await screen.findByRole("button", {
      name: "Code block language: Code",
    });
    await user.click(trigger);
    expect(await screen.findByRole("option", { name: "Code" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{Enter}");
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      expect(collectNodes(json, "codeBlock")[0]?.attrs).toBeUndefined();
    });
    expect(
      await screen.findByRole("button", { name: "Code block language: Code" }),
    ).toBeInTheDocument();
  });

  it("copies code and flips the copy icon to the success check", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    try {
      renderEditor(vi.fn(), { initialContent: CODE_CONTENT });
      const copy = await screen.findByRole("button", { name: "Copy code" });
      await user.click(copy);
      expect(writeText).toHaveBeenCalledWith("print('ok')");
      await waitFor(() => {
        expect(copy).toHaveClass("sd-copied");
      });
      expect(copy.querySelector(".sd-icon")).not.toBeNull();
    } finally {
      if (original) {
        Object.defineProperty(navigator, "clipboard", original);
      } else {
        Reflect.deleteProperty(navigator, "clipboard");
      }
    }
  });

  it("toggles a paragraph into a Code block from the toolbar", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();
    const toolbarButton = await screen.findByRole("button", {
      name: "Code block",
    });
    await user.click(toolbarButton);
    await waitFor(() => {
      const json = onChange.mock.calls.at(-1)?.[0];
      const blocks = collectNodes(json, "codeBlock");
      expect(blocks).toHaveLength(1);
      expect(blocks[0]?.attrs).toBeUndefined();
    });
    expect(
      await screen.findByRole("button", { name: "Code block language: Code" }),
    ).toBeInTheDocument();
    expect(collectText(onChange.mock.calls.at(-1)?.[0])).toContain(
      "Review draft",
    );
  });

  it("renders a static language badge and copy button in read-only mode", async () => {
    renderEditor(vi.fn(), { canEdit: false, initialContent: CODE_CONTENT });
    await waitFor(() => {
      expect(document.querySelector(".sd-cb-lang")).not.toBeNull();
    });
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    const badge = document.querySelector(".sd-cb-lang");
    expect(badge?.tagName).toBe("SPAN");
    expect(badge?.textContent).toBe("Python");
    expect(
      screen.queryByRole("button", { name: /Code block language/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copy code" }),
    ).toBeInTheDocument();
  });
});

describe("EditorSurface paragraph formatting", () => {
  async function openParagraphDialog(user: ReturnType<typeof userEvent.setup>) {
    await user.click(
      await screen.findByRole("button", {
        name: "Line and paragraph spacing",
      }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Line Spacing Options…" }),
    );
    return screen.findByRole("dialog", { name: "Paragraph formatting" });
  }

  it("renders the approved toolbar order with Special indent and no standalone dialog button", async () => {
    renderEditor();

    const decrease = await screen.findByRole("button", {
      name: "Decrease paragraph indent",
    });
    const special = screen.getByRole("button", { name: "Special indent" });
    const increase = screen.getByRole("button", {
      name: "Increase paragraph indent",
    });
    const spacing = screen.getByRole("button", {
      name: "Line and paragraph spacing",
    });
    const group = screen.getByRole("group", { name: "Paragraph formatting" });

    expect(
      screen.queryByRole("button", { name: "Paragraph formatting" }),
    ).not.toBeInTheDocument();
    for (const [button, label] of [
      [decrease, "Decrease paragraph indent"],
      [special, "Special indent"],
      [increase, "Increase paragraph indent"],
      [spacing, "Line and paragraph spacing"],
    ] as const) {
      expect(button).toHaveAttribute("title", label);
      expect(button).toHaveTextContent("");
      expect(button.querySelector("svg")).not.toBeNull();
    }
    expect(decrease).toHaveAttribute("aria-pressed", "false");
    expect(increase).toHaveAttribute("aria-pressed", "false");
    expect(special).toHaveClass("special-indent-trigger");
    expect(special).not.toHaveClass("active");
    expect(special.querySelector(".tabler-icon-menu-deep")).not.toBeNull();
    expect(special.querySelector(".tabler-icon-special-indent")).toBeNull();
    expect(special.querySelector(".tabler-icon-pilcrow-left")).toBeNull();
    expect(
      [...special.querySelectorAll("svg path")].map((path) =>
        path.getAttribute("d"),
      ),
    ).toEqual(["M4 6h16", "M7 12h13", "M10 18h10"]);
    expect(special.querySelector("svg")?.innerHTML).not.toBe(
      decrease.querySelector("svg")?.innerHTML,
    );
    expect(special.querySelector("svg")?.innerHTML).not.toBe(
      increase.querySelector("svg")?.innerHTML,
    );
    expect(spacing).not.toHaveAttribute("aria-pressed");
    expect(spacing).toHaveClass("line-spacing-trigger");
    expect(spacing).not.toHaveClass("active");

    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "Decrease paragraph indent",
      "Increase paragraph indent",
      "Special indent",
      "Line and paragraph spacing",
    ]);
    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    const toolGroups = toolbar.querySelectorAll(".tool-group");
    expect(toolGroups[1]?.getAttribute("aria-label")).toBe("Text alignment");
    expect(toolGroups[2]).toBe(group);
  });

  it("keeps page scrolling available and dismisses each toolbar menu on an outside click", async () => {
    const user = userEvent.setup();
    renderEditor();
    const outside = document.createElement("button");
    outside.type = "button";
    outside.textContent = "Outside target";
    const outsideClick = vi.fn();
    outside.addEventListener("click", outsideClick);
    document.body.append(outside);

    try {
      for (const [triggerName, menuName] of [
        ["Heading level", "Heading level"],
        ["Admonition", "Admonition"],
        ["Bullet list styles", "Bullet list styles"],
        ["Numbered list styles", "Numbered list styles"],
        ["Special indent", "Special indent"],
        ["Line and paragraph spacing", "Line and paragraph spacing"],
      ] as const) {
        await user.click(
          await screen.findByRole("button", { name: triggerName }),
        );
        await screen.findByRole("menu", { name: menuName });

        await waitFor(() => {
          expect(document.body).not.toHaveAttribute("data-scroll-locked");
        });
        expect(document.body.style.pointerEvents).not.toBe("none");
        expect(document.body.style.overflow).not.toBe("hidden");
        const scroll = document.querySelector(".editor-scroll");
        expect(scroll).not.toBeNull();
        const wheel = new WheelEvent("wheel", {
          bubbles: true,
          cancelable: true,
          deltaY: 320,
        });
        scroll?.dispatchEvent(wheel);
        expect(wheel.defaultPrevented).toBe(false);

        await user.click(outside);
        await waitFor(() => {
          expect(
            screen.queryByRole("menu", { name: menuName }),
          ).not.toBeInTheDocument();
        });
        expect(document.activeElement).toBe(outside);
      }
      expect(outsideClick).toHaveBeenCalledTimes(6);

      await user.click(screen.getByRole("button", { name: "Special indent" }));
      await screen.findByRole("menu", { name: "Special indent" });
      await user.keyboard("{Escape}");
      await waitFor(() => {
        expect(
          screen.queryByRole("menu", { name: "Special indent" }),
        ).not.toBeInTheDocument();
        expect(document.activeElement).toBe(document.querySelector(".tiptap"));
      });
    } finally {
      outside.remove();
    }
  });

  it("applies Special indent None/First Line/Hanging from the quick menu with magnitude preservation and defaults", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textIndent: 0.75 },
            content: [{ type: "text", text: "Special" }],
          },
        ],
      },
    });
    const trigger = await screen.findByRole("button", {
      name: "Special indent",
    });
    const attrs = () =>
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs;
    const openMenu = async () => {
      await user.click(trigger);
      return screen.findByRole("menu", { name: "Special indent" });
    };

    expect(trigger).toHaveAttribute("title", "Special indent");
    expect(trigger).toHaveClass("active");
    let menu = await openMenu();
    expect(
      within(menu)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["None", "First Line", "Hanging"]);
    expect(
      within(menu).getByRole("menuitemradio", { name: "First Line" }),
    ).toHaveAttribute("aria-checked", "true");

    await user.click(
      within(menu).getByRole("menuitemradio", { name: "Hanging" }),
    );
    await waitFor(() => {
      expect(attrs()).toEqual({ textIndent: -0.75 });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-text-indent-h0p75",
      );
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    menu = await openMenu();
    expect(
      within(menu).getByRole("menuitemradio", { name: "Hanging" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.click(within(menu).getByRole("menuitemradio", { name: "None" }));
    await waitFor(() => {
      expect(attrs()).toBeUndefined();
      expect(document.querySelector(".tiptap p")?.className).toBe("");
      expect(trigger).not.toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    menu = await openMenu();
    expect(
      within(menu).getByRole("menuitemradio", { name: "None" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "First Line" }),
    );
    await waitFor(() => {
      expect(attrs()).toEqual({ textIndent: 0.5 });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-text-indent-0p5",
      );
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    menu = await openMenu();
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "Hanging" }),
    );
    await waitFor(() => {
      expect(attrs()).toEqual({ textIndent: -0.5 });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-text-indent-h0p5",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("applies Special indent per selected block and shows mixed selections as inactive", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textIndent: 0.75 },
            content: [{ type: "text", text: "Positive" }],
          },
          {
            type: "paragraph",
            attrs: { textIndent: -1.25 },
            content: [{ type: "text", text: "Negative" }],
          },
          {
            type: "paragraph",
            attrs: { textIndent: 0.3 },
            content: [{ type: "text", text: "Invalid" }],
          },
        ],
      },
    });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}a{/Control}");
    const trigger = await screen.findByRole("button", {
      name: "Special indent",
    });
    const indents = () =>
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph").map(
        (node) => node.attrs ?? {},
      );
    expect(trigger).not.toHaveClass("active");

    await user.click(trigger);
    let menu = await screen.findByRole("menu", { name: "Special indent" });
    for (const name of ["None", "First Line", "Hanging"]) {
      expect(within(menu).getByRole("menuitemradio", { name })).toHaveAttribute(
        "aria-checked",
        "false",
      );
    }
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "First Line" }),
    );
    await waitFor(() => {
      expect(indents()).toEqual([
        { textIndent: 0.75 },
        { textIndent: 1.25 },
        { textIndent: 0.5 },
      ]);
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    menu = await screen.findByRole("menu", { name: "Special indent" });
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "Hanging" }),
    );
    await waitFor(() => {
      expect(indents()).toEqual([
        { textIndent: -0.75 },
        { textIndent: -1.25 },
        { textIndent: -0.5 },
      ]);
      expect(
        Array.from(document.querySelectorAll(".tiptap p")).map(
          (element) => element.className,
        ),
      ).toEqual([
        "sd-text-indent-h0p75",
        "sd-text-indent-h1p25",
        "sd-text-indent-h0p5",
      ]);
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => {
      expect(indents()).toEqual([
        { textIndent: 0.75 },
        { textIndent: 1.25 },
        { textIndent: 0.5 },
      ]);
    });
  });

  it("steps and clamps paragraph indentation without changing alignment", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "center" },
            content: [{ type: "text", text: "Indented" }],
          },
        ],
      },
    });
    const increase = await screen.findByRole("button", {
      name: "Increase paragraph indent",
    });
    const decrease = screen.getByRole("button", {
      name: "Decrease paragraph indent",
    });
    const paragraph = () => document.querySelector(".tiptap p");

    await user.click(increase);
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 0.5,
      });
      expect(paragraph()).toHaveClass("sd-align-center", "sd-indent-start-0p5");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
      });
      expect(paragraph()).not.toHaveClass("sd-indent-start-0p5");
    });

    for (let index = 0; index < 12; index += 1) {
      await user.click(increase);
    }
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 6,
      });
      expect(paragraph()).toHaveClass("sd-indent-start-6");
    });

    await user.click(increase);
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 6,
      });
    });

    for (let index = 0; index < 12; index += 1) {
      await user.click(decrease);
    }
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
      });
      expect(paragraph()).not.toHaveClass("sd-indent-start-6");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
    await user.click(decrease);
    expect(
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
    ).toEqual({
      textAlign: "center",
    });

    await user.click(increase);
    await user.click(increase);
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 1,
      });
    });
    await user.click(decrease);
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 0.5,
      });
    });
  });

  it("offers the line-spacing menu, applies presets/theme default, and returns focus", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();
    const trigger = await screen.findByRole("button", {
      name: "Line and paragraph spacing",
    });

    await user.click(trigger);
    const menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    expect(
      within(menu)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Theme default", "1", "1.15", "1.5", "2", "2.5", "3"]);
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual([
      "Add Space Before Paragraph",
      "Add Space After Paragraph",
      "Line Spacing Options…",
    ]);
    expect(
      within(menu).getByRole("menuitemradio", { name: "Theme default" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      within(menu).getByRole("menuitemradio", { name: "1.15" }),
    ).toHaveAttribute("aria-checked", "false");

    await user.click(within(menu).getByRole("menuitemradio", { name: "1.15" }));
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        lineHeight: 1.15,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-line-height-1p15",
      );
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    const reopened = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    expect(
      within(reopened).getByRole("menuitemradio", { name: "1.15" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      within(reopened).getByRole("menuitemradio", { name: "Theme default" }),
    ).toHaveAttribute("aria-checked", "false");
    await user.click(
      within(reopened).getByRole("menuitemradio", { name: "Theme default" }),
    );
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toBeUndefined();
      expect(document.querySelector(".tiptap p")?.className).toBe("");
      expect(trigger).not.toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("clears all three line-spacing attributes when choosing a preset or Theme default", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { lineHeightExact: 2.25 },
            content: [{ type: "text", text: "Exact lines" }],
          },
        ],
      },
    });
    const trigger = await screen.findByRole("button", {
      name: "Line and paragraph spacing",
    });
    const attrs = () =>
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs;
    expect(trigger).toHaveClass("active");

    await user.click(trigger);
    let menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    expect(
      within(menu)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-checked")),
    ).toEqual(["false", "false", "false", "false", "false", "false", "false"]);
    await user.click(within(menu).getByRole("menuitemradio", { name: "1.5" }));
    await waitFor(() => {
      expect(attrs()).toEqual({ lineHeight: 1.5 });
      expect(document.querySelector(".tiptap p")?.className).toBe(
        "sd-line-height-1p5",
      );
      expect(trigger).toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => {
      expect(attrs()).toEqual({ lineHeightExact: 2.25 });
      expect(document.querySelector(".tiptap p")?.className).toBe(
        "sd-line-height-exact-2p25",
      );
      expect(trigger).toHaveClass("active");
    });

    await user.click(trigger);
    menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "Theme default" }),
    );
    await waitFor(() => {
      expect(attrs()).toBeUndefined();
      expect(document.querySelector(".tiptap p")?.className).toBe("");
      expect(trigger).not.toHaveClass("active");
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("toggles Add/Remove Space Before and After labels and values", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "right", textIndent: 0.5 },
            content: [{ type: "text", text: "Spaced" }],
          },
        ],
      },
    });
    const trigger = await screen.findByRole("button", {
      name: "Line and paragraph spacing",
    });
    const menuLabels = () => [
      ...screen
        .getAllByRole("menuitem")
        .map((item) => item.getAttribute("aria-label")),
    ];
    const paragraphAttrs = () =>
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs;

    await user.click(trigger);
    expect(menuLabels()).toEqual([
      "Add Space Before Paragraph",
      "Add Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Add Space Before Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphAttrs()).toEqual({
        textAlign: "right",
        textIndent: 0.5,
        spaceBefore: 1,
      });
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    expect(menuLabels()).toEqual([
      "Remove Space Before Paragraph",
      "Add Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Add Space After Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphAttrs()).toEqual({
        textAlign: "right",
        textIndent: 0.5,
        spaceBefore: 1,
        spaceAfter: 1,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-space-before-1",
        "sd-space-after-1",
        "sd-align-right",
        "sd-text-indent-0p5",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    expect(menuLabels()).toEqual([
      "Remove Space Before Paragraph",
      "Remove Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Remove Space Before Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphAttrs()).toEqual({
        textAlign: "right",
        textIndent: 0.5,
        spaceBefore: 0,
        spaceAfter: 1,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-space-before-0",
        "sd-space-after-1",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    expect(menuLabels()).toEqual([
      "Add Space Before Paragraph",
      "Remove Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Remove Space After Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphAttrs()).toEqual({
        textAlign: "right",
        textIndent: 0.5,
        spaceBefore: 0,
        spaceAfter: 0,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-space-before-0",
        "sd-space-after-0",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    expect(menuLabels()).toEqual([
      "Add Space Before Paragraph",
      "Add Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  it("normalizes mixed spacing selections to Add, then Remove, across all selected blocks", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { spaceBefore: 1, spaceAfter: 0 },
            content: [{ type: "text", text: "First spaced" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Second spaced" }],
          },
        ],
      },
    });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}a{/Control}");
    const trigger = await screen.findByRole("button", {
      name: "Line and paragraph spacing",
    });
    const paragraphs = () =>
      collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph");

    await user.click(trigger);
    let menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual([
      "Add Space Before Paragraph",
      "Add Space After Paragraph",
      "Line Spacing Options…",
    ]);
    await user.click(
      within(menu).getByRole("menuitem", {
        name: "Add Space Before Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphs().map((node) => node.attrs)).toEqual([
        { spaceBefore: 1, spaceAfter: 0 },
        { spaceBefore: 1 },
      ]);
      expect(
        screen.queryByRole("menu", { name: "Line and paragraph spacing" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.getAttribute("aria-label")),
    ).toContain("Remove Space Before Paragraph");
    await user.click(
      within(menu).getByRole("menuitem", {
        name: "Add Space After Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphs().map((node) => node.attrs)).toEqual([
        { spaceBefore: 1, spaceAfter: 1 },
        { spaceBefore: 1, spaceAfter: 1 },
      ]);
      expect(
        screen.queryByRole("menu", { name: "Line and paragraph spacing" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    await user.click(
      within(menu).getByRole("menuitem", {
        name: "Remove Space Before Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphs().map((node) => node.attrs)).toEqual([
        { spaceBefore: 0, spaceAfter: 1 },
        { spaceBefore: 0, spaceAfter: 1 },
      ]);
      expect(
        screen.queryByRole("menu", { name: "Line and paragraph spacing" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    menu = await screen.findByRole("menu", {
      name: "Line and paragraph spacing",
    });
    await user.click(
      within(menu).getByRole("menuitem", {
        name: "Remove Space After Paragraph",
      }),
    );
    await waitFor(() => {
      expect(paragraphs().map((node) => node.attrs)).toEqual([
        { spaceBefore: 0, spaceAfter: 0 },
        { spaceBefore: 0, spaceAfter: 0 },
      ]);
      expect(
        screen.queryByRole("menu", { name: "Line and paragraph spacing" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("opens the Paragraph formatting dialog with defaults and applies all edited fields", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "center" },
            content: [{ type: "text", text: "Dialog paragraph" }],
          },
        ],
      },
    });
    const dialog = await openParagraphDialog(user);
    expect(
      within(dialog).getByRole("heading", { name: "Indentation" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("heading", { name: "Spacing" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Center align" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("group", { name: "Text alignment" }),
    ).not.toBeInTheDocument();

    const beforeText = within(dialog).getByLabelText("Before text");
    const afterText = within(dialog).getByLabelText("After text");
    const special = within(dialog).getByLabelText("Special");
    const by = within(dialog).getByLabelText("By");
    const spaceBefore = within(dialog).getByLabelText("Before");
    const spaceAfter = within(dialog).getByLabelText("After");
    const lineSpacing = within(dialog).getByLabelText("Line spacing");
    const lineAt = within(dialog).getByLabelText("At");
    expect(beforeText).toHaveValue("0");
    expect(afterText).toHaveValue("0");
    expect(special).toHaveValue("none");
    expect(by).toHaveValue("");
    expect(by).toBeDisabled();
    expect(spaceBefore).toHaveValue("");
    expect(spaceBefore).toHaveAttribute("placeholder", "Theme default");
    expect(spaceAfter).toHaveValue("");
    expect(spaceAfter).toHaveAttribute("placeholder", "Theme default");
    expect(lineSpacing).toHaveValue("theme");
    expect(
      within(lineSpacing)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Theme default",
      "Single",
      "1.5 lines",
      "Double",
      "At least",
      "Exactly",
      "Multiple",
    ]);
    expect(lineAt).toHaveValue("");
    expect(lineAt).toBeDisabled();
    await waitFor(() => {
      expect(document.activeElement).toBe(beforeText);
    });

    await user.clear(beforeText);
    await user.type(beforeText, "1.5");
    await user.clear(afterText);
    await user.type(afterText, "2");
    await user.selectOptions(special, "first");
    await waitFor(() => {
      expect(by).toBeEnabled();
      expect(by).toHaveValue("0.5");
      expect(beforeText).toHaveValue("1.5");
    });
    await user.clear(by);
    await user.type(by, "0.75");
    await user.type(spaceBefore, "1.25");
    await user.type(spaceAfter, "0");
    await user.selectOptions(lineSpacing, "double");
    await waitFor(() => {
      expect(lineAt).toHaveValue("2");
      expect(lineAt).toBeDisabled();
    });
    await user.click(within(dialog).getByRole("button", { name: "OK" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        indentStart: 1.5,
        indentEnd: 2,
        textIndent: 0.75,
        spaceBefore: 1.25,
        spaceAfter: 0,
        lineHeight: 2,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-align-center",
        "sd-indent-start-1p5",
        "sd-indent-end-2",
        "sd-text-indent-0p75",
        "sd-space-before-1p25",
        "sd-space-after-0",
        "sd-line-height-2",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("uses stable hint slots that switch to exact validation alerts without layout changes", async () => {
    const user = userEvent.setup();
    renderEditor();
    const dialog = await openParagraphDialog(user);

    expect(dialog).toHaveClass("paragraph-dialog");
    expect(dialog.querySelectorAll(".paragraph-dialog-section")).toHaveLength(
      2,
    );
    const fields = [
      ...dialog.querySelectorAll(".paragraph-dialog-field"),
    ] as HTMLElement[];
    expect(fields).toHaveLength(8);
    for (const field of fields) {
      const message = field.querySelector(".paragraph-dialog-message");
      expect(message).not.toBeNull();
      expect(message).not.toHaveAttribute("role");
    }
    expect(within(dialog).getAllByText("0–6 rem · 0.25 steps")).toHaveLength(2);
    expect(within(dialog).getAllByText("0.25–4 rem · 0.25 steps")).toHaveLength(
      1,
    );
    expect(
      within(dialog).getAllByText("0–4 rem · 0.25 steps · blank = theme"),
    ).toHaveLength(2);
    expect(
      within(dialog).getByText("None, first line, or hanging"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Theme default, preset, or custom"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Available for custom line spacing"),
    ).toBeInTheDocument();

    const beforeText = within(dialog).getByLabelText("Before text");
    const beforeMessageId = beforeText.getAttribute("aria-describedby");
    expect(beforeMessageId).toBe("paragraph-before-text-message");
    const beforeMessage = document.getElementById(beforeMessageId as string);
    expect(beforeMessage).not.toBeNull();
    expect(beforeMessage).toHaveClass("paragraph-dialog-message", "field-hint");
    expect(beforeMessage).toHaveTextContent("0–6 rem · 0.25 steps");

    await user.clear(beforeText);
    await user.type(beforeText, "0.3");
    await waitFor(() => {
      expect(document.getElementById(beforeMessageId as string)).toBe(
        beforeMessage,
      );
      expect(beforeMessage).toHaveClass(
        "paragraph-dialog-message",
        "field-error",
      );
      expect(beforeMessage).toHaveAttribute("role", "alert");
      expect(beforeMessage).toHaveTextContent(
        "Enter a value from 0 to 6 rem in 0.25 rem steps.",
      );
    });
    expect(within(dialog).getAllByRole("alert")).toHaveLength(1);

    await user.clear(beforeText);
    await user.type(beforeText, "1");
    await waitFor(() => {
      expect(beforeMessage).toHaveClass(
        "paragraph-dialog-message",
        "field-hint",
      );
      expect(beforeMessage).not.toHaveAttribute("role");
      expect(beforeMessage).toHaveTextContent("0–6 rem · 0.25 steps");
    });
    expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();

    const lineSpacing = within(dialog).getByLabelText("Line spacing");
    const lineAt = within(dialog).getByLabelText("At");
    const lineAtMessage = document.getElementById(
      lineAt.getAttribute("aria-describedby") as string,
    );
    expect(lineAtMessage).toHaveTextContent(
      "Available for custom line spacing",
    );
    await user.selectOptions(lineSpacing, "multiple");
    await waitFor(() => {
      expect(lineAtMessage).toHaveTextContent("1–3 · 0.05 steps");
    });
    await user.selectOptions(lineSpacing, "exact");
    await waitFor(() => {
      expect(lineAtMessage).toHaveTextContent("0.25–4 rem · 0.25 steps");
    });
  });

  it("switches Word-style line-spacing modes with At defaults, preservation, validation, and clearing", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "center", lineHeightAtLeast: 1.75 },
            content: [{ type: "text", text: "Modes" }],
          },
        ],
      },
    });
    const dialog = await openParagraphDialog(user);
    const lineSpacing = within(dialog).getByLabelText("Line spacing");
    const lineAt = within(dialog).getByLabelText("At");
    const ok = within(dialog).getByRole("button", { name: "OK" });
    expect(lineSpacing).toHaveValue("atLeast");
    expect(lineAt).toBeEnabled();
    expect(lineAt).toHaveValue("1.75");

    await user.selectOptions(lineSpacing, "single");
    await waitFor(() => {
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("1");
    });
    await user.selectOptions(lineSpacing, "1.5");
    await waitFor(() => {
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("1.5");
    });
    await user.selectOptions(lineSpacing, "double");
    await waitFor(() => {
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("2");
    });
    await user.selectOptions(lineSpacing, "theme");
    await waitFor(() => {
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("");
    });

    await user.selectOptions(lineSpacing, "atLeast");
    await waitFor(() => {
      expect(lineAt).toBeEnabled();
      expect(lineAt).toHaveValue("1.5");
    });
    await user.clear(lineAt);
    await user.type(lineAt, "2.25");
    await user.selectOptions(lineSpacing, "exact");
    await waitFor(() => {
      expect(lineAt).toBeEnabled();
      expect(lineAt).toHaveValue("2.25");
    });
    await user.clear(lineAt);
    await user.type(lineAt, "1.75");
    await user.selectOptions(lineSpacing, "multiple");
    await waitFor(() => {
      expect(lineAt).toBeEnabled();
      expect(lineAt).toHaveValue("1");
    });
    await user.clear(lineAt);
    await user.type(lineAt, "1.35");
    await user.selectOptions(lineSpacing, "double");
    await waitFor(() => {
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("2");
    });
    await user.selectOptions(lineSpacing, "multiple");
    await waitFor(() => {
      expect(lineAt).toBeEnabled();
      expect(lineAt).toHaveValue("1");
    });

    await user.selectOptions(lineSpacing, "atLeast");
    await user.clear(lineAt);
    await user.type(lineAt, "0");
    await waitFor(() => {
      expect(lineAt).toHaveAttribute("aria-invalid", "true");
      expect(
        lineAt
          .closest(".paragraph-dialog-field")
          ?.querySelector('[role="alert"]')?.textContent,
      ).toBe("Enter a value from 0.25 to 4 rem in 0.25 rem steps.");
      expect(ok).toBeDisabled();
    });
    await user.clear(lineAt);
    await user.type(lineAt, "4.25");
    await waitFor(() => {
      expect(lineAt).toHaveAttribute("aria-invalid", "true");
      expect(ok).toBeDisabled();
    });
    await user.clear(lineAt);
    await user.type(lineAt, "1.25");
    await waitFor(() => {
      expect(lineAt).toHaveAttribute("aria-invalid", "false");
      expect(ok).toBeEnabled();
    });
    await user.selectOptions(lineSpacing, "exact");
    await waitFor(() => {
      expect(lineAt).toHaveValue("1.25");
    });
    await user.click(ok);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
        lineHeightExact: 1.25,
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-align-center",
        "sd-line-height-exact-1p25",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("handles mixed selections by applying only the fields the user edits", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: {
              textAlign: "center",
              indentStart: 1,
              indentEnd: 2,
              textIndent: 0.5,
              spaceBefore: 0,
              spaceAfter: 1,
              lineHeight: 1.5,
            },
            content: [{ type: "text", text: "First mixed" }],
          },
          {
            type: "paragraph",
            attrs: {
              textAlign: "right",
              indentStart: 2,
              indentEnd: 0.5,
              textIndent: -0.5,
              spaceBefore: 1,
              spaceAfter: 0,
              lineHeight: 2.5,
            },
            content: [{ type: "text", text: "Second mixed" }],
          },
        ],
      },
    });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}a{/Control}");
    const dialog = await openParagraphDialog(user);
    const beforeText = within(dialog).getByLabelText("Before text");
    const afterText = within(dialog).getByLabelText("After text");
    const special = within(dialog).getByLabelText("Special");
    const by = within(dialog).getByLabelText("By");
    const spaceBefore = within(dialog).getByLabelText("Before");
    const spaceAfter = within(dialog).getByLabelText("After");
    const lineSpacing = within(dialog).getByLabelText("Line spacing");
    const lineAt = within(dialog).getByLabelText("At");

    for (const [input, label] of [
      [beforeText, "Before text"],
      [afterText, "After text"],
      [spaceBefore, "Before"],
      [spaceAfter, "After"],
    ] as const) {
      expect(input, label).toHaveValue("");
      expect(input, label).toHaveAttribute("placeholder", "Mixed");
    }
    expect(special).toHaveValue("mixed");
    expect(
      within(special).getByRole("option", { name: "Mixed" }),
    ).toBeInTheDocument();
    expect(by).toBeDisabled();
    expect(by).toHaveAttribute("placeholder", "Mixed");
    expect(lineSpacing).toHaveValue("mixed");
    expect(
      within(lineSpacing).getByRole("option", { name: "Mixed" }),
    ).toBeInTheDocument();
    expect(lineAt).toHaveValue("");
    expect(lineAt).toBeDisabled();
    expect(lineAt).toHaveAttribute("placeholder", "Mixed");

    await user.type(spaceBefore, "0.75");
    await user.selectOptions(lineSpacing, "double");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      const paragraphs = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "paragraph",
      );
      expect(paragraphs[0]?.attrs).toEqual({
        textAlign: "center",
        indentStart: 1,
        indentEnd: 2,
        textIndent: 0.5,
        spaceBefore: 0.75,
        spaceAfter: 1,
        lineHeight: 2,
      });
      expect(paragraphs[1]?.attrs).toEqual({
        textAlign: "right",
        indentStart: 2,
        indentEnd: 0.5,
        textIndent: -0.5,
        spaceBefore: 0.75,
        spaceAfter: 0,
        lineHeight: 2,
      });
    });
  });

  it("keeps mixed line-spacing magnitudes untouched and applies shared At edits", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { lineHeightAtLeast: 1.25, spaceBefore: 0.5 },
            content: [{ type: "text", text: "First magnitude" }],
          },
          {
            type: "paragraph",
            attrs: { lineHeightAtLeast: 1.75 },
            content: [{ type: "text", text: "Second magnitude" }],
          },
        ],
      },
    });
    const editorEl = document.querySelector<HTMLElement>(".tiptap");
    editorEl?.focus();
    await user.keyboard("{Control>}a{/Control}");

    let dialog = await openParagraphDialog(user);
    expect(within(dialog).getByLabelText("Line spacing")).toHaveValue(
      "atLeast",
    );
    let lineAt = within(dialog).getByLabelText("At");
    expect(lineAt).toBeEnabled();
    expect(lineAt).toHaveValue("");
    expect(lineAt).toHaveAttribute("placeholder", "Mixed");
    const before = within(dialog).getByLabelText("Before");
    await user.clear(before);
    await user.type(before, "1");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      const paragraphs = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "paragraph",
      );
      expect(paragraphs[0]?.attrs).toEqual({
        spaceBefore: 1,
        lineHeightAtLeast: 1.25,
      });
      expect(paragraphs[1]?.attrs).toEqual({
        spaceBefore: 1,
        lineHeightAtLeast: 1.75,
      });
    });

    dialog = await openParagraphDialog(user);
    lineAt = within(dialog).getByLabelText("At");
    expect(lineAt).toHaveValue("");
    await user.type(lineAt, "2");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      const paragraphs = collectNodes(
        onChange.mock.calls.at(-1)?.[0],
        "paragraph",
      );
      expect(paragraphs[0]?.attrs).toEqual({
        spaceBefore: 1,
        lineHeightAtLeast: 2,
      });
      expect(paragraphs[1]?.attrs).toEqual({
        spaceBefore: 1,
        lineHeightAtLeast: 2,
      });
    });
  });

  it("shows conflicting line-spacing attrs as Mixed, preserves them, and resolves on mode choice", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { lineHeight: 1.5, lineHeightAtLeast: 1.25 },
            content: [{ type: "text", text: "Conflicting" }],
          },
        ],
      },
    });

    let dialog = await openParagraphDialog(user);
    let lineSpacing = within(dialog).getByLabelText("Line spacing");
    let lineAt = within(dialog).getByLabelText("At");
    expect(lineSpacing).toHaveValue("mixed");
    expect(
      within(lineSpacing).getByRole("option", { name: "Mixed" }),
    ).toBeInTheDocument();
    expect(lineAt).toBeDisabled();
    expect(lineAt).toHaveValue("");
    expect(lineAt).toHaveAttribute("placeholder", "Mixed");

    const afterText = within(dialog).getByLabelText("After text");
    await user.clear(afterText);
    await user.type(afterText, "0.5");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        indentEnd: 0.5,
        lineHeight: 1.5,
        lineHeightAtLeast: 1.25,
      });
    });

    dialog = await openParagraphDialog(user);
    lineSpacing = within(dialog).getByLabelText("Line spacing");
    await user.selectOptions(lineSpacing, "double");
    await waitFor(() => {
      lineAt = within(dialog).getByLabelText("At");
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("2");
    });
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        indentEnd: 0.5,
        lineHeight: 2,
      });
    });
  });

  it("defaults Special By to 0.5rem, leaves Before text untouched, and clears special on None", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();
    const openDialog = async () => openParagraphDialog(user);

    let dialog = await openDialog();
    const beforeText = within(dialog).getByLabelText("Before text");
    const special = within(dialog).getByLabelText("Special");
    const by = within(dialog).getByLabelText("By");
    await user.clear(beforeText);
    await user.type(beforeText, "1.25");
    await user.selectOptions(special, "first");
    await waitFor(() => {
      expect(by).toBeEnabled();
      expect(by).toHaveValue("0.5");
      expect(beforeText).toHaveValue("1.25");
    });
    await user.selectOptions(special, "hanging");
    await waitFor(() => {
      expect(by).toHaveValue("0.5");
    });
    await user.clear(by);
    await user.type(by, "1.5");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        indentStart: 1.25,
        textIndent: -1.5,
      });
    });

    dialog = await openDialog();
    await user.selectOptions(within(dialog).getByLabelText("Special"), "none");
    await waitFor(() => {
      expect(within(dialog).getByLabelText("By")).toBeDisabled();
    });
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        indentStart: 1.25,
      });
      expect(document.querySelector(".tiptap p")).not.toHaveClass(
        "sd-text-indent-h1p5",
      );
    });
  });

  it("validates dialog fields inline and treats blank spacing as theme default while keeping explicit 0", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: {
              spaceBefore: 0.5,
              spaceAfter: 0.75,
              lineHeight: 1.5,
            },
            content: [{ type: "text", text: "Validated" }],
          },
        ],
      },
    });
    const dialog = await openParagraphDialog(user);
    const beforeText = within(dialog).getByLabelText("Before text");
    const afterText = within(dialog).getByLabelText("After text");
    const special = within(dialog).getByLabelText("Special");
    const by = within(dialog).getByLabelText("By");
    const spaceBefore = within(dialog).getByLabelText("Before");
    const spaceAfter = within(dialog).getByLabelText("After");
    const lineSpacing = within(dialog).getByLabelText("Line spacing");
    const lineAt = within(dialog).getByLabelText("At");
    const ok = within(dialog).getByRole("button", { name: "OK" });
    const expectError = async (
      input: HTMLElement,
      value: string,
      message: string,
      replace: boolean,
    ) => {
      if (replace) await user.clear(input);
      await user.type(input, value);
      await waitFor(() => {
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(
          input
            .closest(".paragraph-dialog-field")
            ?.querySelector('[role="alert"]')?.textContent,
        ).toBe(message);
        expect(ok).toBeDisabled();
      });
    };
    const expectValid = async (input: HTMLElement) => {
      await waitFor(() => {
        expect(input).toHaveAttribute("aria-invalid", "false");
        expect(ok).toBeEnabled();
      });
    };

    await expectError(
      beforeText,
      "0.3",
      "Enter a value from 0 to 6 rem in 0.25 rem steps.",
      true,
    );
    await user.clear(beforeText);
    await user.type(beforeText, "6.5");
    await waitFor(() => {
      expect(beforeText).toHaveAttribute("aria-invalid", "true");
    });
    await user.clear(beforeText);
    await user.type(beforeText, "1.5");
    await expectValid(beforeText);

    await expectError(
      afterText,
      "-0.25",
      "Enter a value from 0 to 6 rem in 0.25 rem steps.",
      true,
    );
    await user.clear(afterText);
    await user.type(afterText, "2");
    await expectValid(afterText);

    await user.selectOptions(special, "first");
    await user.clear(by);
    await expectError(
      by,
      "0",
      "Enter a value from 0.25 to 4 rem in 0.25 rem steps.",
      false,
    );
    await user.clear(by);
    await user.type(by, "1");
    await expectValid(by);

    await expectError(
      spaceBefore,
      "-0.25",
      "Enter a value from 0 to 4 rem in 0.25 rem steps.",
      true,
    );
    await user.clear(spaceBefore);
    await user.type(spaceBefore, "0.3");
    await waitFor(() => {
      expect(spaceBefore).toHaveAttribute("aria-invalid", "true");
    });
    await user.clear(spaceBefore);
    await user.type(spaceBefore, "0.5");
    await expectValid(spaceBefore);

    await expectError(
      spaceAfter,
      "4.25",
      "Enter a value from 0 to 4 rem in 0.25 rem steps.",
      true,
    );
    await user.clear(spaceAfter);
    await user.type(spaceAfter, "0");
    await expectValid(spaceAfter);

    await user.selectOptions(lineSpacing, "multiple");
    await waitFor(() => {
      expect(lineAt).toBeEnabled();
      expect(lineAt).toHaveValue("1");
    });
    await expectError(
      lineAt,
      "13",
      "Enter a value from 1 to 3 in 0.05 steps.",
      true,
    );
    await user.clear(lineAt);
    await user.type(lineAt, "1.15");
    await expectValid(lineAt);

    // Blank spacing clears explicit values back to theme default; 0 stays 0.
    await user.clear(spaceBefore);
    await user.clear(spaceAfter);
    await user.type(spaceAfter, "0");
    await user.selectOptions(lineSpacing, "theme");
    await waitFor(() => {
      expect(spaceBefore).toHaveValue("");
      expect(spaceAfter).toHaveValue("0");
      expect(lineAt).toBeDisabled();
      expect(lineAt).toHaveValue("");
      expect(ok).toBeEnabled();
    });
    await user.click(ok);
    await waitFor(() => {
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        indentStart: 1.5,
        indentEnd: 2,
        textIndent: 1,
        spaceAfter: 0,
      });
    });
  });

  it("resets formatting without touching alignment and cancels with Cancel or Escape restoring focus", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: {
              textAlign: "center",
              indentStart: 1,
              indentEnd: 2,
              textIndent: 0.5,
              spaceBefore: 1,
              spaceAfter: 0.5,
              lineHeight: 1.5,
            },
            content: [{ type: "text", text: "Reset target" }],
          },
        ],
      },
    });
    let dialog = await openParagraphDialog(user);
    const beforeText = within(dialog).getByLabelText("Before text");
    expect(beforeText).toHaveValue("1");
    expect(within(dialog).getByLabelText("After text")).toHaveValue("2");
    expect(within(dialog).getByLabelText("Special")).toHaveValue("first");
    expect(within(dialog).getByLabelText("By")).toHaveValue("0.5");
    expect(within(dialog).getByLabelText("Before")).toHaveValue("1");
    expect(within(dialog).getByLabelText("After")).toHaveValue("0.5");
    expect(within(dialog).getByLabelText("Line spacing")).toHaveValue("1.5");
    expect(within(dialog).getByLabelText("At")).toHaveValue("1.5");
    expect(within(dialog).getByLabelText("At")).toBeDisabled();

    await user.clear(beforeText);
    await user.type(beforeText, "3");
    await user.click(within(dialog).getByRole("button", { name: "Reset" }));
    await waitFor(() => {
      expect(within(dialog).getByLabelText("Before text")).toHaveValue("0");
      expect(within(dialog).getByLabelText("After text")).toHaveValue("0");
      expect(within(dialog).getByLabelText("Special")).toHaveValue("none");
      expect(within(dialog).getByLabelText("By")).toBeDisabled();
      expect(within(dialog).getByLabelText("Before")).toHaveValue("");
      expect(within(dialog).getByLabelText("After")).toHaveValue("");
      expect(within(dialog).getByLabelText("Line spacing")).toHaveValue(
        "theme",
      );
      expect(within(dialog).getByLabelText("At")).toHaveValue("");
      expect(within(dialog).getByLabelText("At")).toBeDisabled();
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
    expect(document.querySelector(".tiptap p")).toHaveClass(
      "sd-align-center",
      "sd-indent-start-1",
      "sd-space-after-0p5",
    );

    dialog = await openParagraphDialog(user);
    const escapeBeforeText = within(dialog).getByLabelText(/Before text/);
    await user.clear(escapeBeforeText);
    await user.type(escapeBeforeText, "4");
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    dialog = await openParagraphDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Reset" }));
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "paragraph")[0]?.attrs,
      ).toEqual({
        textAlign: "center",
      });
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-align-center",
      );
      expect(document.querySelector(".tiptap p")?.className).toBe(
        "sd-align-center",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("opens Line Spacing Options from the menu, restores focus on close, and keeps headings' level", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor(vi.fn(), {
      initialContent: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2, textAlign: "right", textIndent: 1 },
            content: [{ type: "text", text: "Heading format" }],
          },
        ],
      },
    });
    const trigger = await screen.findByRole("button", {
      name: "Line and paragraph spacing",
    });
    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Line Spacing Options…" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Paragraph formatting",
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        within(dialog).getByLabelText("Before text"),
      );
    });
    expect(within(dialog).getByLabelText("Before text")).toHaveValue("0");
    expect(within(dialog).getByLabelText("Special")).toHaveValue("first");
    expect(within(dialog).getByLabelText("By")).toHaveValue("1");
    const by = within(dialog).getByLabelText(/By/);
    await user.clear(by);
    await user.type(by, "2.5");
    await user.click(within(dialog).getByRole("button", { name: "OK" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        collectNodes(onChange.mock.calls.at(-1)?.[0], "heading")[0]?.attrs,
      ).toEqual({
        level: 2,
        textAlign: "right",
        textIndent: 2.5,
      });
      expect(document.querySelector(".tiptap h2")).toHaveClass(
        "sd-align-right",
        "sd-text-indent-2p5",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(trigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Line Spacing Options…" }),
    );
    const secondDialog = await screen.findByRole("dialog", {
      name: "Paragraph formatting",
    });
    await user.click(
      within(secondDialog).getByRole("button", { name: "Cancel" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("hides formatting controls in read-only mode while rendering static classes", async () => {
    renderEditor(vi.fn(), {
      canEdit: false,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: {
              textAlign: "center",
              indentStart: 1,
              spaceAfter: 0,
              lineHeight: 1.5,
            },
            content: [{ type: "text", text: "Read only" }],
          },
        ],
      },
    });
    await waitFor(() => {
      expect(document.querySelector(".tiptap p")).toHaveClass(
        "sd-align-center",
        "sd-indent-start-1",
        "sd-space-after-0",
        "sd-line-height-1p5",
      );
    });
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Paragraph formatting" }),
    ).not.toBeInTheDocument();
    for (const name of [
      "Decrease paragraph indent",
      "Special indent",
      "Increase paragraph indent",
      "Line and paragraph spacing",
      "Paragraph formatting",
    ]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
