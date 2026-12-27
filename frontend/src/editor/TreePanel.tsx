import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  IconChevronRight,
  IconFileText,
  IconFolder,
  IconGripVertical,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from "react";

import { ApiError, api } from "../api/client";
import type { TreeNode, TreeResponse } from "../api/types";
import {
  Button,
  ConfirmDialog,
  ErrorBanner,
  Field,
  IconButton,
  Input,
  Modal,
} from "../components/ui";
import { isSlug, slugify } from "../lib/format";
import { CONTENTS_PANEL_ID, PanelCollapseButton } from "./PanelToggle";
import {
  applyTreeMove,
  collectSubtreeIds,
  computeTreeMove,
  findTreeNode,
  flattenVisibleTree,
  type TreeDrop,
  type TreeDropPlacement,
} from "./treeMove";

const DROP_ZONE_PREFIX = "tree-drop";
const ROOT_DROP_ID = "root-end";

function zoneId(nodeId: string, placement: TreeDropPlacement): string {
  return `${DROP_ZONE_PREFIX}:${placement}:${nodeId}`;
}

function parseDropId(id: UniqueIdentifier): TreeDrop | null {
  const value = String(id);
  if (value === ROOT_DROP_ID) return { type: "root-end" };
  const [prefix, placement, nodeId, ...rest] = value.split(":");
  if (
    prefix !== DROP_ZONE_PREFIX ||
    rest.length > 0 ||
    !nodeId ||
    (placement !== "before" && placement !== "inside" && placement !== "after")
  ) {
    return null;
  }
  return { type: placement, targetId: nodeId };
}

