import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode, NodeType } from "@tiptap/pm/model";
import { Fragment } from "@tiptap/pm/model";
import { wrapRangeInList } from "@tiptap/pm/schema-list";
import {
  Plugin,
  type Selection,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { canJoin } from "@tiptap/pm/transform";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import {
  isBulletListStyle,
  isListStyle,
  isOrderedListStyle,
  listStyleClass,
  listStyleFamily,
  listStyleFromElement,
  type BulletListStyle,
  type ListFamily,
  type ListStyle,
  type OrderedListStyle,
} from "./listStyles";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    listStyles: {
      /** Main split-button toggle: apply default or remove target lists. */
      toggleListFamily: (family: ListFamily) => ReturnType;
      /** Dropdown action: apply one exact style (null removes lists). */
      applyListStyle: (style: ListStyle | null) => ReturnType;
    };
  }
}

const LIST_TYPE_NAMES = new Set(["bulletList", "orderedList"]);
const MARKER_TRAITS = ["bold", "italic", "underline"] as const;
type MarkerTrait = (typeof MARKER_TRAITS)[number];

function isListNode(node: ProseMirrorNode): boolean {
  return LIST_TYPE_NAMES.has(node.type.name);
}

function listTypeNameForFamily(family: ListFamily): string {
  return family === "bullet" ? "bulletList" : "orderedList";
}

function listNodeType(doc: ProseMirrorNode, family: ListFamily): NodeType {
  const type = doc.type.schema.nodes[listTypeNameForFamily(family)];
  if (!type) {
    throw new Error(`List node type missing for ${family}`);
  }
  return type;
}

interface TouchedList {
  pos: number;
  node: ProseMirrorNode;
}

interface PlainBlock {
  pos: number;
  node: ProseMirrorNode;
  parentPos: number;
  parentDepth: number;
}

interface PlainBlockGroup {
  start: number;
  end: number;
  blocks: PlainBlock[];
}

interface ListSelectionAnalysis {
  lists: TouchedList[];
  plainBlocks: PlainBlock[];
}

function textblockContext(
  doc: ProseMirrorNode,
  pos: number,
  node: ProseMirrorNode,
): {
  textDepth: number;
  parentDepth: number;
  parentPos: number;
  list: TouchedList | null;
} {
  const $pos = doc.resolve(Math.min(pos + 1, doc.content.size));
  let textDepth = $pos.depth;
  while (textDepth > 0) {
    if ($pos.node(textDepth) === node && $pos.before(textDepth) === pos) {
      break;
    }
    textDepth -= 1;
  }
  if (textDepth <= 0) {
    textDepth = 1;
  }
  let list: TouchedList | null = null;
  for (let depth = textDepth - 1; depth > 0; depth -= 1) {
    const ancestor = $pos.node(depth);
    if (isListNode(ancestor)) {
      list = { pos: $pos.before(depth), node: ancestor };
      break;
    }
  }
  const parentDepth = Math.max(0, textDepth - 1);
  return {
    textDepth,
    parentDepth,
    parentPos: parentDepth > 0 ? $pos.before(parentDepth) : 0,
    list,
  };
}

function addTextblock(
  doc: ProseMirrorNode,
  pos: number,
  node: ProseMirrorNode,
  blocks: Map<number, ProseMirrorNode>,
): void {
  if (!node.isTextblock || blocks.has(pos)) return;
  const context = textblockContext(doc, pos, node);
  if (context.textDepth > 0) blocks.set(pos, node);
}

function analyzeListSelection(
  doc: ProseMirrorNode,
  selection: Selection,
): ListSelectionAnalysis {
  const blocks = new Map<number, ProseMirrorNode>();
  if (selection.empty) {
    const $from = selection.$from;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      if (node.isTextblock) {
        addTextblock(doc, $from.before(depth), node, blocks);
        break;
      }
    }
  } else {
    for (const range of selection.ranges) {
      doc.nodesBetween(range.$from.pos, range.$to.pos, (node, pos) => {
        if (node.isTextblock) {
          addTextblock(doc, pos, node, blocks);
          return false;
        }
        return true;
      });
    }
  }

  const lists = new Map<number, TouchedList>();
  const plainBlocks: PlainBlock[] = [];
  for (const [pos, node] of [...blocks.entries()].sort(
    ([left], [right]) => left - right,
  )) {
    const context = textblockContext(doc, pos, node);
    if (context.list) {
      lists.set(context.list.pos, context.list);
      continue;
    }
    if (node.type.name === "paragraph") {
      plainBlocks.push({
        pos,
        node,
        parentPos: context.parentPos,
        parentDepth: context.parentDepth,
      });
    }
  }
  return { lists: [...lists.values()], plainBlocks };
}

