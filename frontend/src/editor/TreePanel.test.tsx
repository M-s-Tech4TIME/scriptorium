import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TreeNode } from "../api/types";
import { TreePanel } from "./TreePanel";

const node: TreeNode = {
  id: "n1",
  parent_id: null,
  kind: "folio",
  title: "Existing",
  slug: "existing",
  position: 1,
  children: [],
};

function renderPanel(): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <TreePanel
        grimoireId="g1"
        nodes={[node]}
        selectedId={null}
        canEdit
        onSelect={vi.fn()}
        onChanged={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

describe("TreePanel rename dialog", () => {
  it("explains that renaming changes the page path and old links redirect", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Rename Existing" }));
    expect(
      screen.getByText(
        "Changing this changes the page path; old links redirect to the new path.",
      ),
    ).toBeInTheDocument();
  });
});
