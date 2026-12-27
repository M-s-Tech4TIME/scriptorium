import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, api } from "../api/client";
import type { DocumentBody, Grimoire, TreeResponse } from "../api/types";
import { GrimoirePage } from "./GrimoirePage";

const grimoire: Grimoire = {
  id: "g1",
  athenaeum_id: "a1",
  slug: "handbook",
  title: "Handbook",
  source_format: "rst",
  theme: "scriptorium",
  category_id: null,
  created_by: "u1",
  role: "owner",
};

const tree: TreeResponse = {
  grimoire_id: "g1",
  nodes: [
    {
      id: "n1",
      parent_id: null,
      kind: "folio",
      title: "Getting started",
      slug: "getting-started",
      position: 1,
      children: [],
    },
  ],
};

const document: DocumentBody = {
  node_id: "n1",
  version: 1,
  tiptap_json: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Hello" }] },
    ],
  },
  source_text: "Hello\n=====\n",
  source_format: "rst",
  updated_by: null,
  updated_at: "2026-12-19T00:00:00Z",
};

function renderGrimoire(initialEntry = "/g/g1/n/n1") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(
    [
      {
        path: "/g/:grimoireId/n/:nodeId",
        element: <GrimoirePage />,
      },
      {
        path: "/g/:grimoireId",
        element: <GrimoirePage />,
      },
      {
        path: "/a/:athenaeumId",
        element: <p>Athenaeum destination</p>,
      },
    ],
    { initialEntries: [initialEntry] },
  );
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("GrimoirePage back control", () => {
  it("renders an icon-only link back to the parent athenaeum", async () => {
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue(tree);
    vi.spyOn(api, "getDocument").mockResolvedValue(document);
    const user = userEvent.setup();
    renderGrimoire();

    const back = await screen.findByRole("link", {
      name: "Back to athenaeum",
    });
    expect(back).toHaveAttribute("href", "/a/a1");
    expect(back).toHaveAttribute("title", "Back to athenaeum");
    expect(back).toHaveClass("back-link");
    expect(back).toHaveTextContent("");
    expect(back.querySelector(".tabler-icon-arrow-left")).not.toBeNull();
    expect(screen.queryByText("Library")).not.toBeInTheDocument();

    await user.click(back);
    expect(
      await screen.findByText("Athenaeum destination"),
    ).toBeInTheDocument();
  });

  it("shows chapter/folio loading copy while the selected document loads", async () => {
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue(tree);
    vi.spyOn(api, "getDocument").mockReturnValue(new Promise(() => {}));
    renderGrimoire();

    await waitFor(() => {
      expect(screen.getByText("Loading folio…")).toBeInTheDocument();
    });
    expect(screen.queryByText("Library")).not.toBeInTheDocument();
  });

  it("uses the selected chapter kind and a generic loading fallback", async () => {
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue({
      grimoire_id: "g1",
      nodes: [
        {
          id: "ch1",
          parent_id: null,
          kind: "chapter",
          title: "Part one",
          slug: "part-one",
          position: 1,
          children: [],
        },
      ],
    });
    vi.spyOn(api, "getDocument").mockReturnValue(new Promise(() => {}));
    const { unmount } = renderGrimoire("/g/g1/n/ch1");

    await waitFor(() => {
      expect(screen.getByText("Loading chapter…")).toBeInTheDocument();
    });
    unmount();

    vi.spyOn(api, "getTree").mockResolvedValue({
      grimoire_id: "g1",
      nodes: [],
    });
    renderGrimoire("/g/g1/n/missing");

    await waitFor(() => {
      expect(screen.getByText("Loading content…")).toBeInTheDocument();
    });
  });
});