function groupPlainBlocks(blocks: PlainBlock[]): PlainBlockGroup[] {
  const groups: PlainBlockGroup[] = [];
  for (const block of blocks) {
    const current = groups.at(-1);
    const previous = current?.blocks.at(-1);
    if (
      current &&
      previous &&
      previous.parentDepth === block.parentDepth &&
      previous.parentPos === block.parentPos &&
      previous.pos + previous.node.nodeSize === block.pos
    ) {
      current.blocks.push(block);
      current.end = block.pos + block.node.nodeSize;
    } else {
      groups.push({
        start: block.pos,
        end: block.pos + block.node.nodeSize,
        blocks: [block],
      });
    }
  }
  return groups;
}

function listAttrs(
  targetType: NodeType,
  current: ProseMirrorNode | null,
  style: ListStyle | null,
): Record<string, unknown> {
  if (targetType.name === "orderedList") {
    const start =
      current?.type.name === "orderedList" ? (current.attrs.start ?? 1) : 1;
    return { start, listStyle: style };
  }
  return { listStyle: style };
}

function sameListAttrs(left: ProseMirrorNode, right: ProseMirrorNode): boolean {
  return (
    (left.attrs.listStyle ?? null) === (right.attrs.listStyle ?? null) &&
    (left.attrs.start ?? 1) === (right.attrs.start ?? 1)
  );
}

/**
 * Merge adjacent same-type list nodes with identical attrs so wrapping a
 * paragraph next to an existing list produces one coherent list.
 */
function mergeAdjacentLists(
  doc: ProseMirrorNode,
  join: (pos: number) => void,
): void {
  const joins: number[] = [];
  const scan = (node: ProseMirrorNode, pos: number, isRoot: boolean): void => {
    let previous: ProseMirrorNode | null = null;
    const contentStart = isRoot ? 0 : pos + 1;
    node.forEach((child, offset) => {
      const childPos = contentStart + offset;
      if (isListNode(child)) {
        if (
          previous &&
          previous.type === child.type &&
          sameListAttrs(previous, child) &&
          canJoin(doc, childPos)
        ) {
          joins.push(childPos);
        }
        scan(child, childPos, false);
        previous = child;
      } else {
        previous = null;
        if (child.childCount > 0) scan(child, childPos, false);
      }
    });
  };
  scan(doc, 0, true);
  joins.sort((left, right) => right - left);
  for (const pos of joins) {
    join(pos);
  }
}

function unwrapListOp(tr: Transaction, pos: number): void {
  const node = tr.doc.nodeAt(pos);
  if (!node || !isListNode(node)) return;
  const blocks: ProseMirrorNode[] = [];
  node.forEach((item) => {
    item.forEach((child) => {
      blocks.push(child);
    });
  });
  tr.replaceWith(pos, pos + node.nodeSize, Fragment.fromArray(blocks));
}

interface SelectionAnchor {
  block: ProseMirrorNode;
  offset: number;
}

interface SelectionAnchors {
  from: SelectionAnchor;
  to: SelectionAnchor;
}

function textblockAnchor($pos: {
  depth: number;
  pos: number;
  node: (depth: number) => ProseMirrorNode;
  start: (depth: number) => number;
}): SelectionAnchor | null {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.isTextblock) {
      return { block: node, offset: $pos.pos - $pos.start(depth) };
    }
  }
  return null;
}

function captureSelectionAnchors(
  selection: Selection,
): SelectionAnchors | null {
  const from = textblockAnchor(selection.$from);
  const to = textblockAnchor(selection.$to);
  return from && to ? { from, to } : null;
}

function findBlockPos(
  doc: ProseMirrorNode,
  block: ProseMirrorNode,
): number | null {
  let found: number | null = null;
  doc.descendants((node, pos) => {
    if (found !== null) return false;
    if (node === block) {
      found = pos;
      return false;
    }
    return true;
  });
  return found;
}

/**
 * Unwrapping replaces a whole list node, so ProseMirror's default mapping
 * collapses the cursor to the replacement edge. Re-anchor endpoints to the
 * same reused textblock nodes so the caret/selection stays on its text.
 */
