import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  IconChevronDown,
  IconList,
  IconListNumbers,
} from "@tabler/icons-react";
import { useRef } from "react";

import {
  BULLET_LIST_STYLES,
  ORDERED_LIST_STYLES,
  isListStyle,
  listStyleFamily,
  listStyleLabel,
  listStylePreview,
  type ListFamily,
  type ListStyle,
} from "./listStyles";

const BULLET_TOKENS: readonly ListStyle[] = BULLET_LIST_STYLES.map(
  (style) => style.token,
);
const ORDERED_TOKENS: readonly ListStyle[] = ORDERED_LIST_STYLES.map(
  (style) => style.token,
);

function StyleMenuItem({ style }: { style: ListStyle }) {
  const label = listStyleLabel(style);
  const isBullet = listStyleFamily(style) === "bullet";
  return (
    <DropdownMenu.RadioItem
      value={style}
      className={`list-style-menu-item list-style-menu-item-${listStyleFamily(style)}`}
      aria-label={label}
      title={label}
    >
      <span
        aria-hidden="true"
        className={`list-style-preview${
          isBullet
            ? ` list-style-preview-bullet list-style-preview-${style}`
            : ""
        }`}
      >
        {isBullet ? null : listStylePreview(style)}
      </span>
    </DropdownMenu.RadioItem>
  );
}

export function ListStyleMenu({
  family,
  active,
  activeStyle,
  recent,
  onToggleDefault,
  onApplyStyle,
  onRestoreFocus,
}: {
  family: ListFamily;
  active: boolean;
  activeStyle: ListStyle | null;
  recent: readonly ListStyle[];
  onToggleDefault: () => void;
  onApplyStyle: (style: ListStyle | null) => void;
  onRestoreFocus: () => void;
}) {
  const dismissedOutsideRef = useRef(false);
  const menuLabel =
    family === "bullet" ? "Bullet list styles" : "Numbered list styles";
  const libraryLabel =
    family === "bullet" ? "Bullet Library" : "Numbering Library";
  const mainLabel = family === "bullet" ? "Bullet list" : "Numbered list";
  const library = family === "bullet" ? BULLET_TOKENS : ORDERED_TOKENS;
  const recentStyles = recent.filter(
    (style) => listStyleFamily(style) === family,
  );
  const menuValue = activeStyle ?? "";

  const handleValueChange = (value: string) => {
    if (isListStyle(value)) onApplyStyle(value);
  };

  return (
    <DropdownMenu.Root
      modal={false}
      onOpenChange={(open) => {
        if (open) dismissedOutsideRef.current = false;
      }}
    >
      <div className={`list-split-button${active ? " active" : ""}`}>
        <button
          type="button"
          className={`tool-button list-main-button ${active ? "active" : ""}`.trim()}
          aria-label={mainLabel}
          title={mainLabel}
          aria-pressed={active}
          onClick={onToggleDefault}
        >
          {family === "bullet" ? (
            <IconList size={17} aria-hidden="true" />
          ) : (
            <IconListNumbers size={17} aria-hidden="true" />
          )}
        </button>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="list-style-trigger"
            aria-label={menuLabel}
            title={menuLabel}
          >
            <IconChevronDown size={12} aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
      </div>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={`list-style-menu-content list-style-menu-${family}`}
          align="start"
          sideOffset={4}
          aria-label={menuLabel}
          onPointerDownOutside={() => {
            dismissedOutsideRef.current = true;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (dismissedOutsideRef.current) {
              dismissedOutsideRef.current = false;
              return;
            }
            onRestoreFocus();
          }}
        >
          {recentStyles.length > 0 ? (
            <>
              <DropdownMenu.Label className="list-style-menu-label">
                Recent
              </DropdownMenu.Label>
              <DropdownMenu.RadioGroup
                value={menuValue}
                onValueChange={handleValueChange}
                aria-label="Recent"
                className={`list-style-grid list-style-grid-${family}`}
              >
                {recentStyles.map((style) => (
                  <StyleMenuItem key={`recent-${style}`} style={style} />
                ))}
              </DropdownMenu.RadioGroup>
              <DropdownMenu.Separator className="list-style-menu-separator" />
            </>
          ) : null}
          <DropdownMenu.Label className="list-style-menu-label">
            {libraryLabel}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={menuValue}
            onValueChange={handleValueChange}
            aria-label={libraryLabel}
            className={`list-style-grid list-style-grid-${family}`}
          >
            {library.map((style) => (
              <StyleMenuItem key={style} style={style} />
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="list-style-menu-separator" />
          <DropdownMenu.Item
            className="list-style-none-item"
            aria-label="None"
            title="None"
            onSelect={() => onApplyStyle(null)}
          >
            <span>None</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
