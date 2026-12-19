import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/client";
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
