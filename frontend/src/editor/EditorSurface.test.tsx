import { render, screen, waitFor } from "@testing-library/react";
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
  options: { initialContent?: unknown; canEdit?: boolean } = {},
) {
  render(
    <EditorSurface
      initialContent={options.initialContent ?? INITIAL_CONTENT}
      canEdit={options.canEdit ?? true}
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
