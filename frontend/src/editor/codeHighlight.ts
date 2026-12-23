import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import {
  Plugin,
  PluginKey,
  type EditorState,
  type StateField,
  type Transaction,
} from "@tiptap/pm/state";
import type { Mapping } from "@tiptap/pm/transform";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import { api } from "../api/client";
import type { HighlightResponse, HighlightToken } from "../api/types";
import { isCodeLanguage, type CodeLanguageId } from "./codeLanguages";

/** Approved live-highlighting defaults (decision 0049). */
export const HIGHLIGHT_DEBOUNCE_MS = 120;
export const HIGHLIGHT_MAX_CODE_CHARS = 100_000;

interface CodeBlockEntry {
  id: number;
  pos: number;
  node: ProseMirrorNode;
  language: CodeLanguageId | null;
  code: string;
}

interface HighlightState {
  decorations: DecorationSet;
  blocks: CodeBlockEntry[];
  nextBlockId: number;
}

interface HighlightMeta {
  type: "set-block" | "clear-block";
  blockId: number;
  tokens?: HighlightToken[];
}

interface BlockSession {
  id: number;
  language: CodeLanguageId;
  code: string;
  timer: ReturnType<typeof setTimeout> | null;
  requestId: number;
  cancelled: boolean;
}

export const codeHighlightPluginKey = new PluginKey<HighlightState>(
  "scriptoriumCodeHighlight",
);

function highlightLanguage(value: unknown): CodeLanguageId | null {
  return isCodeLanguage(value) ? value : null;
}

function exceedsCodeCap(code: string): boolean {
  if (code.length <= HIGHLIGHT_MAX_CODE_CHARS) return false;
  let characters = 0;
  for (const _character of code) {
    characters += 1;
    if (characters > HIGHLIGHT_MAX_CODE_CHARS) return true;
  }
  return false;
}

function validTokenClass(value: unknown): value is string | null | undefined {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  return /^[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+)*$/.test(value);
}

function collectBlocks(
  doc: ProseMirrorNode,
  previous: readonly CodeBlockEntry[],
  mapping: Mapping | null,
  nextBlockId: number,
): { blocks: CodeBlockEntry[]; nextBlockId: number } {
  const preserved = new Map<number, number>();
  if (mapping) {
    for (const block of previous) {
      const mapped = mapping.mapResult(block.pos, 1);
      if (doc.nodeAt(mapped.pos) === block.node) {
        preserved.set(mapped.pos, block.id);
      }
    }
  }
  let nextId = nextBlockId;
  const blocks: CodeBlockEntry[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "codeBlock") return true;
    const id = preserved.get(pos) ?? nextId++;
    blocks.push({
      id,
      pos,
      node,
      language: highlightLanguage(node.attrs.language),
      code: node.textContent,
    });
    return false;
  });
  return { blocks, nextBlockId: nextId };
}

function specBlockId(spec: unknown): number | null {
  if (typeof spec !== "object" || spec === null) return null;
  const id = (spec as { blockId?: unknown }).blockId;
  return typeof id === "number" ? id : null;
}

function withoutBlockDecorations(
  decorations: DecorationSet,
  blockId: number,
): DecorationSet {
  const existing = decorations.find(
    undefined,
    undefined,
    (spec) => specBlockId(spec) === blockId,
  );
  return existing.length ? decorations.remove(existing) : decorations;
}

function buildBlockDecorations(
  entry: CodeBlockEntry,
  tokens: readonly HighlightToken[],
): Decoration[] {
  const decorations: Decoration[] = [];
  let offset = 0;
  for (const token of tokens) {
    const length = token.text.length;
    const cssClass = typeof token.class === "string" ? token.class.trim() : "";
    if (length > 0 && cssClass) {
      const from = entry.pos + 1 + offset;
      decorations.push(
        Decoration.inline(
          from,
          from + length,
          { class: cssClass },
          { blockId: entry.id },
        ),
      );
    }
    offset += length;
  }
  return decorations;
}

function tokensMatchCode(
  tokens: unknown,
  code: string,
): tokens is HighlightToken[] {
  if (!Array.isArray(tokens)) return false;
  let offset = 0;
  for (const token of tokens) {
    if (typeof token !== "object" || token === null) return false;
    const { text, class: cssClass } = token as {
      text?: unknown;
      class?: unknown;
    };
    if (typeof text !== "string") return false;
    if (!validTokenClass(cssClass)) return false;
    if (!code.startsWith(text, offset)) return false;
    offset += text.length;
  }
  return offset === code.length;
}

