import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EditorSurface } from "./EditorSurface";
import {
  BULLET_LIST_STYLES,
  ORDERED_LIST_STYLES,
  RECENT_LIST_STYLES_KEY,
} from "./listStyles";

interface JsonNode {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: JsonNode[];
  text?: string;
  marks?: Array<{ type: string }>;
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

function renderEditor({
  initialContent,
  canEdit = true,
}: {
  initialContent?: unknown;
  canEdit?: boolean;
} = {}) {
  const onChange = vi.fn();
  render(
    <EditorSurface
      initialContent={
        initialContent ?? {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Review draft" }],
            },
          ],
        }
      }
      canEdit={canEdit}
      saving={false}
      onSave={vi.fn()}
      onChange={onChange}
      onDirtyChange={vi.fn()}
      onUploadImage={vi.fn()}
    />,
  );
  return { onChange };
}

function latestJson(onChange: ReturnType<typeof vi.fn>): JsonNode {
  return onChange.mock.calls.at(-1)?.[0] as JsonNode;
}

function recentStorage(): { bullet?: string[]; ordered?: string[] } {
  const raw = window.localStorage.getItem(RECENT_LIST_STYLES_KEY);
  return raw
    ? (JSON.parse(raw) as { bullet?: string[]; ordered?: string[] })
    : {};
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("EditorSurface list style split buttons", () => {
  it("renders accessible split buttons and Word-style library menus", async () => {
    const user = userEvent.setup();
    renderEditor();

    const bullet = await screen.findByRole("button", { name: "Bullet list" });
    const ordered = screen.getByRole("button", { name: "Numbered list" });
    const bulletTrigger = screen.getByRole("button", {
      name: "Bullet list styles",
    });
    const orderedTrigger = screen.getByRole("button", {
      name: "Numbered list styles",
    });

    for (const [button, label, iconClass] of [
      [bullet, "Bullet list", ".tabler-icon-list"],
      [ordered, "Numbered list", ".tabler-icon-list-numbers"],
    ] as const) {
      expect(button).toHaveAttribute("title", label);
      expect(button).toHaveAttribute("aria-pressed", "false");
      expect(button).toHaveTextContent("");
      expect(button.querySelector(iconClass)).not.toBeNull();
    }
    for (const [trigger, label] of [
      [bulletTrigger, "Bullet list styles"],
      [orderedTrigger, "Numbered list styles"],
    ] as const) {
      expect(trigger).toHaveAttribute("title", label);
      expect(trigger).toHaveTextContent("");
      expect(trigger.querySelector(".tabler-icon-chevron-down")).not.toBeNull();
      expect(trigger.parentElement).toHaveClass("list-split-button");
      expect(trigger.parentElement).not.toHaveClass("active");
    }
    expect(bullet.parentElement).toBe(bulletTrigger.parentElement);

    await user.click(bulletTrigger);
    const bulletMenu = await screen.findByRole("menu", {
      name: "Bullet list styles",
    });
    expect(within(bulletMenu).queryByText("Recent")).not.toBeInTheDocument();
    expect(within(bulletMenu).getByText("Bullet Library")).toBeInTheDocument();
    const bulletLibrary = within(bulletMenu).getByRole("group", {
      name: "Bullet Library",
    });
    const bulletItems = within(bulletLibrary).getAllByRole("menuitemradio");
    expect(bulletItems).toHaveLength(BULLET_LIST_STYLES.length);
    expect(bulletItems.map((item) => item.getAttribute("aria-label"))).toEqual(
      BULLET_LIST_STYLES.map((style) => style.label),
    );
    expect(
      bulletItems.map((item) => ({
        text: item.textContent,
        preview: item.querySelector(".list-style-preview")?.className,
        hidden: item
          .querySelector(".list-style-preview")
          ?.getAttribute("aria-hidden"),
      })),
    ).toEqual(
      BULLET_LIST_STYLES.map((style) => ({
        text: "",
        preview: `list-style-preview list-style-preview-bullet list-style-preview-${style.token}`,
        hidden: "true",
      })),
    );
    for (const item of bulletItems) {
      expect(item).toHaveAttribute("aria-checked", "false");
    }
    expect(
      within(bulletMenu).getByRole("menuitem", { name: "None" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("menu", { name: "Bullet list styles" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(orderedTrigger);
    const orderedMenu = await screen.findByRole("menu", {
      name: "Numbered list styles",
    });
    expect(
      within(orderedMenu).getByText("Numbering Library"),
    ).toBeInTheDocument();
    const orderedLibrary = within(orderedMenu).getByRole("group", {
      name: "Numbering Library",
    });
    const orderedItems = within(orderedLibrary).getAllByRole("menuitemradio");
    expect(orderedItems).toHaveLength(ORDERED_LIST_STYLES.length);
    expect(orderedItems.map((item) => item.getAttribute("aria-label"))).toEqual(
      ORDERED_LIST_STYLES.map((style) => style.label),
    );
    expect(orderedItems.map((item) => item.textContent)).toEqual(
      ORDERED_LIST_STYLES.map((style) => style.preview),
    );
    expect(
      within(orderedMenu).getByRole("menuitemradio", {
        name: "Decimal parentheses",
      }),
    ).toHaveTextContent("(1)");
    expect(
      within(orderedMenu).getByRole("menuitem", { name: "None" }),
    ).toBeInTheDocument();
  });

  it("toggles the main bullet button as an auto default list and converts to auto ordered", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const bullet = await screen.findByRole("button", { name: "Bullet list" });
    const ordered = screen.getByRole("button", { name: "Numbered list" });

    await user.click(bullet);
    await waitFor(() => {
      const json = latestJson(onChange);
      const lists = collectNodes(json, "bulletList");
      expect(lists).toHaveLength(1);
      expect(lists[0]?.attrs?.listStyle).toBeUndefined();
      expect(document.querySelector(".tiptap ul")).toHaveClass("sd-depth-1");
      expect(document.querySelector(".tiptap ul")).not.toHaveClass(
        "sd-list-bullet-disc",
      );
    });
    expect(bullet).toHaveAttribute("aria-pressed", "true");
    expect(ordered).toHaveAttribute("aria-pressed", "false");
    expect(bullet.parentElement).toHaveClass("list-split-button", "active");
    expect(ordered.parentElement).not.toHaveClass("active");
    expect(recentStorage()).toEqual({ bullet: ["bullet-disc"], ordered: [] });
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });

    await user.click(ordered);
    await waitFor(() => {
      const json = latestJson(onChange);
      expect(collectNodes(json, "bulletList")).toHaveLength(0);
      const lists = collectNodes(json, "orderedList");
      expect(lists).toHaveLength(1);
      expect(lists[0]?.attrs?.listStyle).toBeUndefined();
      expect(lists[0]?.attrs?.start).toBe(1);
      const ol = document.querySelector(".tiptap ol");
      expect(ol).toHaveClass("sd-depth-1");
      expect(ol).not.toHaveClass("sd-list-ordered-decimal-period");
    });
    expect(ordered).toHaveAttribute("aria-pressed", "true");
    expect(bullet).toHaveAttribute("aria-pressed", "false");
    expect(ordered.parentElement).toHaveClass("list-split-button", "active");
    expect(bullet.parentElement).not.toHaveClass("active");
    expect(recentStorage()).toEqual({
      bullet: ["bullet-disc"],
      ordered: ["ordered-decimal-period"],
    });

    await user.click(ordered);
    await waitFor(() => {
      const json = latestJson(onChange);
      expect(collectNodes(json, "orderedList")).toHaveLength(0);
      expect(collectNodes(json, "paragraph")[0]?.content?.[0]?.text).toBe(
        "Review draft",
      );
    });
    expect(document.querySelector(".tiptap > ul, .tiptap > ol")).toBeNull();
    expect(ordered).toHaveAttribute("aria-pressed", "false");
    expect(ordered.parentElement).not.toHaveClass("active");
    expect(recentStorage()).toEqual({
      bullet: ["bullet-disc"],
      ordered: ["ordered-decimal-period"],
    });
  });

  it("removes a styled list from the main button without recording it", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor({
      initialContent: {
        type: "doc",
        content: [
          {
            type: "bulletList",
            attrs: { listStyle: "bullet-star" },
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Styled" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    await user.click(
      await screen.findByRole("button", { name: "Bullet list" }),
    );
    await waitFor(() => {
      expect(collectNodes(latestJson(onChange), "bulletList")).toHaveLength(0);
    });
    expect(document.querySelector(".tiptap ul")).toBeNull();
    expect(recentStorage()).toEqual({});
  });

  it("converts an opposite family to an auto list without storing a style", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor({
      initialContent: {
        type: "doc",
        content: [
          {
            type: "bulletList",
            attrs: { listStyle: "bullet-star" },
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Styled" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    await user.click(
      await screen.findByRole("button", { name: "Numbered list" }),
    );
    await waitFor(() => {
      const json = latestJson(onChange);
      expect(collectNodes(json, "bulletList")).toHaveLength(0);
      const lists = collectNodes(json, "orderedList");
      expect(lists).toHaveLength(1);
      expect(lists[0]?.attrs?.listStyle).toBeUndefined();
      expect(document.querySelector(".tiptap ol")).not.toHaveClass(
        "sd-list-ordered-decimal-period",
      );
    });
    expect(recentStorage()).toEqual({
      bullet: [],
      ordered: ["ordered-decimal-period"],
    });
  });

  it("applies dropdown styles as explicit fixed classes, keeps Recent newest-first, and None unwraps", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();

    const bulletTrigger = await screen.findByRole("button", {
      name: "Bullet list styles",
    });
    await user.click(bulletTrigger);
    let menu = await screen.findByRole("menu", {
      name: "Bullet list styles",
    });
    let library = within(menu).getByRole("group", { name: "Bullet Library" });
    await user.click(
      within(library).getByRole("menuitemradio", { name: "Disc" }),
    );
    await waitFor(() => {
      const list = collectNodes(latestJson(onChange), "bulletList")[0];
      expect(list?.attrs?.listStyle).toBe("bullet-disc");
      expect(document.querySelector(".tiptap ul")).toHaveClass(
        "sd-list-bullet-disc",
        "sd-depth-1",
      );
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
    expect(recentStorage()).toEqual({ bullet: ["bullet-disc"], ordered: [] });

    await user.click(bulletTrigger);
    menu = await screen.findByRole("menu", { name: "Bullet list styles" });
    const recent = within(menu).getByRole("group", { name: "Recent" });
    expect(
      within(recent)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Disc"]);
    library = within(menu).getByRole("group", { name: "Bullet Library" });
    expect(
      within(library).getByRole("menuitemradio", { name: "Disc" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.click(
      within(library).getByRole("menuitemradio", { name: "Arrow" }),
    );
    await waitFor(() => {
      const list = collectNodes(latestJson(onChange), "bulletList")[0];
      expect(list?.attrs?.listStyle).toBe("bullet-arrow");
      expect(document.querySelector(".tiptap ul")).toHaveClass(
        "sd-list-bullet-arrow",
      );
    });
    expect(recentStorage()).toEqual({
      bullet: ["bullet-arrow", "bullet-disc"],
      ordered: [],
    });

    await user.click(bulletTrigger);
    menu = await screen.findByRole("menu", { name: "Bullet list styles" });
    expect(
      within(within(menu).getByRole("group", { name: "Recent" }))
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Arrow", "Disc"]);
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("menu", { name: "Bullet list styles" }),
      ).not.toBeInTheDocument();
    });

    const orderedTrigger = screen.getByRole("button", {
      name: "Numbered list styles",
    });
    await user.click(orderedTrigger);
    menu = await screen.findByRole("menu", { name: "Numbered list styles" });
    library = within(menu).getByRole("group", { name: "Numbering Library" });
    await user.click(
      within(library).getByRole("menuitemradio", {
        name: "Lower Alpha parenthesis",
      }),
    );
    await waitFor(() => {
      const list = collectNodes(latestJson(onChange), "orderedList")[0];
      expect(list?.attrs?.listStyle).toBe("ordered-lower-alpha-paren");
      expect(document.querySelector(".tiptap ol")).toHaveClass(
        "sd-list-ordered-lower-alpha-paren",
      );
    });
    expect(recentStorage()).toEqual({
      bullet: ["bullet-arrow", "bullet-disc"],
      ordered: ["ordered-lower-alpha-paren"],
    });

    await user.click(orderedTrigger);
    menu = await screen.findByRole("menu", { name: "Numbered list styles" });
    expect(
      within(within(menu).getByRole("group", { name: "Recent" }))
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Lower Alpha parenthesis"]);
    await user.click(within(menu).getByRole("menuitem", { name: "None" }));
    await waitFor(() => {
      const json = latestJson(onChange);
      expect(collectNodes(json, "orderedList")).toHaveLength(0);
      expect(collectNodes(json, "bulletList")).toHaveLength(0);
      expect(document.querySelector(".tiptap ul")).toBeNull();
      expect(document.querySelector(".tiptap ol")).toBeNull();
    });
    expect(recentStorage()).toEqual({
      bullet: ["bullet-arrow", "bullet-disc"],
      ordered: ["ordered-lower-alpha-paren"],
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("applies a dropdown style across a multi-block selection", async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor({
      initialContent: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "First" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Second" }],
          },
        ],
      },
    });
    await screen.findByRole("button", { name: "Numbered list styles" });
    const editorElement = document.querySelector<HTMLElement>(".tiptap");
    editorElement?.focus();
    await user.keyboard("{Control>}a{/Control}");

    await user.click(
      screen.getByRole("button", { name: "Numbered list styles" }),
    );
    const menu = await screen.findByRole("menu", {
      name: "Numbered list styles",
    });
    const library = within(menu).getByRole("group", {
      name: "Numbering Library",
    });
    await user.click(
      within(library).getByRole("menuitemradio", {
        name: "Lower Roman parenthesis",
      }),
    );

    await waitFor(() => {
      const json = latestJson(onChange);
      const lists = collectNodes(json, "orderedList");
      expect(lists).toHaveLength(1);
      expect(lists[0]?.attrs?.listStyle).toBe("ordered-lower-roman-paren");
      expect(lists[0]?.content).toHaveLength(2);
      expect(document.querySelectorAll(".tiptap ol li")).toHaveLength(2);
      expect(
        screen.queryByRole("menu", { name: "Numbered list styles" }),
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("reads sanitized Recent values from localStorage and supports keyboard activation", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      RECENT_LIST_STYLES_KEY,
      JSON.stringify({
        bullet: ["bullet-star", "bogus", "bullet-circle", "bullet-star"],
        ordered: ["ordered-decimal-paren", "bad", 4],
      }),
    );
    const { onChange } = renderEditor();

    const bulletTrigger = await screen.findByRole("button", {
      name: "Bullet list styles",
    });
    await user.click(bulletTrigger);
    let menu = await screen.findByRole("menu", {
      name: "Bullet list styles",
    });
    const recent = within(menu).getByRole("group", { name: "Recent" });
    expect(
      within(recent)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Star", "Circle"]);
    expect(
      within(recent)
        .getAllByRole("menuitemradio")
        .map((item) => ({
          text: item.textContent,
          preview: item.querySelector(".list-style-preview")?.className,
        })),
    ).toEqual([
      {
        text: "",
        preview:
          "list-style-preview list-style-preview-bullet list-style-preview-bullet-star",
      },
      {
        text: "",
        preview:
          "list-style-preview list-style-preview-bullet list-style-preview-bullet-circle",
      },
    ]);
    expect(
      within(
        within(menu).getByRole("group", { name: "Bullet Library" }),
      ).getAllByRole("menuitemradio"),
    ).toHaveLength(BULLET_LIST_STYLES.length);
    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => {
      const lists = collectNodes(latestJson(onChange), "bulletList");
      expect(lists).toHaveLength(1);
      expect(lists[0]?.attrs?.listStyle).toBe("bullet-star");
    });
    expect(recentStorage()).toEqual({
      bullet: ["bullet-star", "bullet-circle"],
      ordered: ["ordered-decimal-paren"],
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(document.querySelector(".tiptap"));
    });
  });

  it("renders read-only list decorations without a toolbar", () => {
    window.localStorage.setItem(
      RECENT_LIST_STYLES_KEY,
      JSON.stringify({ bullet: ["nope"], ordered: ["bad"] }),
    );
    renderEditor({
      canEdit: false,
      initialContent: {
        type: "doc",
        content: [
          {
            type: "bulletList",
            attrs: { listStyle: "bullet-star" },
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: "Bold",
                        marks: [{ type: "bold" }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    const list = document.querySelector(".tiptap ul");
    expect(list).toHaveAttribute("role", "list");
    expect(list).toHaveClass("sd-list-bullet-star", "sd-depth-1");
    expect(document.querySelector(".tiptap li")).toHaveClass(
      "sd-list-marker-bold",
    );
  });
});

describe("EditorSurface Recent menu state", () => {
  it("shows Recent for valid values and ordered Recent separately", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      RECENT_LIST_STYLES_KEY,
      JSON.stringify({ bullet: [], ordered: ["ordered-decimal-paren"] }),
    );
    renderEditor();
    await screen.findByRole("button", { name: "Bullet list styles" });
    await user.click(
      screen.getByRole("button", { name: "Bullet list styles" }),
    );
    let menu = await screen.findByRole("menu", {
      name: "Bullet list styles",
    });
    expect(within(menu).queryByText("Recent")).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("menu", { name: "Bullet list styles" }),
      ).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Numbered list styles" }),
    );
    menu = await screen.findByRole("menu", { name: "Numbered list styles" });
    const recent = within(menu).getByRole("group", { name: "Recent" });
    expect(
      within(recent)
        .getAllByRole("menuitemradio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["Decimal parenthesis"]);
  });
});