function AddNodeDialog({
  grimoireId,
  parentId,
  open,
  onOpenChange,
  onCreated,
}: {
  grimoireId: string;
  parentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (node: TreeNode) => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [kind, setKind] = useState<"chapter" | "folio">("folio");
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () =>
      api.createNode(grimoireId, {
        parent_id: parentId,
        kind,
        title: title.trim(),
        slug,
      }),
    onSuccess: async (node) => {
      await queryClient.invalidateQueries({ queryKey: ["tree", grimoireId] });
      onOpenChange(false);
      setTitle("");
      setSlug("");
      setSlugTouched(false);
      setKind("folio");
      onCreated(node);
    },
    onError: (err) =>
      setError(
        err instanceof ApiError ? err.message : `Could not create ${kind}.`,
      ),
  });

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={kind === "chapter" ? "New chapter" : "New folio"}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          if (!title.trim() || !isSlug(slug)) {
            setError("A title and a valid slug are required.");
            return;
          }
          create.mutate();
        }}
      >
        <ErrorBanner message={error} />
        <Field label="Title">
          <Input
            autoFocus
            value={title}
            placeholder="Getting started"
            onChange={(event) => {
              const next = event.target.value;
              setTitle(next);
              if (!slugTouched) setSlug(slugify(next));
            }}
          />
        </Field>
        <Field label="Slug" hint="Lowercase letters, numbers, and hyphens.">
          <Input
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(slugify(event.target.value));
            }}
          />
        </Field>
        <Field
          label="Kind"
          hint="Folios are single pages; chapters group them. Either can contain nested chapters or folios."
        >
          <select
            className="input"
            value={kind}
            onChange={(event) => {
              setError(null);
              setKind(event.target.value as "chapter" | "folio");
            }}
          >
            <option value="folio">Folio</option>
            <option value="chapter">Chapter</option>
          </select>
        </Field>
        <div className="dialog-actions">
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={create.isPending}>
            {create.isPending ? "Creating…" : `Create ${kind}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function RenameNodeDialog({
  grimoireId,
  node,
  open,
  onOpenChange,
  onRenamed,
}: {
  grimoireId: string;
  node: TreeNode | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRenamed: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(node?.title ?? "");
  const [slug, setSlug] = useState(node?.slug ?? "");
  const [error, setError] = useState<string | null>(null);

  const rename = useMutation({
    mutationFn: () =>
      api.patchNode(grimoireId, node!.id, { title: title.trim(), slug }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tree", grimoireId] });
      onOpenChange(false);
      onRenamed();
    },
    onError: (err) =>
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not rename ${node?.kind ?? "node"}.`,
      ),
  });

  if (!node) return null;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Rename ${node.kind}`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          if (!title.trim() || !isSlug(slug)) {
            setError("A title and a valid slug are required.");
            return;
          }
          rename.mutate();
        }}
      >
        <ErrorBanner message={error} />
        <Field label="Title">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <Field
          label="Slug"
          hint={`Changing this changes the path of this ${node.kind}; old links redirect to the new path.`}
        >
          <Input
            value={slug}
            onChange={(event) => setSlug(slugify(event.target.value))}
          />
        </Field>
        <div className="dialog-actions">
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={rename.isPending}>
            {rename.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TreeDropZone({
  id,
  className,
  disabled,
}: {
  id: string;
  className: string;
  disabled: boolean;
}) {
  const { setNodeRef } = useDroppable({ id, disabled });
  return <div ref={setNodeRef} className={`tree-drop-zone ${className}`} />;
}

function RootDropArea({ active }: { active: boolean }) {
  const { setNodeRef } = useDroppable({ id: ROOT_DROP_ID });
  return (
    <div
      ref={setNodeRef}
      className={`tree-root-drop ${active ? "active" : ""}`.trim()}
    >
      Move to the end of the top level
    </div>
  );
}

function TreeDropZones({
  nodeId,
  disabledNodeIds,
}: {
  nodeId: string;
  disabledNodeIds: Set<string>;
}) {
  const disabled = disabledNodeIds.has(nodeId);
  return (
    <div className="tree-drop-zones" aria-hidden="true">
      <TreeDropZone
        id={zoneId(nodeId, "before")}
        className="tree-drop-before"
        disabled={disabled}
      />
      <TreeDropZone
        id={zoneId(nodeId, "inside")}
        className="tree-drop-inside"
        disabled={disabled}
      />
      <TreeDropZone
        id={zoneId(nodeId, "after")}
        className="tree-drop-after"
        disabled={disabled}
      />
    </div>
  );
}

interface DropHighlight {
  targetId: string;
  placement: TreeDropPlacement;
}

function NodeRow({
  node,
  depth,
  selectedId,
  canEdit,
  collapsedIds,
  activeDragSubtree,
  dragDisabled,
  keyboardSourceId,
  highlight,
  onToggle,
  onSelect,
  onAddChild,
  onRename,
  onDelete,
  onHandleKeyDown,
}: {
  node: TreeNode;
  depth: number;
  selectedId: string | null;
  canEdit: boolean;
  collapsedIds: Set<string>;
  activeDragSubtree: Set<string> | null;
  dragDisabled: boolean;
  keyboardSourceId: string | null;
  highlight: DropHighlight | null;
  onToggle: (nodeId: string) => void;
  onSelect: (node: TreeNode) => void;
  onAddChild: (node: TreeNode) => void;
  onRename: (node: TreeNode) => void;
  onDelete: (node: TreeNode) => void;
  onHandleKeyDown: (
    node: TreeNode,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => void;
}) {
  const hasChildren = node.children.length > 0;
  const expanded = !collapsedIds.has(node.id);
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } =
    useDraggable({
      id: node.id,
      data: { title: node.title, kind: node.kind },
      disabled: dragDisabled,
    });
  const placement =
    highlight?.targetId === node.id ? highlight.placement : null;
  const rowClasses = [
    "tree-row",
    selectedId === node.id ? "selected" : "",
    isDragging ? "dragging" : "",
    keyboardSourceId === node.id ? "keyboard-source" : "",
    placement ? `drop-${placement}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li>
      <div
        ref={setNodeRef}
        className={rowClasses}
        style={{ paddingLeft: `${4 + depth * 16}px` }}
      >
        {canEdit ? (
          <button
            ref={setActivatorNodeRef}
            type="button"
            className="tree-drag-handle"
            data-tree-drag-id={node.id}
            aria-label={`Move ${node.title}`}
            title={`Move ${node.title}`}
            onKeyDown={(event) => onHandleKeyDown(node, event)}
            {...attributes}
            {...listeners}
          >
            <IconGripVertical size={14} aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          className="tree-toggle"
          aria-label={expanded ? "Collapse children" : "Expand children"}
          disabled={!hasChildren}
          onClick={() => onToggle(node.id)}
        >
          <IconChevronRight
            size={14}
            className={expanded ? "chevron-open" : ""}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          className="tree-label"
          onClick={() => onSelect(node)}
        >
          {node.kind === "chapter" ? (
            <IconFolder size={16} aria-hidden="true" />
          ) : (
            <IconFileText size={16} aria-hidden="true" />
          )}
          <span>{node.title}</span>
        </button>
        {canEdit ? (
          <span className="tree-actions">
            <IconButton
              label={`Add chapter or folio inside ${node.title}`}
              onClick={() => onAddChild(node)}
            >
              <IconPlus size={14} aria-hidden="true" />
            </IconButton>
            <IconButton
              label={`Rename ${node.title}`}
              onClick={() => onRename(node)}
            >
              <IconPencil size={14} aria-hidden="true" />
            </IconButton>
            <IconButton
              label={`Delete ${node.title}`}
              onClick={() => onDelete(node)}
            >
              <IconTrash size={14} aria-hidden="true" />
            </IconButton>
          </span>
        ) : null}
        {canEdit && activeDragSubtree ? (
          <TreeDropZones nodeId={node.id} disabledNodeIds={activeDragSubtree} />
        ) : null}
      </div>
      {hasChildren && expanded ? (
        <ul className="tree-list">
          {node.children.map((child) => (
            <NodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              canEdit={canEdit}
              collapsedIds={collapsedIds}
              activeDragSubtree={activeDragSubtree}
              dragDisabled={dragDisabled}
              keyboardSourceId={keyboardSourceId}
              highlight={highlight}
              onToggle={onToggle}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onRename={onRename}
              onDelete={onDelete}
              onHandleKeyDown={onHandleKeyDown}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

interface KeyboardMoveState {
  sourceId: string;
  targetId: string;
  placement: TreeDropPlacement;
}

interface MoveVariables {
  nodeId: string;
  nodeTitle: string;
  nodeKind: TreeNode["kind"];
  parentId: string | null;
  position: number;
}

const PLACEMENTS: TreeDropPlacement[] = ["before", "inside", "after"];

export function TreePanel({
  grimoireId,
  nodes,
  selectedId,
  canEdit,
  panelCollapsed,
  onCollapsePanel,
  collapseButtonRef,
  onSelect,
  onChanged,
}: {
  grimoireId: string;
  nodes: TreeNode[];
  selectedId: string | null;
  canEdit: boolean;
  panelCollapsed: boolean;
  onCollapsePanel: () => void;
  collapseButtonRef?: Ref<HTMLButtonElement>;
  onSelect: (node: TreeNode) => void;
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [addParent, setAddParent] = useState<string | null | undefined>(
    undefined,
  );
  const [renameNode, setRenameNode] = useState<TreeNode | null>(null);
  const [deleteNode, setDeleteNode] = useState<TreeNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activeDragSubtree, setActiveDragSubtree] =
    useState<Set<string> | null>(null);
  const [hoveredDrop, setHoveredDrop] = useState<TreeDrop | null>(null);
  const [keyboardMove, setKeyboardMove] = useState<KeyboardMoveState | null>(
    null,
  );
  const [keyboardAnnouncement, setKeyboardAnnouncement] = useState("");
  const pendingFocusId = useRef<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
  );

  const remove = useMutation({
    mutationFn: () => api.deleteNode(grimoireId, deleteNode!.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tree", grimoireId] });
      setDeleteNode(null);
      onChanged();
    },
    onError: (err) =>
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not delete ${deleteNode?.kind ?? "node"}.`,
      ),
  });

  const move = useMutation({
    mutationFn: (variables: MoveVariables) =>
      api.patchNode(grimoireId, variables.nodeId, {
        parent_id: variables.parentId,
        position: variables.position,
      }),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ["tree", grimoireId] });
      const previous = queryClient.getQueryData<TreeResponse>([
        "tree",
        grimoireId,
      ]);
      if (previous) {
        queryClient.setQueryData<TreeResponse>(["tree", grimoireId], {
          ...previous,
          nodes: applyTreeMove(
            previous.nodes,
            variables.nodeId,
            variables.parentId,
            variables.position,
          ),
        });
      }
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["tree", grimoireId], context.previous);
      }
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not move ${variables.nodeTitle}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["tree", grimoireId] });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tree", grimoireId] });
      onChanged();
    },
  });

  useEffect(() => {
    const pendingId = pendingFocusId.current;
    if (!pendingId) return;
    const handle = document.querySelector<HTMLButtonElement>(
      `[data-tree-drag-id="${pendingId}"]`,
    );
    if (!handle) return;
    pendingFocusId.current = null;
    handle.focus();
  }, [nodes]);

  const toggleNode = (nodeId: string) => {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const describeDrop = (drop: TreeDrop): string => {
    if (drop.type === "root-end") return "at the end of the top level";
    const target = findTreeNode(nodes, drop.targetId);
    const title = target?.title ?? "item";
    if (drop.type === "inside") return `inside ${title}`;
    return `${drop.type} ${title}`;
  };

  const nodeTitle = (id: UniqueIdentifier): string =>
    findTreeNode(nodes, String(id))?.title ?? "item";

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nodeTitle(active.id)}.`,
    onDragOver: ({ active, over }) => {
      const drop = over ? parseDropId(over.id) : null;
      return drop
        ? `${nodeTitle(active.id)}: drop ${describeDrop(drop)}.`
        : undefined;
    },
    onDragEnd: ({ active, over }) => {
      const drop = over ? parseDropId(over.id) : null;
      return drop
        ? `Dropped ${nodeTitle(active.id)} ${describeDrop(drop)}.`
        : `Dropped ${nodeTitle(active.id)}.`;
    },
    onDragCancel: ({ active }) => `Move cancelled for ${nodeTitle(active.id)}.`,
  };

  const executeMove = (sourceId: string, drop: TreeDrop): string => {
    if (!canEdit || move.isPending) return "invalid";
    const source = findTreeNode(nodes, sourceId);
    if (!source) return "invalid";
    const request = computeTreeMove(nodes, sourceId, drop);
    if (!request) return "invalid";
    if (!request.changed) return "unchanged";
    setError(null);
    pendingFocusId.current = sourceId;
    if (drop.type === "inside") {
      setCollapsedIds((current) => {
        if (!current.has(drop.targetId)) return current;
        const next = new Set(current);
        next.delete(drop.targetId);
        return next;
      });
    }
    move.mutate({
      nodeId: sourceId,
      nodeTitle: source.title,
      nodeKind: source.kind,
      parentId: request.parentId,
      position: request.position,
    });
    return "moved";
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (!canEdit || move.isPending) return;
    const id = String(event.active.id);
    const source = findTreeNode(nodes, id);
    if (!source) return;
    setError(null);
    setActiveDragId(id);
    setActiveDragSubtree(collectSubtreeIds(source));
    setHoveredDrop(null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const drop = event.over ? parseDropId(event.over.id) : null;
    if (
      drop &&
      drop.type !== "root-end" &&
      activeDragSubtree?.has(drop.targetId)
    ) {
      setHoveredDrop(null);
      return;
    }
    setHoveredDrop(drop);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const sourceId = activeDragId ?? String(event.active.id);
    const drop = event.over ? parseDropId(event.over.id) : null;
    setActiveDragId(null);
    setActiveDragSubtree(null);
    setHoveredDrop(null);
    if (!drop) return;
    executeMove(sourceId, drop);
  };

  const handleDragCancel = () => {
    setActiveDragId(null);
    setActiveDragSubtree(null);
    setHoveredDrop(null);
  };

  const keyboardMessage = (state: KeyboardMoveState): string => {
    const source = findTreeNode(nodes, state.sourceId);
    const target = findTreeNode(nodes, state.targetId);
    return `Moving ${source?.title ?? "item"}. Target ${target?.title ?? "item"}; drop ${state.placement}. Use Up or Down for another target, Left or Right for before, inside, or after, Enter to drop, Escape to cancel.`;
  };

  const startKeyboardMove = (node: TreeNode) => {
    if (!canEdit || move.isPending) return;
    const subtree = collectSubtreeIds(node);
    const visible = flattenVisibleTree(nodes, collapsedIds);
    const sourceIndex = visible.findIndex((entry) => entry.node.id === node.id);
    const candidates = visible.filter((entry) => !subtree.has(entry.node.id));
    const next =
      candidates.find(
        (entry) =>
          visible.findIndex((item) => item.node.id === entry.node.id) >
          sourceIndex,
      ) ?? candidates[candidates.length - 1];
    if (!next) {
      setKeyboardAnnouncement(`No valid move target for ${node.title}.`);
      return;
    }
    const targetIndex = visible.findIndex(
      (entry) => entry.node.id === next.node.id,
    );
    const state: KeyboardMoveState = {
      sourceId: node.id,
      targetId: next.node.id,
      placement: targetIndex > sourceIndex ? "before" : "after",
    };
    setKeyboardMove(state);
    setKeyboardAnnouncement(keyboardMessage(state));
  };

  const cancelKeyboardMove = () => {
    setKeyboardMove(null);
    setKeyboardAnnouncement("Move cancelled.");
  };

  const handleHandleKeyDown = (
    node: TreeNode,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    if (!canEdit || move.isPending) return;
    if (!keyboardMove) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        startKeyboardMove(node);
      }
      return;
    }
    if (keyboardMove.sourceId !== node.id) return;

    if (event.key === "Escape") {
      event.preventDefault();
      cancelKeyboardMove();
      return;
    }
    if (event.key === "Tab") {
      cancelKeyboardMove();
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      const drop: TreeDrop = {
        type: keyboardMove.placement,
        targetId: keyboardMove.targetId,
      };
      const outcome = executeMove(node.id, drop);
      if (outcome === "moved") {
        setKeyboardMove(null);
        setKeyboardAnnouncement(`Moved ${node.title} ${describeDrop(drop)}.`);
      } else if (outcome === "unchanged") {
        setKeyboardAnnouncement(
          "That move would not change the order. Choose another target or press Escape to cancel.",
        );
      } else {
        setKeyboardAnnouncement(
          "That move is not allowed. Choose another target or press Escape to cancel.",
        );
      }
      return;
    }

    const subtree = collectSubtreeIds(node);
    const candidates = flattenVisibleTree(nodes, collapsedIds).filter(
      (entry) => !subtree.has(entry.node.id),
    );
    if (!candidates.length) return;
    const currentIndex = candidates.findIndex(
      (entry) => entry.node.id === keyboardMove.targetId,
    );
    let nextIndex = currentIndex >= 0 ? currentIndex : 0;
    let nextPlacement = keyboardMove.placement;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      nextIndex = (nextIndex + 1) % candidates.length;
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      nextIndex = (nextIndex - 1 + candidates.length) % candidates.length;
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const currentPlacement = PLACEMENTS.indexOf(nextPlacement);
      const delta = event.key === "ArrowRight" ? 1 : -1;
      nextPlacement =
        PLACEMENTS[
          (currentPlacement + delta + PLACEMENTS.length) % PLACEMENTS.length
        ] ?? "inside";
    } else {
      return;
    }

    const target = candidates[nextIndex];
    if (!target) return;
    const nextState: KeyboardMoveState = {
      sourceId: node.id,
      targetId: target.node.id,
      placement: nextPlacement,
    };
    setKeyboardMove(nextState);
    setKeyboardAnnouncement(keyboardMessage(nextState));
  };

  const highlight: DropHighlight | null = keyboardMove
    ? {
        targetId: keyboardMove.targetId,
        placement: keyboardMove.placement,
      }
    : hoveredDrop && hoveredDrop.type !== "root-end"
      ? { targetId: hoveredDrop.targetId, placement: hoveredDrop.type }
      : null;

  const activeDragNode = activeDragId
    ? findTreeNode(nodes, activeDragId)
    : null;
  const dragDisabled = !canEdit || move.isPending || keyboardMove !== null;
  const rootDropHighlight = hoveredDrop?.type === "root-end";

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To move a chapter or folio, use its Move handle. Press Space or Enter for keyboard move mode; use Up and Down to choose a target, Left and Right to choose before, inside, or after, then Space or Enter to drop. Press Escape to cancel.",
        },
      }}
    >
      <aside
        id={CONTENTS_PANEL_ID}
        className={`tree-panel ${activeDragSubtree ? "is-dragging" : ""}`.trim()}
      >
        <div className="tree-head">
          <h2>Contents</h2>
          <div className="tree-head-actions">
            {canEdit ? (
              <IconButton
                label="Add top-level chapter or folio"
                onClick={() => setAddParent(null)}
              >
                <IconPlus size={17} aria-hidden="true" />
              </IconButton>
            ) : null}
            <PanelCollapseButton
              expanded={!panelCollapsed}
              onClick={onCollapsePanel}
              buttonRef={collapseButtonRef}
            />
          </div>
        </div>
        <div className="tree-body">
          <ErrorBanner message={error} />
          <div className="sr-only" role="status" aria-live="polite">
            {keyboardAnnouncement}
          </div>
          {nodes.length ? (
            <ul className="tree-list">
              {nodes.map((node) => (
                <NodeRow
                  key={node.id}
                  node={node}
                  depth={0}
                  selectedId={selectedId}
                  canEdit={canEdit}
                  collapsedIds={collapsedIds}
                  activeDragSubtree={activeDragSubtree}
                  dragDisabled={dragDisabled}
                  keyboardSourceId={keyboardMove?.sourceId ?? null}
                  highlight={highlight}
                  onToggle={toggleNode}
                  onSelect={onSelect}
                  onAddChild={(parent) => setAddParent(parent.id)}
                  onRename={(target) => setRenameNode(target)}
                  onDelete={(target) => setDeleteNode(target)}
                  onHandleKeyDown={handleHandleKeyDown}
                />
              ))}
            </ul>
          ) : (
            <p className="muted small tree-empty">
              No chapters or folios yet. Add a chapter or folio to start
              writing.
            </p>
          )}
          {canEdit && activeDragSubtree ? (
            <RootDropArea active={rootDropHighlight} />
          ) : null}
        </div>

        <AddNodeDialog
          key={addParent ?? "root"}
          grimoireId={grimoireId}
          parentId={addParent ?? null}
          open={addParent !== undefined}
          onOpenChange={(open) => {
            if (!open) setAddParent(undefined);
          }}
          onCreated={(node) => {
            onChanged();
            onSelect(node);
          }}
        />
        <RenameNodeDialog
          key={renameNode?.id ?? "none"}
          grimoireId={grimoireId}
          node={renameNode}
          open={Boolean(renameNode)}
          onOpenChange={(open) => {
            if (!open) setRenameNode(null);
          }}
          onRenamed={onChanged}
        />
        <ConfirmDialog
          open={Boolean(deleteNode)}
          onOpenChange={(open) => {
            if (!open) setDeleteNode(null);
          }}
          title={`Delete ${deleteNode?.kind ?? "node"}`}
          message={
            deleteNode
              ? `Delete “${deleteNode.title}”? A ${deleteNode.kind} cannot be deleted while it still contains nested nodes or a saved document.`
              : ""
          }
          confirmLabel={`Delete ${deleteNode?.kind ?? "node"}`}
          destructive
          busy={remove.isPending}
          onConfirm={() => remove.mutate()}
        />
      </aside>
      <DragOverlay dropAnimation={null}>
        {activeDragNode ? (
          <div className="tree-drag-overlay">
            {activeDragNode.kind === "chapter" ? (
              <IconFolder size={16} aria-hidden="true" />
            ) : (
              <IconFileText size={16} aria-hidden="true" />
            )}
            <span>{activeDragNode.title}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
