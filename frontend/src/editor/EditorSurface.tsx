import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Editor } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconAlignCenter,
  IconAlignJustified,
  IconAlignLeft,
  IconAlignRight,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBlockquote,
  IconBold,
  IconBookmarks,
  IconBulb,
  IconCode,
  IconCodeblock,
  IconFlag,
  IconH1,
  IconH2,
  IconH3,
  IconH4,
  IconH5,
  IconH6,
  IconHeading,
  IconIndentDecrease,
  IconIndentIncrease,
  IconInfoCircle,
  IconItalic,
  IconLineHeight,
  IconLink,
  IconMenuDeep,
  IconMessageCircle,
  IconMinus,
  IconPhotoPlus,
  IconPilcrow,
  IconSkull,
  IconStrikethrough,
  IconUnderline,
  IconUnlink,
} from "@tabler/icons-react";
import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";

import { Button, Field, Input, Modal } from "../components/ui";
import { Admonition } from "./admonitionExtension";
import {
  ADMONITION_TYPES,
  admonitionNodeAttrs,
  canonicalizeAdmonitions,
  isAdmonitionKind,
  type AdmonitionKind,
} from "./admonitions";
import { ScriptoriumCodeBlock } from "./codeBlockExtension";
import { canonicalizeCodeBlocks } from "./codeLanguages";
import {
  ListStyleExtension,
  activeListStyleOf,
  mainListToggleKind,
} from "./listStyleExtension";
import {
  DEFAULT_BULLET_LIST_STYLE,
  DEFAULT_ORDERED_LIST_STYLE,
  canonicalizeListStyles,
  readRecentListStyles,
  recordRecentListStyle,
  type ListFamily,
  type ListStyle,
  type RecentListStyles,
} from "./listStyles";
import { ListStyleMenu } from "./ListStyleMenu";
import {
  ADDED_SPACE_AFTER_REM,
  ADDED_SPACE_BEFORE_REM,
  LINE_SPACING_PRESETS,
  PARAGRAPH_INDENT_STEP,
  canonicalizeParagraphFormat,
  hasExplicitPositiveSpacing,
  specialIndentKindOf,
  type ParagraphFormatValues,
  type SpecialIndentKind,
} from "./paragraphFormat";
import { ParagraphFormatDialog } from "./paragraphFormatDialog";
import {
  ParagraphFormatExtension,
  selectedParagraphBlocks,
  type SelectedParagraphBlock,
} from "./paragraphFormatExtension";
import { canonicalizeTextAlign, type TextAlign } from "./textAlign";
import { TextAlignExtension } from "./textAlignExtension";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const HEADING_OPTIONS = [
  { value: "1", label: "Heading 1", level: 1, icon: IconH1 },
  { value: "2", label: "Heading 2", level: 2, icon: IconH2 },
  { value: "3", label: "Heading 3", level: 3, icon: IconH3 },
  { value: "4", label: "Heading 4", level: 4, icon: IconH4 },
  { value: "5", label: "Heading 5", level: 5, icon: IconH5 },
  { value: "6", label: "Heading 6", level: 6, icon: IconH6 },
] as const;

const ADMONITION_ICONS: Record<AdmonitionKind, typeof IconMessageCircle> = {
  note: IconInfoCircle,
  seealso: IconBookmarks,
  tip: IconBulb,
  hint: IconBulb,
  important: IconFlag,
  attention: IconAlertTriangle,
  caution: IconAlertTriangle,
  warning: IconAlertTriangle,
  danger: IconSkull,
  error: IconAlertOctagon,
  admonition: IconMessageCircle,
};

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

function activeTextAlignOf(blocks: SelectedParagraphBlock[]): TextAlign | null {
  if (!blocks.length) return null;
  const alignments = blocks.map(({ node }) => {
    const value = node.attrs.textAlign;
    if (value === null || value === undefined || value === "left") {
      return "left" as const;
    }
    if (value === "center" || value === "right" || value === "justify") {
      return value;
    }
    return null;
  });
  const first = alignments[0];
  if (first === undefined || first === null) return null;
  return alignments.every((value) => value === first) ? first : null;
}