function restoreSelectionAnchors(
  tr: Transaction,
  anchors: SelectionAnchors,
): void {
  const fromPos = findBlockPos(tr.doc, anchors.from.block);
  const toPos = findBlockPos(tr.doc, anchors.to.block);
  if (fromPos === null || toPos === null) return;
  const from = fromPos + 1 + anchors.from.offset;
  const to = toPos + 1 + anchors.to.offset;
  if (from < 0 || to > tr.doc.content.size || from > to) return;
  tr.setSelection(TextSelection.create(tr.doc, from, to));
}

function applyListOperations(
  tr: Transaction,
  analysis: ListSelectionAnalysis,
  options: {
    targetType: NodeType;
    style: ListStyle | null;
    removeLists: boolean;
  },
): boolean {
  const { targetType, style, removeLists } = options;
  const selectionAnchors = removeLists
    ? captureSelectionAnchors(tr.selection)
    : null;
  const listOps = analysis.lists.map((entry) => ({
    kind: "list" as const,
    pos: entry.pos,
  }));
  const plainGroups = options.removeLists
    ? []
    : groupPlainBlocks(analysis.plainBlocks);
  const wrapOps = plainGroups.map((group) => ({
    kind: "wrap" as const,
    pos: group.start,
    group,
  }));
  const operations = [...listOps, ...wrapOps].sort(
    (left, right) => right.pos - left.pos,
  );

  for (const operation of operations) {
    if (operation.kind === "list") {
      if (removeLists) {
        unwrapListOp(tr, operation.pos);
        continue;
      }
      const current = tr.doc.nodeAt(operation.pos);
      if (!current || !isListNode(current)) continue;
      const attrs = listAttrs(targetType, current, style);
      const changedType = current.type !== targetType;
      const changedStyle =
        (current.attrs.listStyle ?? null) !== style ||
        (current.type.name === "orderedList" &&
          (current.attrs.start ?? 1) !== (attrs.start ?? 1));
      if (changedType || changedStyle) {
        tr.setNodeMarkup(
          operation.pos,
          changedType ? targetType : undefined,
          attrs,
        );
      }
      continue;
    }
    const { group } = operation;
    const range = tr.doc
      .resolve(group.start + 1)
      .blockRange(tr.doc.resolve(group.end - 1));
    if (!range) continue;
    wrapRangeInList(tr, range, targetType, style ? { listStyle: style } : null);
  }

  const docAfter = tr.doc;
  const joins: number[] = [];
  mergeAdjacentLists(docAfter, (pos) => joins.push(pos));
  // Positions were measured against docAfter; join from highest to lowest so
  // earlier joins cannot shift a later boundary.
  joins.sort((left, right) => right - left);
  for (const pos of joins) {
    const before = tr.doc.resolve(pos).nodeBefore;
    const after = tr.doc.nodeAt(pos);
    if (
      before &&
      after &&
      before.type === after.type &&
      isListNode(after) &&
      sameListAttrs(before, after) &&
      canJoin(tr.doc, pos)
    ) {
      tr.join(pos);
    }
  }
  if (selectionAnchors) {
    restoreSelectionAnchors(tr, selectionAnchors);
  }
  return true;
}

export type MainListToggleKind = "apply" | "remove" | "noop";

export function mainListToggleKind(
  doc: ProseMirrorNode,
  selection: Selection,
  family: ListFamily,
): MainListToggleKind {
  const analysis = analyzeListSelection(doc, selection);
  if (!analysis.lists.length && !analysis.plainBlocks.length) {
    return "noop";
  }
  const targetName = listTypeNameForFamily(family);
  if (
    analysis.lists.length > 0 &&
    analysis.plainBlocks.length === 0 &&
    analysis.lists.every((entry) => entry.node.type.name === targetName)
  ) {
    return "remove";
  }
  return "apply";
}

function markerTraitsOfFirstParagraph(item: ProseMirrorNode): MarkerTrait[] {
  let firstParagraph: ProseMirrorNode | null = null;
  for (let index = 0; index < item.childCount; index += 1) {
    const child = item.child(index);
    if (child.type.name === "paragraph") {
      firstParagraph = child;
      break;
    }
  }
  if (!firstParagraph) return [];
  const paragraph: ProseMirrorNode = firstParagraph;
  let common: Set<MarkerTrait> | null = null;
  paragraph.descendants((node) => {
    if (node.type.name !== "text") return true;
    if (!node.text || !node.text.replace(/\s/g, "")) return false;
    const traits = new Set<MarkerTrait>();
    for (const mark of node.marks) {
      if ((MARKER_TRAITS as readonly string[]).includes(mark.type.name)) {
        traits.add(mark.type.name as MarkerTrait);
      }
    }
    if (common === null) {
      common = new Set(traits);
    } else {
      const current: Set<MarkerTrait> = common;
      common = new Set([...current].filter((trait) => traits.has(trait)));
    }
    return false;
  });
  if (common === null) return [];
  return MARKER_TRAITS.filter((trait) =>
    (common as Set<MarkerTrait>).has(trait),
  );
}