describe("GrimoirePage contents panel collapse and expand", () => {
  const STORAGE_KEY = "scriptorium-editor-panel-open";

  function mockLoadedGrimoire() {
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue(tree);
    vi.spyOn(api, "getDocument").mockResolvedValue(document);
  }

  it("collapses and expands with persisted state, focus handoff, and floating control placement", async () => {
    mockLoadedGrimoire();
    const user = userEvent.setup();
    renderGrimoire();

    const collapse = await screen.findByRole("button", {
      name: "Collapse the contents panel",
    });
    const layout = collapse.closest(".editor-layout");
    expect(layout).not.toBeNull();
    expect(layout).not.toHaveClass("panel-collapsed");
    expect(collapse).toHaveAttribute("aria-expanded", "true");
    expect(collapse).toHaveAttribute("aria-controls", "editor-contents-panel");
    expect(
      collapse.querySelector(".tabler-icon-layout-sidebar-left-collapse"),
    ).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Expand the contents panel" }),
    ).not.toBeInTheDocument();

    await user.click(collapse);
    const expand = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    expect(layout).toHaveClass("panel-collapsed");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("closed");
    await waitFor(() => expect(window.document.activeElement).toBe(expand));
    expect(expand).toHaveClass("panel-toggle", "panel-expand-toggle");
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(expand).toHaveAttribute("aria-controls", "editor-contents-panel");
    expect(
      expand.querySelector(".tabler-icon-layout-sidebar-left-expand"),
    ).not.toBeNull();
    expect(expand.closest(".editor-head")).toBeNull();
    const viewport = expand.closest(".editor-viewport");
    expect(viewport).not.toBeNull();
    expect(viewport?.querySelector(".editor-scroll")).not.toBeNull();
    expect(viewport?.firstElementChild).toBe(expand);

    await user.click(expand);
    await waitFor(() => expect(layout).not.toHaveClass("panel-collapsed"));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("open");
    expect(
      screen.queryByRole("button", { name: "Expand the contents panel" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(window.document.activeElement).toBe(collapse));
  });

  it("restores a persisted closed panel immediately and keeps expand available while loading", async () => {
    window.localStorage.setItem(STORAGE_KEY, "closed");
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue(tree);
    vi.spyOn(api, "getDocument").mockReturnValue(new Promise(() => {}));
    renderGrimoire();

    const expand = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    expect(expand.closest(".editor-layout")).toHaveClass("panel-collapsed");
    expect(await screen.findByText("Loading folio…")).toBeInTheDocument();
    const viewport = expand.closest(".editor-viewport");
    expect(viewport).not.toBeNull();
    expect(viewport?.querySelector(".editor-state")).not.toBeNull();
    expect(viewport?.querySelector(".spinner")).not.toBeNull();
  });

  it("keeps the floating expand control available in the empty state", async () => {
    window.localStorage.setItem(STORAGE_KEY, "closed");
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue({
      grimoire_id: "g1",
      nodes: [],
    });
    renderGrimoire("/g/g1");

    const expand = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    expect(
      await screen.findByRole("heading", { name: "Choose a chapter or folio" }),
    ).toBeInTheDocument();
    expect(
      expand.closest(".editor-viewport")?.querySelector(".editor-state"),
    ).not.toBeNull();
  });

  it("keeps the floating expand control available in the document error state", async () => {
    window.localStorage.setItem(STORAGE_KEY, "closed");
    vi.spyOn(api, "getGrimoire").mockResolvedValue(grimoire);
    vi.spyOn(api, "getTree").mockResolvedValue(tree);
    vi.spyOn(api, "getDocument").mockRejectedValue(
      new ApiError(500, "Could not load this chapter or folio."),
    );
    renderGrimoire();

    const expand = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    expect(
      await screen.findByText("Could not load this chapter or folio."),
    ).toBeInTheDocument();
    expect(
      expand.closest(".editor-viewport")?.querySelector(".editor-state"),
    ).not.toBeNull();
    expect(screen.queryByText("Loading folio…")).not.toBeInTheDocument();
  });

  it("fails open when panel storage is unavailable and still toggles ephemerally", async () => {
    mockLoadedGrimoire();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    const user = userEvent.setup();
    renderGrimoire();

    const collapse = await screen.findByRole("button", {
      name: "Collapse the contents panel",
    });
    const layout = collapse.closest(".editor-layout");
    expect(layout).not.toHaveClass("panel-collapsed");
    await user.click(collapse);
    expect(layout).toHaveClass("panel-collapsed");
    const expand = await screen.findByRole("button", {
      name: "Expand the contents panel",
    });
    expect(expand).toBeInTheDocument();
  });
});
