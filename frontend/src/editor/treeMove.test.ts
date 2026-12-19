import { describe, expect, it } from "vitest";

import type { TreeNode } from "../api/types";
import {
  applyTreeMove,
  collectSubtreeIds,
  computeTreeMove,
  findTreeNode,
  flattenVisibleTree,
} from "./treeMove";

function node(
  id: string,
  kind: TreeNode["kind"],
  position = 1,
  children: TreeNode[] = [],
  parentId: string | null = null,
): TreeNode {
  return {
    id,
    parent_id: parentId,
    kind,
    title: id,
    slug: id,
    position,
    children,
  };
}

function tree(): TreeNode[] {
  const f1 = node("f1", "folio", 1, [], "ch1");
  const f2 = node("f2", "folio", 2, [], "ch1");
  const ch1 = node("ch1", "chapter", 1, [f1, f2], null);
  const ch2 = node("ch2", "chapter", 2, [], null);
  return [ch1, ch2];
}

describe("computeTreeMove", () => {
  it("reorders a folio after its sibling", () => {
    expect(
      computeTreeMove(tree(), "f1", {
        type: "after",
        targetId: "f2",
      }),
    ).toEqual({ parentId: "ch1", position: 2, changed: true });
  });

  it("detects a no-op sibling move", () => {
    expect(
      computeTreeMove(tree(), "f1", {
        type: "before",
        targetId: "f2",
      }),
    ).toEqual({ parentId: "ch1", position: 1, changed: false });
  });

  it("moves a node inside any chapter or folio", () => {
    expect(
      computeTreeMove(tree(), "f1", {
        type: "inside",
        targetId: "ch2",
      }),
    ).toEqual({ parentId: "ch2", position: 1, changed: true });
  });

  it("appends inside when the source is already the last child", () => {
    expect(
      computeTreeMove(tree(), "f2", {
        type: "inside",
        targetId: "ch1",
      }),
    ).toEqual({ parentId: "ch1", position: 2, changed: false });
  });

  it("allows nesting a node under a folio", () => {
    const nodes = tree();
    const folio = findTreeNode(nodes, "f2");
    expect(folio).not.toBeNull();
    expect(
      computeTreeMove(nodes, "ch2", {
        type: "inside",
        targetId: "f2",
      }),
    ).toEqual({ parentId: "f2", position: 1, changed: true });
  });

  it("moves a nested node to the end of the top level", () => {
    expect(computeTreeMove(tree(), "f1", { type: "root-end" })).toEqual({
      parentId: null,
      position: 3,
      changed: true,
    });
  });

  it("rejects self and descendant targets", () => {
    expect(
      computeTreeMove(tree(), "ch1", {
        type: "inside",
        targetId: "ch1",
      }),
    ).toBeNull();
    expect(
      computeTreeMove(tree(), "ch1", {
        type: "before",
        targetId: "f2",
      }),
    ).toBeNull();
  });
});

describe("applyTreeMove", () => {
  it("moves the node and its subtree without mutating the input tree", () => {
    const original = tree();
    const snapshot = structuredClone(original);
    const moved = applyTreeMove(original, "f1", "ch2", 1);

    expect(original).toEqual(snapshot);
    expect(findTreeNode(moved, "ch1")?.children.map((n) => n.id)).toEqual([
      "f2",
    ]);
    expect(findTreeNode(moved, "ch1")?.children[0]?.position).toBe(1);
    expect(findTreeNode(moved, "ch2")?.children.map((n) => n.id)).toEqual([
      "f1",
    ]);
    expect(findTreeNode(moved, "f1")).toMatchObject({
      parent_id: "ch2",
      position: 1,
    });

    const promoted = applyTreeMove(original, "ch1", null, 2);
    expect(promoted.map((n) => n.id)).toEqual(["ch2", "ch1"]);
    expect(collectSubtreeIds(findTreeNode(promoted, "ch1")!)).toEqual(
      new Set(["ch1", "f1", "f2"]),
    );
  });
});

describe("flattenVisibleTree", () => {
  it("omits collapsed descendants", () => {
    expect(
      flattenVisibleTree(tree(), new Set()).map((entry) => entry.node.id),
    ).toEqual(["ch1", "f1", "f2", "ch2"]);
    expect(
      flattenVisibleTree(tree(), new Set(["ch1"])).map(
        (entry) => entry.node.id,
      ),
    ).toEqual(["ch1", "ch2"]);
  });
});