function markerClassesForItem(item: ProseMirrorNode): string[] {
  return markerTraitsOfFirstParagraph(item).map(
    (trait) => `sd-list-marker-${trait}`,
  );
}

function collectListDecorations(doc: ProseMirrorNode): Decoration[] {
  const decorations: Decoration[] = [];
  const walk = (node: ProseMirrorNode, pos: number, depth: number): void => {
    if (isListNode(node)) {
      const nextDepth = depth + 1;
      const cycle = ((nextDepth - 1) % 3) + 1;
      decorations.push(
        Decoration.node(pos, pos + node.nodeSize, {
          class: `sd-depth-${cycle}`,
        }),
      );
      node.forEach((child, offset) => {
        const childPos = pos + 1 + offset;
        if (child.type.name === "listItem") {
          const classes = markerClassesForItem(child);
          if (classes.length) {
            decorations.push(
              Decoration.node(childPos, childPos + child.nodeSize, {
                class: classes.join(" "),
              }),
            );
          }
        }
        walk(child, childPos, nextDepth);
      });
      return;
    }
    if (node.type.name === "doc") {
      node.forEach((child, offset) => {
        walk(child, offset, depth);
      });
      return;
    }
    if (node.childCount === 0) return;
    node.forEach((child, offset) => {
      walk(child, pos + 1 + offset, depth);
    });
  };
  walk(doc, 0, 0);
  return decorations;
}

export const ListStyleExtension = Extension.create({
  name: "listStyles",

  addGlobalAttributes() {
    return [
      {
        types: ["bulletList"],
        attributes: {
          listStyle: {
            default: null,
            parseHTML: (element) => listStyleFromElement(element, "bullet"),
            renderHTML: (attributes) => {
              const className = listStyleClass(attributes.listStyle);
              return className
                ? { role: "list", class: className }
                : { role: "list" };
            },
          },
        },
      },
      {
        types: ["orderedList"],
        attributes: {
          listStyle: {
            default: null,
            parseHTML: (element) => listStyleFromElement(element, "ordered"),
            renderHTML: (attributes) => {
              const className = listStyleClass(attributes.listStyle);
              return className
                ? { role: "list", class: className }
                : { role: "list" };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      toggleListFamily:
        (family) =>
        ({ tr }) => {
          const kind = mainListToggleKind(tr.doc, tr.selection, family);
          if (kind === "noop") return false;
          const analysis = analyzeListSelection(tr.doc, tr.selection);
          const targetType = listNodeType(tr.doc, family);
          if (kind === "remove") {
            return applyListOperations(tr, analysis, {
              targetType,
              style: null,
              removeLists: true,
            });
          }
          return applyListOperations(tr, analysis, {
            targetType,
            style: null,
            removeLists: false,
          });
        },
      applyListStyle:
        (style) =>
        ({ tr }) => {
          if (style !== null && !isListStyle(style)) return false;
          const analysis = analyzeListSelection(tr.doc, tr.selection);
          if (!analysis.lists.length && !analysis.plainBlocks.length) {
            return false;
          }
          if (style === null) {
            if (!analysis.lists.length) return false;
            const targetType = listNodeType(tr.doc, "bullet");
            return applyListOperations(tr, analysis, {
              targetType,
              style: null,
              removeLists: true,
            });
          }
          const family = listStyleFamily(style);
          const targetType = listNodeType(tr.doc, family);
          return applyListOperations(tr, analysis, {
            targetType,
            style,
            removeLists: false,
          });
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: undefined,
        props: {
          decorations(state) {
            return DecorationSet.create(
              state.doc,
              collectListDecorations(state.doc),
            );
          },
        },
      }),
    ];
  },
});

export function activeListStyleOf(
  value: unknown,
  family: ListFamily,
): BulletListStyle | OrderedListStyle | null {
  if (family === "bullet") {
    return isBulletListStyle(value) ? value : null;
  }
  return isOrderedListStyle(value) ? value : null;
}
