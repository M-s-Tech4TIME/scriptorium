import type { TreeNode } from "../api/types";

export type TreeDropPlacement = "before" | "inside" | "after";

export type TreeDrop =
  { type: TreeDropPlacement; targetId: string } | { type: "root-end" };

export interface TreeMoveRequest {
  parentId: string | null;
  position: number;
  changed: boolean;
}

export interface VisibleTreeNode {
  node: TreeNode;
  depth: number;
}

export function findTreeNode(nodes: TreeNode[], id: string): TreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findTreeNode(node.children, id);
    if (child) return child;
  }
  return null;
}

function findTreeNodeWithParent(
  nodes: TreeNode[],
  id: string,
  parentId: string | null,
): { node: TreeNode; parentId: string | null } | null {
  for (const node of nodes) {
    if (node.id === id) return { node, parentId };
    const child = findTreeNodeWithParent(node.children, id, node.id);
    if (child) return child;
  }
  return null;
}

export function collectSubtreeIds(node: TreeNode): Set<string> {
  const ids = new Set<string>();
  const walk = (current: TreeNode) => {
    ids.add(current.id);
    for (const child of current.children) walk(child);
  };
  walk(node);
  return ids;
}

function siblingsOf(nodes: TreeNode[], parentId: string | null): TreeNode[] {
  if (parentId === null) return nodes;
  return findTreeNode(nodes, parentId)?.children ?? [];
}

export function computeTreeMove(
  nodes: TreeNode[],
  sourceId: string,
  drop: TreeDrop,
): TreeMoveRequest | null {
  const sourceInfo = findTreeNodeWithParent(nodes, sourceId, null);
  if (!sourceInfo) return null;
  const source = sourceInfo.node;
  const subtree = collectSubtreeIds(source);

  if (drop.type !== "root-end" && subtree.has(drop.targetId)) return null;

  let parentId: string | null;
  let remaining: TreeNode[];
  let insertionIndex: number;

  if (drop.type === "root-end") {
    parentId = null;
    remaining = nodes.filter((node) => node.id !== sourceId);
    insertionIndex = remaining.length;
  } else if (drop.type === "inside") {
    const target = findTreeNode(nodes, drop.targetId);
    if (!target) return null;
    parentId = target.id;
    remaining = target.children.filter((node) => node.id !== sourceId);
    insertionIndex = remaining.length;
  } else {
    const targetInfo = findTreeNodeWithParent(nodes, drop.targetId, null);
    if (!targetInfo) return null;
    parentId = targetInfo.parentId;
    remaining = siblingsOf(nodes, parentId).filter(
      (node) => node.id !== sourceId,
    );
    const targetIndex = remaining.findIndex(
      (node) => node.id === drop.targetId,
    );
    if (targetIndex < 0) return null;
    insertionIndex = targetIndex + (drop.type === "after" ? 1 : 0);
  }

  const newOrder = remaining.map((node) => node.id);
  newOrder.splice(insertionIndex, 0, sourceId);
  const oldOrder = siblingsOf(nodes, parentId).map((node) => node.id);
  const sameParent = parentId === sourceInfo.parentId;
  const sameOrder =
    oldOrder.length === newOrder.length &&
    oldOrder.every((id, index) => id === newOrder[index]);

  return {
    parentId,
    position: insertionIndex + 1,
    changed: !sameParent || !sameOrder,
  };
}

function detachNode(
  nodes: TreeNode[],
  id: string,
): { nodes: TreeNode[]; removed: TreeNode | null } {
  const rootIndex = nodes.findIndex((node) => node.id === id);
  if (rootIndex >= 0) {
    const removed = nodes[rootIndex] ?? null;
    const remaining = nodes
      .filter((_, index) => index !== rootIndex)
      .map((node, index) =>
        node.position === index + 1 ? node : { ...node, position: index + 1 },
      );
    return { nodes: remaining, removed };
  }
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (!node || node.children.length === 0) continue;
    const childResult = detachNode(node.children, id);
    if (!childResult.removed) continue;
    const next = [...nodes];
    next[index] = { ...node, children: renumber(childResult.nodes) };
    return { nodes: next, removed: childResult.removed };
  }
  return { nodes, removed: null };
}

function replaceChildren(
  nodes: TreeNode[],
  parentId: string,
  children: TreeNode[],
): TreeNode[] {
  return nodes.map((node) => {
    if (node.id === parentId) return { ...node, children };
    if (node.children.length === 0) return node;
    const nextChildren = replaceChildren(node.children, parentId, children);
    return nextChildren === node.children
      ? node
      : { ...node, children: nextChildren };
  });
}

function renumber(nodes: TreeNode[]): TreeNode[] {
  return nodes.map((node, index) =>
    node.position === index + 1 ? node : { ...node, position: index + 1 },
  );
}

export function applyTreeMove(
  nodes: TreeNode[],
  sourceId: string,
  parentId: string | null,
  position: number,
): TreeNode[] {
  if (parentId !== null && !findTreeNode(nodes, parentId)) return nodes;
  const detached = detachNode(nodes, sourceId);
  const removed = detached.removed;
  if (!removed) return nodes;

  const destination =
    parentId === null
      ? detached.nodes
      : findTreeNode(detached.nodes, parentId)?.children;
  if (!destination) return nodes;

  const moved: TreeNode = { ...removed, parent_id: parentId };
  const index = Math.max(0, Math.min(position - 1, destination.length));
  const nextDestination = [...destination];
  nextDestination.splice(index, 0, moved);
  const renumbered = renumber(nextDestination);

  if (parentId === null) return renumbered;
  return replaceChildren(detached.nodes, parentId, renumbered);
}

export function flattenVisibleTree(
  nodes: TreeNode[],
  collapsedIds: Set<string>,
): VisibleTreeNode[] {
  const visible: VisibleTreeNode[] = [];
  const walk = (list: TreeNode[], depth: number) => {
    for (const node of list) {
      visible.push({ node, depth });
      if (!collapsedIds.has(node.id)) walk(node.children, depth + 1);
    }
  };
  walk(nodes, 0);
  return visible;
}
