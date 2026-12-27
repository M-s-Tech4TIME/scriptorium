import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
} from "@tabler/icons-react";
import type { Ref } from "react";

export const CONTENTS_PANEL_ID = "editor-contents-panel";

export function PanelCollapseButton({
  expanded,
  onClick,
  buttonRef,
}: {
  expanded: boolean;
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="panel-toggle panel-collapse-toggle"
      aria-label="Collapse the contents panel"
      title="Collapse the contents panel"
      aria-expanded={expanded}
      aria-controls={CONTENTS_PANEL_ID}
      onClick={onClick}
    >
      <IconLayoutSidebarLeftCollapse size={18} aria-hidden="true" />
    </button>
  );
}

export function PanelExpandButton({
  onClick,
  buttonRef,
}: {
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="panel-toggle panel-expand-toggle"
      aria-label="Expand the contents panel"
      title="Expand the contents panel"
      aria-expanded="false"
      aria-controls={CONTENTS_PANEL_ID}
      onClick={onClick}
    >
      <IconLayoutSidebarLeftExpand size={18} aria-hidden="true" />
    </button>
  );
}
