import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";

export interface SelectedParagraphBlock {
  pos: number;
  node: ProseMirrorNode;
}

function isFormatBlock(node: ProseMirrorNode): boolean {
  return node.type.name === "paragraph" || node.type.name === "heading";
}

/** Collect every selected paragraph/heading block, including nested ones. */
export function collectSelectedBlocks(
  state: EditorState,
): SelectedParagraphBlock[] {
  const { doc, selection } = state;
  const found = new Map<number, ProseMirrorNode>();
  for (const range of selection.ranges) {
    const from = range.$from.pos;
    const to = range.$to.pos;
    if (from === to) {
      for (let depth = range.$from.depth; depth > 0; depth -= 1) {
        const node = range.$from.node(depth);
        if (isFormatBlock(node)) {
          found.set(range.$from.before(depth), node);
          break;
        }
      }
      continue;
    }
    for (const endpoint of [range.$from, range.$to]) {
      for (let depth = endpoint.depth; depth > 0; depth -= 1) {
        const node = endpoint.node(depth);
        if (isFormatBlock(node)) {
          found.set(endpoint.before(depth), node);
          break;
        }
      }
    }
    doc.nodesBetween(from, to, (node, pos) => {
      if (!isFormatBlock(node)) return true;
      found.set(pos, node);
      return false;
    });
  }
  return [...found.entries()]
    .sort(([left], [right]) => left - right)
    .map(([pos, node]) => ({ pos, node }));
}

/** Selected paragraph/heading blocks (used by toolbar arms and dialog). */
export function selectedParagraphBlocks(
  editor: Editor,
): SelectedParagraphBlock[] {
  return collectSelectedBlocks(editor.state);
}