const highlightStateField: StateField<HighlightState> = {
  init(_config, state) {
    const { blocks, nextBlockId } = collectBlocks(state.doc, [], null, 1);
    return { decorations: DecorationSet.empty, blocks, nextBlockId };
  },
  apply(tr: Transaction, value: HighlightState): HighlightState {
    let blocks = value.blocks;
    let nextBlockId = value.nextBlockId;
    let decorations = value.decorations;

    if (tr.docChanged) {
      const collected = collectBlocks(
        tr.doc,
        value.blocks,
        tr.mapping,
        value.nextBlockId,
      );
      blocks = collected.blocks;
      nextBlockId = collected.nextBlockId;
      decorations = decorations.map(tr.mapping, tr.doc);
      const currentIds = new Set(blocks.map((block) => block.id));
      const all = decorations.find();
      const kept = all.filter((decoration) => {
        const id = specBlockId(decoration.spec);
        return id !== null && currentIds.has(id);
      });
      if (kept.length !== all.length) {
        decorations = DecorationSet.create(tr.doc, kept);
      }
    }

    const meta = tr.getMeta(codeHighlightPluginKey) as
      HighlightMeta | undefined;
    if (meta && (meta.type === "set-block" || meta.type === "clear-block")) {
      const entry = blocks.find((block) => block.id === meta.blockId);
      if (entry) {
        decorations = withoutBlockDecorations(decorations, meta.blockId);
        if (meta.type === "set-block" && Array.isArray(meta.tokens)) {
          const next = buildBlockDecorations(entry, meta.tokens);
          if (next.length) decorations = decorations.add(tr.doc, next);
        }
      }
    }

    if (
      blocks === value.blocks &&
      nextBlockId === value.nextBlockId &&
      decorations === value.decorations
    ) {
      return value;
    }
    return { decorations, blocks, nextBlockId };
  },
};

function createPluginView(view: EditorView) {
  const sessions = new Map<number, BlockSession>();
  let destroyed = false;

  const cancelSession = (session: BlockSession) => {
    session.cancelled = true;
    session.requestId += 1;
    if (session.timer !== null) {
      clearTimeout(session.timer);
      session.timer = null;
    }
  };

  const currentEntry = (blockId: number) =>
    codeHighlightPluginKey
      .getState(view.state)
      ?.blocks.find((block) => block.id === blockId);

  const dispatchMeta = (meta: HighlightMeta) => {
    if (destroyed || view.isDestroyed) return;
    view.dispatch(view.state.tr.setMeta(codeHighlightPluginKey, meta));
  };

  const requestBlock = (session: BlockSession) => {
    if (
      destroyed ||
      session.cancelled ||
      sessions.get(session.id) !== session ||
      view.isDestroyed
    ) {
      return;
    }
    const requestId = ++session.requestId;
    const { id, language, code } = session;
    const isCurrent = () =>
      !destroyed &&
      !view.isDestroyed &&
      !session.cancelled &&
      sessions.get(id) === session &&
      session.requestId === requestId;

    const clearPlain = () => {
      if (!isCurrent()) return;
      const entry = currentEntry(id);
      if (!entry || entry.language !== language || entry.code !== code) {
        return;
      }
      dispatchMeta({ type: "clear-block", blockId: id });
    };

    const onResponse = (response: HighlightResponse) => {
      if (!isCurrent()) return;
      const entry = currentEntry(id);
      if (!entry || entry.language !== language || entry.code !== code) {
        return;
      }
      if (
        !response ||
        typeof response !== "object" ||
        response.language !== language ||
        !tokensMatchCode(response.tokens, code)
      ) {
        clearPlain();
        return;
      }
      dispatchMeta({
        type: "set-block",
        blockId: id,
        tokens: response.tokens,
      });
    };

    void api.highlightCode(language, code).then(
      (response) => {
        try {
          onResponse(response);
        } catch {
          clearPlain();
        }
      },
      () => {
        clearPlain();
      },
    );
  };

  const reconcile = () => {
    const pluginState = codeHighlightPluginKey.getState(view.state);
    if (!pluginState) return;
    const currentIds = new Set(pluginState.blocks.map((block) => block.id));
    for (const [id, session] of [...sessions]) {
      if (!currentIds.has(id)) {
        cancelSession(session);
        sessions.delete(id);
      }
    }
    for (const entry of pluginState.blocks) {
      const existing = sessions.get(entry.id);
      if (existing) {
        if (
          existing.language === entry.language &&
          existing.code === entry.code &&
          (entry.language === null ||
            entry.code.length === 0 ||
            !exceedsCodeCap(entry.code))
        ) {
          continue;
        }
        cancelSession(existing);
        sessions.delete(entry.id);
      }
      if (
        entry.language === null ||
        entry.code.length === 0 ||
        exceedsCodeCap(entry.code)
      ) {
        continue;
      }
      const session: BlockSession = {
        id: entry.id,
        language: entry.language,
        code: entry.code,
        timer: null,
        requestId: 0,
        cancelled: false,
      };
      sessions.set(entry.id, session);
      session.timer = setTimeout(() => {
        session.timer = null;
        requestBlock(session);
      }, HIGHLIGHT_DEBOUNCE_MS);
    }
  };

  reconcile();

  return {
    update(nextView: EditorView, prevState: EditorState) {
      if (destroyed || prevState.doc === nextView.state.doc) return;
      reconcile();
    },
    destroy() {
      destroyed = true;
      for (const session of sessions.values()) cancelSession(session);
      sessions.clear();
    },
  };
}

export function createCodeHighlightPlugin(): Plugin<HighlightState> {
  return new Plugin<HighlightState>({
    key: codeHighlightPluginKey,
    state: highlightStateField,
    props: {
      decorations(state) {
        return (
          codeHighlightPluginKey.getState(state)?.decorations ??
          DecorationSet.empty
        );
      },
    },
    view: createPluginView,
  });
}
