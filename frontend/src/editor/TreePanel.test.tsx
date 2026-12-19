import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, api } from "../api/client";
import type { TreeNode, TreeResponse } from "../api/types";
import { TreePanel } from "./TreePanel";

function makeNode(
  id: string,
  kind: TreeNode["kind"],
  title: string,
  slug: string,
  position: number,
  children: TreeNode[] = [],
  parentId: string | null = null,
): TreeNode {
  return {
    id,
    parent_id: parentId,
    kind,
    title,
    slug,
    position,
    children,
  };
}

const existing = makeNode("n1", "folio", "Existing", "existing", 1);

function fixtureNodes(): TreeNode[] {
  const first = makeNode("f1", "folio", "First", "first", 1, [], "ch1");
  const second = makeNode("f2", "folio", "Second", "second", 2, [], "ch1");
  const partOne = makeNode("ch1", "chapter", "Part one", "part-one", 1, [
    first,
    second,
  ]);
  const partTwo = makeNode("ch2", "chapter", "Part two", "part-two", 2);
  return [partOne, partTwo];
}

function renderPanel({
  nodes = [existing],
  canEdit = true,
  client,
}: {
  nodes?: TreeNode[];
  canEdit?: boolean;
  client?: QueryClient;
} = {}) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  queryClient.setQueryData<TreeResponse>(["tree", "g1"], {
    grimoire_id: "g1",
    nodes,
  });
  render(
    <QueryClientProvider client={queryClient}>
      <TreePanel
        grimoireId="g1"
        nodes={nodes}
        selectedId={null}
        canEdit={canEdit}
        onSelect={vi.fn()}
        onChanged={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return { queryClient };
}

function pressKey(element: HTMLElement, key: string) {
  fireEvent.keyDown(element, { key });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TreePanel vocabulary and dialogs", () => {
  it("uses Contents, chapter/folio wording, and keeps rename guidance", () => {
    renderPanel();
    expect(
      screen.getByRole("heading", { name: "Contents" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add top-level chapter or folio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Add chapter or folio inside Existing",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Rename Existing" }));
    expect(
      screen.getByRole("heading", { name: "Rename folio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Changing this changes the path of this folio; old links redirect to the new path.",
      ),
    ).toBeInTheDocument();
  });

  it("updates the create dialog title and hint for folios and chapters", () => {
    renderPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Add top-level chapter or folio" }),
    );
    expect(
      screen.getByRole("heading", { name: "New folio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Folios are single pages; chapters group them. Either can contain nested chapters or folios.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create folio" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Kind/), {
      target: { value: "chapter" },
    });
    expect(
      screen.getByRole("heading", { name: "New chapter" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create chapter" }),
    ).toBeInTheDocument();
  });

  it("uses chapter/folio wording in delete confirmation and its button", () => {
    renderPanel({ nodes: fixtureNodes() });

    fireEvent.click(screen.getByRole("button", { name: "Delete Part one" }));
    expect(
      screen.getByRole("heading", { name: "Delete chapter" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Delete “Part one”? A chapter cannot be deleted while it still contains nested nodes or a saved document.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete chapter" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete First" }));
    expect(
      screen.getByRole("heading", { name: "Delete folio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Delete “First”? A folio cannot be deleted while it still contains nested nodes or a saved document.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete folio" }),
    ).toBeInTheDocument();
  });

  it("shows the empty-state chapter/folio copy", () => {
    renderPanel({ nodes: [] });
    expect(
      screen.getByText(
        "No chapters or folios yet. Add a chapter or folio to start writing.",
      ),
    ).toBeInTheDocument();
  });
});

describe("TreePanel drag-and-drop handles", () => {
  it("only offers Move handles when editing is allowed", () => {
    renderPanel();
    expect(
      screen.getByRole("button", { name: "Move Existing" }),
    ).toBeInTheDocument();
  });

  it("hides Move handles for read-only viewers", () => {
    renderPanel({ canEdit: false });
    expect(
      screen.queryByRole("button", { name: "Move Existing" }),
    ).not.toBeInTheDocument();
  });

  it("reorders a folio with keyboard move mode", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const handle = screen.getByRole("button", { name: "Move First" });
    handle.focus();
    pressKey(handle, " ");
    expect(screen.getByText(/Target Second; drop before/)).toBeInTheDocument();
    expect(
      screen
        .getByRole("button", { name: "Second" })
        .closest(".tree-row")
        ?.classList.contains("drop-before"),
    ).toBe(true);

    pressKey(handle, "ArrowRight");
    pressKey(handle, "ArrowRight");
    expect(screen.getByText(/Target Second; drop after/)).toBeInTheDocument();
    pressKey(handle, "Enter");

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("g1", "f1", {
        parent_id: "ch1",
        position: 2,
      });
    });
  });

  it("moves a folio inside another chapter", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const handle = screen.getByRole("button", { name: "Move First" });
    handle.focus();
    pressKey(handle, "Enter");
    pressKey(handle, "ArrowDown");
    expect(
      screen.getByText(/Target Part two; drop before/),
    ).toBeInTheDocument();
    pressKey(handle, "ArrowRight");
    expect(
      screen.getByText(/Target Part two; drop inside/),
    ).toBeInTheDocument();
    pressKey(handle, " ");

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("g1", "f1", {
        parent_id: "ch2",
        position: 1,
      });
    });
  });

  it("promotes a folio before a top-level chapter", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const handle = screen.getByRole("button", { name: "Move First" });
    pressKey(handle, " ");
    pressKey(handle, "ArrowDown");
    expect(
      screen.getByText(/Target Part two; drop before/),
    ).toBeInTheDocument();
    pressKey(handle, "Enter");

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("g1", "f1", {
        parent_id: null,
        position: 2,
      });
    });
  });

  it("skips no-op moves", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const handle = screen.getByRole("button", { name: "Move First" });
    pressKey(handle, " ");
    pressKey(handle, "Enter");

    expect(
      screen.getByText(/That move would not change the order/),
    ).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it("never targets the dragged chapter's own descendants", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const handle = screen.getByRole("button", { name: "Move Part one" });
    pressKey(handle, " ");
    expect(
      screen.getByText(/Target Part two; drop before/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Target First/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Target Second/)).not.toBeInTheDocument();

    pressKey(handle, "ArrowRight");
    pressKey(handle, "ArrowRight");
    pressKey(handle, "Enter");
    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("g1", "ch1", {
        parent_id: null,
        position: 2,
      });
    });
  });

  it("reverts the optimistic cache and shows server errors", async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    const patch = vi
      .spyOn(api, "patchNode")
      .mockRejectedValue(new ApiError(409, "Cannot move a node under itself."));
    renderPanel({ nodes: fixtureNodes(), client });

    const handle = screen.getByRole("button", { name: "Move First" });
    pressKey(handle, " ");
    pressKey(handle, "ArrowDown");
    pressKey(handle, "ArrowRight");
    pressKey(handle, "Enter");

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Cannot move a node under itself.",
      );
    });
    expect(patch).toHaveBeenCalledWith("g1", "f1", {
      parent_id: "ch2",
      position: 1,
    });
    await waitFor(() => {
      const cached = client.getQueryData<TreeResponse>(["tree", "g1"]);
      expect(cached?.nodes.map((node) => node.id)).toEqual(["ch1", "ch2"]);
      expect(cached?.nodes[0]?.children.map((node) => node.id)).toEqual([
        "f1",
        "f2",
      ]);
    });
  });

  it("auto-expands a collapsed drop-inside target", async () => {
    const patch = vi.spyOn(api, "patchNode").mockResolvedValue(undefined);
    renderPanel({ nodes: fixtureNodes() });

    const partOneRow = screen
      .getByRole("button", { name: "Part one" })
      .closest(".tree-row");
    expect(partOneRow).not.toBeNull();
    fireEvent.click(
      within(partOneRow as HTMLElement).getByRole("button", {
        name: "Collapse children",
      }),
    );
    expect(
      screen.queryByRole("button", { name: "First" }),
    ).not.toBeInTheDocument();

    const handle = screen.getByRole("button", { name: "Move Part two" });
    pressKey(handle, " ");
    expect(screen.getByText(/Target Part one; drop after/)).toBeInTheDocument();
    pressKey(handle, "ArrowLeft");
    expect(
      screen.getByText(/Target Part one; drop inside/),
    ).toBeInTheDocument();
    pressKey(handle, "Enter");

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("g1", "ch2", {
        parent_id: "ch1",
        position: 3,
      });
    });
    expect(screen.getByRole("button", { name: "First" })).toBeInTheDocument();
  });

  it("cancels keyboard move mode with Escape", () => {
    renderPanel({ nodes: fixtureNodes() });
    const handle = screen.getByRole("button", { name: "Move First" });
    pressKey(handle, " ");
    expect(screen.getByText(/Moving First/)).toBeInTheDocument();
    pressKey(handle, "Escape");
    expect(screen.getByText("Move cancelled.")).toBeInTheDocument();
    expect(
      screen
        .getByRole("button", { name: "Second" })
        .closest(".tree-row")
        ?.classList.contains("drop-before"),
    ).toBe(false);
  });
});
