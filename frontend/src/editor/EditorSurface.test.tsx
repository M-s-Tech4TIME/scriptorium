import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    expect(code?.querySelector("span")).toBeNull();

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