function canonicalizeEditorJson(json: unknown): unknown {
  return canonicalizeParagraphFormat(
    canonicalizeTextAlign(
      canonicalizeCodeBlocks(
        canonicalizeAdmonitions(canonicalizeListStyles(json)),
      ),
    ),
  );
}

function lineSpacingChoiceOf(blocks: SelectedParagraphBlock[]): string | null {
  if (!blocks.length) return null;
  const choices = blocks.map(({ node }) => {
    const present = [
      node.attrs.lineHeight,
      node.attrs.lineHeightAtLeast,
      node.attrs.lineHeightExact,
    ].filter(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    );
    if (present.length > 1) return null;
    if (present.length === 0) return "theme";
    const lineHeight = node.attrs.lineHeight;
    if (typeof lineHeight !== "number" || !Number.isFinite(lineHeight)) {
      return "custom";
    }
    const preset = LINE_SPACING_PRESETS.find((value) => value === lineHeight);
    return preset !== undefined ? String(preset) : "custom";
  });
  const first = choices[0];
  if (first === undefined || first === null) return null;
  return choices.every((choice) => choice === first) ? first : null;
}

function specialIndentChoiceOf(
  blocks: SelectedParagraphBlock[],
): SpecialIndentKind | null {
  if (!blocks.length) return null;
  const kinds = blocks.map(({ node }) =>
    specialIndentKindOf(node.attrs.textIndent),
  );
  const first = kinds[0];
  if (first === undefined) return null;
  return kinds.every((kind) => kind === first) ? first : null;
}

function activeAdmonitionOf(editor: Editor) {
  const { selection } = editor.state;
  for (let depth = selection.$from.depth; depth > 0; depth -= 1) {
    const node = selection.$from.node(depth);
    if (node.type.name !== "admonition") continue;
    const rawKind = node.attrs.kind;
    const kind: AdmonitionKind = isAdmonitionKind(rawKind) ? rawKind : "note";
    return { pos: selection.$from.before(depth), kind, node };
  }
  const selected = (
    selection as typeof selection & {
      node?: (typeof selection)["$from"]["parent"];
    }
  ).node;
  if (selected?.type.name === "admonition") {
    const rawKind = selected.attrs.kind;
    const kind: AdmonitionKind = isAdmonitionKind(rawKind) ? rawKind : "note";
    return { pos: selection.from, kind, node: selected };
  }
  return null;
}

function focusAdmonitionTitle(editor: Editor, pos: number): boolean {
  let scope: globalThis.Node | null = null;
  try {
    scope = editor.view.nodeDOM(pos);
  } catch {
    scope = null;
  }
  const root = scope instanceof HTMLElement ? scope : editor.view.dom;
  const input = root.querySelector<HTMLInputElement>(".admonition-title-input");
  if (!input) return false;
  input.focus();
  input.select();
  return true;
}

function nearestAdmonition(editor: Editor) {
  const selectionFrom = editor.state.selection.from;
  let bestPos = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== "admonition") return;
    const end = pos + node.nodeSize;
    const distance =
      selectionFrom < pos
        ? pos - selectionFrom
        : selectionFrom > end
          ? selectionFrom - end
          : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestPos = pos;
    }
  });
  return bestPos >= 0 ? { pos: bestPos } : null;
}

function nearestTextPosition(doc: Editor["state"]["doc"], pos: number) {
  let best: number | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  doc.descendants((node, offset) => {
    if (!node.isTextblock) return true;
    const start = offset + 1;
    const end = offset + node.nodeSize - 1;
    const candidate = Math.min(Math.max(pos, start), end);
    const distance = Math.abs(candidate - pos);
    const preferForward =
      distance === bestDistance &&
      best !== null &&
      candidate >= pos &&
      best < pos;
    if (distance < bestDistance || preferForward) {
      bestDistance = distance;
      best = candidate;
    }
    return false;
  });
  return best;
}

function ToolButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tool-button ${active ? "active" : ""}`.trim()}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function EditorSurface({
  initialContent,
  canEdit,
  saving,
  onSave,
  onChange,
  onDirtyChange,
  onUploadImage,
  floatingPanelControl,
}: {
  initialContent: unknown;
  canEdit: boolean;
  saving: boolean;
  onSave: (json: unknown) => void;
  onChange?: (json: unknown) => void;
  onDirtyChange: (dirty: boolean) => void;
  onUploadImage: (file: File) => Promise<string | null>;
  floatingPanelControl?: ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveRef = useRef(onSave);
  const changeRef = useRef(onChange);
  const dirtyRef = useRef(onDirtyChange);
  const focusAdmonitionTitleRef = useRef(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [paragraphOpen, setParagraphOpen] = useState(false);
  const [paragraphDialogBlocks, setParagraphDialogBlocks] = useState<
    SelectedParagraphBlock[]
  >([]);
  const [paragraphDialogSession, setParagraphDialogSession] = useState(0);
  const openingParagraphFromMenuRef = useRef(false);
  const headingDismissedOutsideRef = useRef(false);
  const admonitionDismissedOutsideRef = useRef(false);
  const specialIndentDismissedOutsideRef = useRef(false);
  const spacingDismissedOutsideRef = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [recentListStyles, setRecentListStyles] = useState<RecentListStyles>(
    () => readRecentListStyles(),
  );
  const [, forceRender] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    saveRef.current = onSave;
    changeRef.current = onChange;
    dirtyRef.current = onDirtyChange;
  }, [onSave, onChange, onDirtyChange]);

  useEffect(() => {
    if (!hostRef.current) return;
    const instance = new Editor({
      element: hostRef.current,
      editable: canEdit,
      extensions: [
        StarterKit.configure({
          codeBlock: false,
          heading: { levels: [1, 2, 3, 4, 5, 6] },
          link: {
            openOnClick: false,
            autolink: true,
            defaultProtocol: "https",
          },
        }),
        ScriptoriumCodeBlock,
        Admonition,
        TextAlignExtension,
        ParagraphFormatExtension,
        ListStyleExtension,
        Image.configure({
          inline: false,
          allowBase64: false,
          HTMLAttributes: { class: "editor-image" },
        }),
        Placeholder.configure({
          placeholder: canEdit
            ? "Start writing, or import an RST/MyST file…"
            : "This document has no content yet.",
        }),
      ],
      content: (initialContent as never) ?? EMPTY_DOC,
      editorProps: {
        attributes: {
          class: "tiptap",
          "aria-label": "Document body",
        },
        handleKeyDown: (_view, event) => {
          if (
            (event.metaKey || event.ctrlKey) &&
            event.key.toLowerCase() === "s"
          ) {
            event.preventDefault();
            saveRef.current(canonicalizeEditorJson(instance.getJSON()));
            return true;
          }
          return false;
        },
      },
      onUpdate: ({ editor: current }) => {
        dirtyRef.current(true);
        changeRef.current?.(canonicalizeEditorJson(current.getJSON()));
      },
    });
    setEditor(instance);
    return () => {
      instance.destroy();
      setEditor(null);
    };
  }, [canEdit]);

  useEffect(() => {
    if (!editor) return;
    const update = () => forceRender();
    editor.on("transaction", update);
    editor.on("selectionUpdate", update);
    return () => {
      editor.off("transaction", update);
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editor) return;
    setUploading(true);
    try {
      const blobUrl = await onUploadImage(file);
      if (blobUrl) {
        editor.chain().focus().setImage({ src: blobUrl, alt: file.name }).run();
      }
    } finally {
      setUploading(false);
    }
  };

  const openLink = () => {
    if (!editor) return;
    setLinkValue(String(editor.getAttributes("link").href ?? ""));
    setLinkOpen(true);
  };

  const applyLink = () => {
    if (!editor) return;
    const href = linkValue.trim();
    if (href) {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkOpen(false);
  };

  const activeHeading = editor?.isActive("heading")
    ? (editor.getAttributes("heading").level as number | undefined)
    : undefined;
  const activeHeadingOption =
    activeHeading !== undefined
      ? HEADING_OPTIONS.find(({ level }) => level === activeHeading)
      : undefined;
  const currentHeadingLabel = activeHeadingOption?.label ?? "Heading";
  const CurrentHeadingIcon = activeHeadingOption?.icon ?? IconHeading;
  const activeAdmonition = editor ? activeAdmonitionOf(editor) : null;
  const CurrentAdmonitionIcon = activeAdmonition
    ? ADMONITION_ICONS[activeAdmonition.kind]
    : IconMessageCircle;
  const activeBulletList = editor?.isActive("bulletList") ?? false;
  const activeOrderedList = editor?.isActive("orderedList") ?? false;
  const activeBulletStyle =
    editor && activeBulletList
      ? activeListStyleOf(
          editor.getAttributes("bulletList").listStyle,
          "bullet",
        )
      : null;
  const activeOrderedStyle =
    editor && activeOrderedList
      ? activeListStyleOf(
          editor.getAttributes("orderedList").listStyle,
          "ordered",
        )
      : null;
  const selectedBlocks = editor ? selectedParagraphBlocks(editor) : [];
  const activeTextAlign = activeTextAlignOf(selectedBlocks);
  const activeLineChoice = lineSpacingChoiceOf(selectedBlocks);
  const activeSpecialIndent = specialIndentChoiceOf(selectedBlocks);
  const spacingBeforeIsPositive =
    selectedBlocks.length > 0 &&
    selectedBlocks.every(({ node }) =>
      hasExplicitPositiveSpacing(node.attrs.spaceBefore),
    );
  const spacingAfterIsPositive =
    selectedBlocks.length > 0 &&
    selectedBlocks.every(({ node }) =>
      hasExplicitPositiveSpacing(node.attrs.spaceAfter),
    );
  const spaceBeforeLabel = spacingBeforeIsPositive
    ? "Remove Space Before Paragraph"
    : "Add Space Before Paragraph";
  const spaceAfterLabel = spacingAfterIsPositive
    ? "Remove Space After Paragraph"
    : "Add Space After Paragraph";

  const restoreEditorFocus = () => {
    if (editor && !editor.isDestroyed) editor.commands.focus();
  };

  const openParagraphDialog = () => {
    if (!editor) return;
    setParagraphDialogBlocks(selectedParagraphBlocks(editor));
    setParagraphDialogSession((session) => session + 1);
    setParagraphOpen(true);
  };

  const closeParagraphDialog = () => {
    setParagraphOpen(false);
  };

  const applyParagraphDialog = (attrs: ParagraphFormatValues) => {
    if (editor && Object.keys(attrs).length > 0) {
      editor.chain().focus().setParagraphFormat(attrs).run();
    } else {
      restoreEditorFocus();
    }
    setParagraphOpen(false);
  };

  const applyIndentDelta = (delta: number) => {
    if (!editor) return;
    editor.chain().focus().adjustParagraphIndent(delta).run();
  };

  const applySpecialIndent = (kind: string) => {
    if (!editor) return;
    if (kind !== "none" && kind !== "first" && kind !== "hanging") return;
    editor.chain().focus().setSpecialIndent(kind).run();
  };

  const applyLineSpacingChoice = (choice: string) => {
    if (!editor) return;
    if (choice === "theme") {
      editor
        .chain()
        .focus()
        .setParagraphFormat({
          lineHeight: null,
          lineHeightAtLeast: null,
          lineHeightExact: null,
        })
        .run();
      return;
    }
    const lineHeight = Number(choice);
    if (!Number.isFinite(lineHeight)) return;
    editor
      .chain()
      .focus()
      .setParagraphFormat({
        lineHeight,
        lineHeightAtLeast: null,
        lineHeightExact: null,
      })
      .run();
  };

  const toggleSpaceBefore = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setParagraphFormat({
        spaceBefore: spacingBeforeIsPositive ? 0 : ADDED_SPACE_BEFORE_REM,
      })
      .run();
  };

  const toggleSpaceAfter = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setParagraphFormat({
        spaceAfter: spacingAfterIsPositive ? 0 : ADDED_SPACE_AFTER_REM,
      })
      .run();
  };

  const openParagraphOptionsFromMenu = () => {
    openingParagraphFromMenuRef.current = true;
    openParagraphDialog();
  };

  const applyTextAlign = (alignment: TextAlign) => {
    if (!editor) return;
    if (alignment === "left") {
      editor.chain().focus().unsetTextAlign().run();
    } else {
      editor.chain().focus().setTextAlign(alignment).run();
    }
  };

  const rememberListStyle = (style: ListStyle) => {
    setRecentListStyles(recordRecentListStyle(style));
  };

  const handleToggleListDefault = (family: ListFamily) => {
    if (!editor) return;
    const kind = mainListToggleKind(
      editor.state.doc,
      editor.state.selection,
      family,
    );
    if (kind === "noop") return;
    editor.chain().focus().toggleListFamily(family).run();
    if (kind === "apply") {
      rememberListStyle(
        family === "bullet"
          ? DEFAULT_BULLET_LIST_STYLE
          : DEFAULT_ORDERED_LIST_STYLE,
      );
    }
  };

  const handleApplyListStyle = (style: ListStyle | null) => {
    if (!editor) return;
    const applied = editor.chain().focus().applyListStyle(style).run();
    if (applied && style !== null) rememberListStyle(style);
  };

  const applyHeading = (value: string) => {
    if (!editor) return;
    const level = Number(value);
    if (level >= 1 && level <= 6) {
      editor
        .chain()
        .focus()
        .setHeading({ level: level as HeadingLevel })
        .run();
    }
  };

  const applyAdmonitionKind = (value: string) => {
    if (!editor || !isAdmonitionKind(value)) return;
    const active = activeAdmonitionOf(editor);
    if (active) {
      if (active.kind === value) {
        focusAdmonitionTitleRef.current = value === "admonition";
        return;
      }
      const attrs = admonitionNodeAttrs(value);
      editor
        .chain()
        .command(({ tr }) => {
          const node = tr.doc.nodeAt(active.pos);
          if (!node || node.type.name !== "admonition") return false;
          tr.setNodeMarkup(active.pos, undefined, attrs);
          return true;
        })
        .run();
      focusAdmonitionTitleRef.current = value === "admonition";
      return;
    }

    const attrs = admonitionNodeAttrs(value);
    const inserted = editor
      .chain()
      .insertContent({
        type: "admonition",
        attrs,
        content: [{ type: "paragraph" }],
      })
      .run();
    if (inserted) {
      const target = nearestAdmonition(editor);
      if (target) {
        const inside = Math.min(target.pos + 2, editor.state.doc.content.size);
        editor.commands.setTextSelection(inside);
      }
    }
    focusAdmonitionTitleRef.current = value === "admonition";
  };

  const removeAdmonition = () => {
    if (!editor) return;
    const active = activeAdmonitionOf(editor);
    if (!active) return;
    focusAdmonitionTitleRef.current = false;
    const contentStart = active.pos + 1;
    const selectedFrom = editor.state.selection.from;
    const inside =
      selectedFrom >= contentStart &&
      selectedFrom <= contentStart + active.node.content.size;
    const relative = inside ? selectedFrom - contentStart : 0;
    const target = active.pos + relative;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(active.pos);
        if (!node || node.type.name !== "admonition") return false;
        tr.replaceWith(active.pos, active.pos + node.nodeSize, node.content);
        return true;
      })
      .run();
    const resolved = nearestTextPosition(editor.state.doc, target);
    if (resolved !== null) {
      editor.commands.setTextSelection(resolved);
    }
  };

  return (
    <div className="editor-shell">
      {canEdit && editor ? (
        <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
          <div className="tool-group">
            <DropdownMenu.Root
              modal={false}
              onOpenChange={(open) => {
                if (open) headingDismissedOutsideRef.current = false;
              }}
            >
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="heading-trigger"
                  aria-label="Heading level"
                  title={currentHeadingLabel}
                >
                  <CurrentHeadingIcon size={18} aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="heading-menu-content"
                  align="start"
                  sideOffset={4}
                  aria-label="Heading level"
                  onPointerDownOutside={() => {
                    headingDismissedOutsideRef.current = true;
                  }}
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (headingDismissedOutsideRef.current) {
                      headingDismissedOutsideRef.current = false;
                      return;
                    }
                    if (editor && !editor.isDestroyed) editor.commands.focus();
                  }}
                >
                  <DropdownMenu.RadioGroup
                    value={activeHeadingOption?.value ?? ""}
                    onValueChange={applyHeading}
                  >
                    {HEADING_OPTIONS.map((option) => {
                      const OptionIcon = option.icon;
                      return (
                        <DropdownMenu.RadioItem
                          key={option.value}
                          value={option.value}
                          className="heading-menu-item"
                          aria-label={option.label}
                          title={option.label}
                        >
                          <OptionIcon size={18} aria-hidden="true" />
                        </DropdownMenu.RadioItem>
                      );
                    })}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <ToolButton
              label="Paragraph"
              active={activeHeadingOption === undefined}
              onClick={() => editor.chain().focus().setParagraph().run()}
            >
              <IconPilcrow size={17} />
            </ToolButton>
            <DropdownMenu.Root
              modal={false}
              onOpenChange={(open) => {
                if (open) {
                  focusAdmonitionTitleRef.current = false;
                  admonitionDismissedOutsideRef.current = false;
                }
              }}
            >
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={`admonition-trigger ${
                    activeAdmonition ? "active" : ""
                  }`.trim()}
                  aria-label="Admonition"
                  title="Admonition"
                  data-kind={activeAdmonition?.kind}
                >
                  <CurrentAdmonitionIcon size={18} aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="admonition-menu-content"
                  align="start"
                  sideOffset={4}
                  aria-label="Admonition"
                  onPointerDownOutside={() => {
                    admonitionDismissedOutsideRef.current = true;
                  }}
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (admonitionDismissedOutsideRef.current) {
                      admonitionDismissedOutsideRef.current = false;
                      return;
                    }
                    if (!editor || editor.isDestroyed) return;
                    if (focusAdmonitionTitleRef.current) {
                      focusAdmonitionTitleRef.current = false;
                      const current = activeAdmonitionOf(editor);
                      if (
                        current &&
                        current.kind === "admonition" &&
                        focusAdmonitionTitle(editor, current.pos)
                      ) {
                        return;
                      }
                    }
                    editor.commands.focus();
                  }}
                >
                  <DropdownMenu.RadioGroup
                    value={activeAdmonition?.kind ?? ""}
                    onValueChange={applyAdmonitionKind}
                  >
                    {ADMONITION_TYPES.map((option) => {
                      const OptionIcon = ADMONITION_ICONS[option.kind];
                      return (
                        <DropdownMenu.RadioItem
                          key={option.kind}
                          value={option.kind}
                          className="admonition-menu-item"
                          aria-label={option.label}
                          title={option.label}
                        >
                          <OptionIcon size={18} aria-hidden="true" />
                          <span>{option.label}</span>
                        </DropdownMenu.RadioItem>
                      );
                    })}
                  </DropdownMenu.RadioGroup>
                  {activeAdmonition ? (
                    <>
                      <DropdownMenu.Separator className="admonition-menu-separator" />
                      <DropdownMenu.Item
                        className="admonition-menu-item admonition-remove-item"
                        aria-label="Remove admonition"
                        title="Remove admonition"
                        onSelect={removeAdmonition}
                      >
                        <IconUnlink size={18} aria-hidden="true" />
                        <span>Remove admonition</span>
                      </DropdownMenu.Item>
                    </>
                  ) : null}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
          <div className="tool-group" role="group" aria-label="Text alignment">
            <ToolButton
              label="Left align"
              active={activeTextAlign === "left"}
              onClick={() => applyTextAlign("left")}
            >
              <IconAlignLeft size={17} />
            </ToolButton>
            <ToolButton
              label="Center align"
              active={activeTextAlign === "center"}
              onClick={() => applyTextAlign("center")}
            >
              <IconAlignCenter size={17} />
            </ToolButton>
            <ToolButton
              label="Right align"
              active={activeTextAlign === "right"}
              onClick={() => applyTextAlign("right")}
            >
              <IconAlignRight size={17} />
            </ToolButton>
            <ToolButton
              label="Justify"
              active={activeTextAlign === "justify"}
              onClick={() => applyTextAlign("justify")}
            >
              <IconAlignJustified size={17} />
            </ToolButton>
          </div>
          <div
            className="tool-group"
            role="group"
            aria-label="Paragraph formatting"
          >
            <ToolButton
              label="Decrease paragraph indent"
              onClick={() => applyIndentDelta(-PARAGRAPH_INDENT_STEP)}
            >
              <IconIndentDecrease size={17} />
            </ToolButton>
            <ToolButton
              label="Increase paragraph indent"
              onClick={() => applyIndentDelta(PARAGRAPH_INDENT_STEP)}
            >
              <IconIndentIncrease size={17} />
            </ToolButton>
            <DropdownMenu.Root
              modal={false}
              onOpenChange={(open) => {
                if (open) specialIndentDismissedOutsideRef.current = false;
              }}
            >
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={`special-indent-trigger ${
                    activeSpecialIndent && activeSpecialIndent !== "none"
                      ? "active"
                      : ""
                  }`.trim()}
                  aria-label="Special indent"
                  title="Special indent"
                >
                  <IconMenuDeep size={18} aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="special-indent-menu-content"
                  align="start"
                  sideOffset={4}
                  aria-label="Special indent"
                  onPointerDownOutside={() => {
                    specialIndentDismissedOutsideRef.current = true;
                  }}
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (specialIndentDismissedOutsideRef.current) {
                      specialIndentDismissedOutsideRef.current = false;
                      return;
                    }
                    if (editor && !editor.isDestroyed) editor.commands.focus();
                  }}
                >
                  <DropdownMenu.RadioGroup
                    value={activeSpecialIndent ?? ""}
                    onValueChange={applySpecialIndent}
                  >
                    <DropdownMenu.RadioItem
                      value="none"
                      className="special-indent-menu-item"
                      aria-label="None"
                      title="None"
                    >
                      <span>None</span>
                    </DropdownMenu.RadioItem>
                    <DropdownMenu.RadioItem
                      value="first"
                      className="special-indent-menu-item"
                      aria-label="First Line"
                      title="First Line"
                    >
                      <span>First Line</span>
                    </DropdownMenu.RadioItem>
                    <DropdownMenu.RadioItem
                      value="hanging"
                      className="special-indent-menu-item"
                      aria-label="Hanging"
                      title="Hanging"
                    >
                      <span>Hanging</span>
                    </DropdownMenu.RadioItem>
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <DropdownMenu.Root
              modal={false}
              onOpenChange={(open) => {
                if (open) spacingDismissedOutsideRef.current = false;
              }}
            >
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={`line-spacing-trigger ${
                    activeLineChoice && activeLineChoice !== "theme"
                      ? "active"
                      : ""
                  }`.trim()}
                  aria-label="Line and paragraph spacing"
                  title="Line and paragraph spacing"
                >
                  <IconLineHeight size={18} aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="spacing-menu-content"
                  align="start"
                  sideOffset={4}
                  aria-label="Line and paragraph spacing"
                  onPointerDownOutside={() => {
                    spacingDismissedOutsideRef.current = true;
                  }}
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (spacingDismissedOutsideRef.current) {
                      spacingDismissedOutsideRef.current = false;
                      return;
                    }
                    if (openingParagraphFromMenuRef.current) {
                      openingParagraphFromMenuRef.current = false;
                      return;
                    }
                    if (editor && !editor.isDestroyed) editor.commands.focus();
                  }}
                >
                  <DropdownMenu.RadioGroup
                    value={activeLineChoice ?? ""}
                    onValueChange={applyLineSpacingChoice}
                  >
                    <DropdownMenu.RadioItem
                      value="theme"
                      className="spacing-menu-item"
                      aria-label="Theme default"
                      title="Theme default"
                    >
                      <span>Theme default</span>
                    </DropdownMenu.RadioItem>
                    {LINE_SPACING_PRESETS.map((preset) => {
                      const value = String(preset);
                      return (
                        <DropdownMenu.RadioItem
                          key={value}
                          value={value}
                          className="spacing-menu-item"
                          aria-label={value}
                          title={`Line spacing ${value}`}
                        >
                          <span>{value}</span>
                        </DropdownMenu.RadioItem>
                      );
                    })}
                  </DropdownMenu.RadioGroup>
                  <DropdownMenu.Separator className="spacing-menu-separator" />
                  <DropdownMenu.Item
                    className="spacing-menu-item"
                    aria-label={spaceBeforeLabel}
                    title={spaceBeforeLabel}
                    onSelect={toggleSpaceBefore}
                  >
                    <span>{spaceBeforeLabel}</span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="spacing-menu-item"
                    aria-label={spaceAfterLabel}
                    title={spaceAfterLabel}
                    onSelect={toggleSpaceAfter}
                  >
                    <span>{spaceAfterLabel}</span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="spacing-menu-separator" />
                  <DropdownMenu.Item
                    className="spacing-menu-item"
                    aria-label="Line Spacing Options…"
                    title="Line Spacing Options…"
                    onSelect={openParagraphOptionsFromMenu}
                  >
                    <span>Line Spacing Options…</span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
          <div className="tool-group">
            <ToolButton
              label="Bold"
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <IconBold size={17} />
            </ToolButton>
            <ToolButton
              label="Italic"
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <IconItalic size={17} />
            </ToolButton>
            <ToolButton
              label="Underline"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <IconUnderline size={17} />
            </ToolButton>
            <ToolButton
              label="Strikethrough"
              active={editor.isActive("strike")}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <IconStrikethrough size={17} />
            </ToolButton>
            <ToolButton
              label="Inline code"
              active={editor.isActive("code")}
              onClick={() => editor.chain().focus().toggleCode().run()}
            >
              <IconCode size={17} />
            </ToolButton>
          </div>
          <div className="tool-group">
            <ListStyleMenu
              family="bullet"
              active={activeBulletList}
              activeStyle={activeBulletStyle}
              recent={recentListStyles.bullet}
              onToggleDefault={() => handleToggleListDefault("bullet")}
              onApplyStyle={handleApplyListStyle}
              onRestoreFocus={restoreEditorFocus}
            />
            <ListStyleMenu
              family="ordered"
              active={activeOrderedList}
              activeStyle={activeOrderedStyle}
              recent={recentListStyles.ordered}
              onToggleDefault={() => handleToggleListDefault("ordered")}
              onApplyStyle={handleApplyListStyle}
              onRestoreFocus={restoreEditorFocus}
            />
            <ToolButton
              label="Block quote"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <IconBlockquote size={17} />
            </ToolButton>
            <ToolButton
              label="Code block"
              active={editor.isActive("codeBlock")}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <IconCodeblock size={17} />
            </ToolButton>
            <ToolButton
              label="Horizontal rule"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
            >
              <IconMinus size={17} />
            </ToolButton>
          </div>
          <div className="tool-group">
            <ToolButton
              label="Link"
              active={editor.isActive("link")}
              onClick={openLink}
            >
              <IconLink size={17} />
            </ToolButton>
            <ToolButton
              label={uploading ? "Uploading image…" : "Insert image"}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <IconPhotoPlus size={17} />
            </ToolButton>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
              hidden
              onChange={upload}
            />
          </div>
          <div className="tool-group tool-group-end">
            <ToolButton
              label="Undo"
              disabled={!editor.can().undo()}
              onClick={() => editor.chain().focus().undo().run()}
            >
              <IconArrowBackUp size={17} />
            </ToolButton>
            <ToolButton
              label="Redo"
              disabled={!editor.can().redo()}
              onClick={() => editor.chain().focus().redo().run()}
            >
              <IconArrowForwardUp size={17} />
            </ToolButton>
          </div>
        </div>
      ) : null}

      <div className="editor-viewport">
        {floatingPanelControl}
        <div className="editor-scroll">
          <div className="editor-page">
            <div ref={hostRef} />
          </div>
        </div>
      </div>

      {saving ? <div className="editor-saving">Saving…</div> : null}

      <Modal open={linkOpen} onOpenChange={setLinkOpen} title="Link">
        <Field label="URL" hint="Leave empty to remove the link.">
          <Input
            autoFocus
            value={linkValue}
            placeholder="https://example.com"
            onChange={(event) => setLinkValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
            }}
          />
        </Field>
        <div className="dialog-actions">
          <Button onClick={() => setLinkOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={applyLink}>
            Apply link
          </Button>
        </div>
      </Modal>

      <ParagraphFormatDialog
        key={paragraphDialogSession}
        open={paragraphOpen}
        initialBlocks={paragraphDialogBlocks}
        onApply={applyParagraphDialog}
        onCancel={closeParagraphDialog}
        onRestoreFocus={restoreEditorFocus}
      />
    </div>
  );
}
