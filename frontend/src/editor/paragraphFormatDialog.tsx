import { useRef, useState } from "react";

import { Button, Field, Input, Modal } from "../components/ui";
import {
  DEFAULT_SPECIAL_INDENT_REM,
  LINE_SPACING_PRESETS,
  formatValueText,
  type ParagraphFormatAttr,
  type ParagraphFormatValues,
} from "./paragraphFormat";
import type { SelectedParagraphBlock } from "./paragraphFormatExtension";

type SpecialKind = "none" | "first" | "hanging";
type SpecialValue = SpecialKind | "mixed";
type LineChoice =
  "theme" | "1" | "1.15" | "1.5" | "2" | "2.5" | "3" | "custom" | "mixed";

interface TextFieldState {
  value: string;
  mixed: boolean;
}

interface FormState {
  beforeText: TextFieldState;
  afterText: TextFieldState;
  special: SpecialValue;
  by: TextFieldState;
  spaceBefore: TextFieldState;
  spaceAfter: TextFieldState;
  lineChoice: LineChoice;
  customLine: string;
  edited: Set<ParagraphFormatAttr>;
}

type ErrorField =
  | "beforeText"
  | "afterText"
  | "by"
  | "spaceBefore"
  | "spaceAfter"
  | "customLine";

type Summary<T> = { mixed: true } | { mixed: false; value: T };

function summarize<T>(values: T[], empty: T): Summary<T> {
  if (values.length === 0) return { mixed: false, value: empty };
  const first = values[0] as T;
  for (const value of values) {
    if (!Object.is(value, first)) return { mixed: true };
  }
  return { mixed: false, value: first };
}

function readNumericAttr(
  node: SelectedParagraphBlock["node"],
  attr: ParagraphFormatAttr,
): number | null {
  const raw = node.attrs[attr];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

function buildInitialForm(blocks: SelectedParagraphBlock[]): FormState {
  const beforeValues = blocks.map(
    ({ node }) => readNumericAttr(node, "indentStart") ?? 0,
  );
  const afterValues = blocks.map(
    ({ node }) => readNumericAttr(node, "indentEnd") ?? 0,
  );
  const before = summarize(beforeValues, 0);
  const after = summarize(afterValues, 0);

  const textIndentValues = blocks.map(({ node }) => {
    const value = readNumericAttr(node, "textIndent");
    return value === 0 ? null : value;
  });
  const specialKinds = textIndentValues.map<SpecialKind>((value) =>
    value === null ? "none" : value > 0 ? "first" : "hanging",
  );
  const specialSummary = summarize<SpecialKind>(specialKinds, "none");
  let special: SpecialValue;
  let by: TextFieldState;
  if (specialSummary.mixed) {
    special = "mixed";
    by = { value: "", mixed: true };
  } else if (specialSummary.value === "none") {
    special = "none";
    by = { value: "", mixed: false };
  } else {
    special = specialSummary.value;
    const magnitudes = textIndentValues.map((value) =>
      value === null ? null : Math.abs(value),
    );
    const magnitude = summarize<number | null>(magnitudes, null);
    by = magnitude.mixed
      ? { value: "", mixed: true }
      : magnitude.value === null
        ? { value: "", mixed: false }
        : { value: formatValueText(magnitude.value), mixed: false };
  }

  const readSpace = (attr: "spaceBefore" | "spaceAfter"): TextFieldState => {
    const summary = summarize<number | null>(
      blocks.map(({ node }) => readNumericAttr(node, attr)),
      null,
    );
    if (summary.mixed) return { value: "", mixed: true };
    if (summary.value === null) return { value: "", mixed: false };
    return { value: formatValueText(summary.value), mixed: false };
  };

  const lineSummary = summarize<number | null>(
    blocks.map(({ node }) => readNumericAttr(node, "lineHeight")),
    null,
  );
  let lineChoice: LineChoice;
  let customLine = "";
  if (lineSummary.mixed) {
    lineChoice = "mixed";
  } else if (lineSummary.value === null) {
    lineChoice = "theme";
  } else {
    const preset = LINE_SPACING_PRESETS.find(
      (value) => value === lineSummary.value,
    );
    if (preset !== undefined) {
      lineChoice = String(preset) as LineChoice;
    } else {
      lineChoice = "custom";
      customLine = formatValueText(lineSummary.value);
    }
  }

  return {
    beforeText: before.mixed
      ? { value: "", mixed: true }
      : { value: formatValueText(before.value), mixed: false },
    afterText: after.mixed
      ? { value: "", mixed: true }
      : { value: formatValueText(after.value), mixed: false },
    special,
    by,
    spaceBefore: readSpace("spaceBefore"),
    spaceAfter: readSpace("spaceAfter"),
    lineChoice,
    customLine,
    edited: new Set(),
  };
}

const DECIMAL_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const INDENT_MESSAGE = "Enter a value from 0 to 6 rem in 0.25 rem steps.";
const BY_MESSAGE = "Enter a value from 0.25 to 4 rem in 0.25 rem steps.";
const SPACE_MESSAGE = "Enter a value from 0 to 4 rem in 0.25 rem steps.";
const LINE_MESSAGE = "Enter a value from 1 to 3 in 0.05 steps.";

type ParsedGrid = { value: number } | { error: string };

function parseGrid(
  raw: string,
  min: number,
  max: number,
  step: number,
  message: string,
): ParsedGrid {
  const text = raw.trim();
  if (!DECIMAL_RE.test(text)) return { error: message };
  const number = Number(text);
  if (!Number.isFinite(number)) return { error: message };
  if (number < min - 1e-9 || number > max + 1e-9) return { error: message };
  const units = number / step;
  if (Math.abs(units - Math.round(units)) > 1e-9) return { error: message };
  const value = Number((Math.round(units) * step).toFixed(4));
  return { value: value === 0 ? 0 : value };
}

function parseOptionalSpace(raw: string): ParsedGrid | { value: null } {
  if (raw.trim() === "") return { value: null };
  return parseGrid(raw, 0, 4, 0.25, SPACE_MESSAGE);
}

function validateForm(form: FormState): {
  errors: Partial<Record<ErrorField, string>>;
  updates: ParagraphFormatValues;
} {
  const errors: Partial<Record<ErrorField, string>> = {};
  const updates: ParagraphFormatValues = {};

  if (form.edited.has("indentStart")) {
    const parsed = parseGrid(form.beforeText.value, 0, 6, 0.25, INDENT_MESSAGE);
    if ("error" in parsed) errors.beforeText = parsed.error;
    else updates.indentStart = parsed.value === 0 ? null : parsed.value;
  }
  if (form.edited.has("indentEnd")) {
    const parsed = parseGrid(form.afterText.value, 0, 6, 0.25, INDENT_MESSAGE);
    if ("error" in parsed) errors.afterText = parsed.error;
    else updates.indentEnd = parsed.value === 0 ? null : parsed.value;
  }
  if (form.edited.has("textIndent")) {
    if (form.special === "none") {
      updates.textIndent = null;
    } else if (form.special === "first" || form.special === "hanging") {
      const parsed = parseGrid(form.by.value, 0.25, 4, 0.25, BY_MESSAGE);
      if ("error" in parsed) errors.by = parsed.error;
      else {
        updates.textIndent =
          form.special === "first" ? parsed.value : -parsed.value;
      }
    }
  }
  if (form.edited.has("spaceBefore")) {
    const parsed = parseOptionalSpace(form.spaceBefore.value);
    if ("error" in parsed) errors.spaceBefore = parsed.error;
    else updates.spaceBefore = parsed.value;
  }
  if (form.edited.has("spaceAfter")) {
    const parsed = parseOptionalSpace(form.spaceAfter.value);
    if ("error" in parsed) errors.spaceAfter = parsed.error;
    else updates.spaceAfter = parsed.value;
  }
  if (form.edited.has("lineHeight")) {
    if (form.lineChoice === "theme") {
      updates.lineHeight = null;
    } else if (form.lineChoice === "custom") {
      const parsed = parseGrid(form.customLine, 1, 3, 0.05, LINE_MESSAGE);
      if ("error" in parsed) errors.customLine = parsed.error;
      else updates.lineHeight = parsed.value;
    } else if (form.lineChoice !== "mixed") {
      updates.lineHeight = Number(form.lineChoice);
    }
  }
  return { errors, updates };
}

function addEdit(
  edited: Set<ParagraphFormatAttr>,
  attr: ParagraphFormatAttr,
): Set<ParagraphFormatAttr> {
  if (edited.has(attr)) return edited;
  const next = new Set(edited);
  next.add(attr);
  return next;
}

export interface ParagraphFormatDialogProps {
  open: boolean;
  initialBlocks: SelectedParagraphBlock[];
  onApply: (attrs: ParagraphFormatValues) => void;
  onCancel: () => void;
  onRestoreFocus: () => void;
}

export function ParagraphFormatDialog({
  open,
  initialBlocks,
  onApply,
  onCancel,
  onRestoreFocus,
}: ParagraphFormatDialogProps) {
  const beforeTextRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() =>
    buildInitialForm(initialBlocks),
  );
  const { errors, updates } = validateForm(form);
  const hasErrors = Object.keys(errors).length > 0;

  const handleCancel = () => {
    onCancel();
  };

  const handleReset = () => {
    setForm({
      beforeText: { value: "0", mixed: false },
      afterText: { value: "0", mixed: false },
      special: "none",
      by: { value: "", mixed: false },
      spaceBefore: { value: "", mixed: false },
      spaceAfter: { value: "", mixed: false },
      lineChoice: "theme",
      customLine: "",
      edited: new Set([
        "indentStart",
        "indentEnd",
        "textIndent",
        "spaceBefore",
        "spaceAfter",
        "lineHeight",
      ]),
    });
  };

  const handleApply = () => {
    if (hasErrors) return;
    onApply(updates);
  };

  const setText = (
    field: "beforeText" | "afterText" | "spaceBefore" | "spaceAfter",
    attr: ParagraphFormatAttr,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: { value, mixed: false },
      edited: addEdit(previous.edited, attr),
    }));
  };

  const handleSpecialChange = (value: SpecialKind) => {
    setForm((previous) => {
      const edited = addEdit(previous.edited, "textIndent");
      if (value === "none") {
        return {
          ...previous,
          special: "none",
          by: { value: "", mixed: false },
          edited,
        };
      }
      const defaultBy = formatValueText(DEFAULT_SPECIAL_INDENT_REM);
      const byValue =
        previous.by.mixed || previous.by.value.trim() === ""
          ? defaultBy
          : previous.by.value;
      return {
        ...previous,
        special: value,
        by: { value: byValue, mixed: false },
        edited,
      };
    });
  };

  const handleByChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      by: { value, mixed: false },
      edited: addEdit(previous.edited, "textIndent"),
    }));
  };

  const handleLineChoiceChange = (raw: string) => {
    const choice = raw as LineChoice;
    setForm((previous) => {
      let customLine = previous.customLine;
      if (choice === "custom" && customLine.trim() === "") {
        if (
          previous.lineChoice === "1" ||
          previous.lineChoice === "1.15" ||
          previous.lineChoice === "1.5" ||
          previous.lineChoice === "2" ||
          previous.lineChoice === "2.5" ||
          previous.lineChoice === "3"
        ) {
          customLine = previous.lineChoice;
        } else {
          customLine = "1";
        }
      }
      return {
        ...previous,
        lineChoice: choice,
        customLine,
        edited: addEdit(previous.edited, "lineHeight"),
      };
    });
  };

  const errorNode = (field: ErrorField) => {
    const message = errors[field];
    return message ? (
      <span className="field-error" role="alert">
        {message}
      </span>
    ) : null;
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) handleCancel();
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        beforeTextRef.current?.focus();
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        onRestoreFocus();
      }}
      title="Paragraph formatting"
    >
      <section
        className="paragraph-dialog-section"
        aria-labelledby="paragraph-indentation-title"
      >
        <h3
          className="paragraph-dialog-section-title"
          id="paragraph-indentation-title"
        >
          Indentation
        </h3>
        <div className="paragraph-dialog-grid">
          <Field label="Before text">
            <Input
              ref={beforeTextRef}
              value={form.beforeText.mixed ? "" : form.beforeText.value}
              placeholder={form.beforeText.mixed ? "Mixed" : "0"}
              aria-invalid={Boolean(errors.beforeText)}
              onChange={(event) =>
                setText("beforeText", "indentStart", event.target.value)
              }
            />
            {errorNode("beforeText")}
          </Field>
          <Field label="After text">
            <Input
              value={form.afterText.mixed ? "" : form.afterText.value}
              placeholder={form.afterText.mixed ? "Mixed" : "0"}
              aria-invalid={Boolean(errors.afterText)}
              onChange={(event) =>
                setText("afterText", "indentEnd", event.target.value)
              }
            />
            {errorNode("afterText")}
          </Field>
          <Field label="Special">
            <select
              className="input"
              value={form.special}
              onChange={(event) =>
                handleSpecialChange(event.target.value as SpecialKind)
              }
            >
              {form.special === "mixed" ? (
                <option value="mixed">Mixed</option>
              ) : null}
              <option value="none">None</option>
              <option value="first">First line</option>
              <option value="hanging">Hanging</option>
            </select>
          </Field>
          <Field label="By">
            <Input
              value={form.by.mixed ? "" : form.by.value}
              placeholder={form.by.mixed ? "Mixed" : ""}
              disabled={form.special === "none" || form.special === "mixed"}
              aria-invalid={Boolean(errors.by)}
              onChange={(event) => handleByChange(event.target.value)}
            />
            {errorNode("by")}
          </Field>
        </div>
      </section>

      <section
        className="paragraph-dialog-section"
        aria-labelledby="paragraph-spacing-title"
      >
        <h3
          className="paragraph-dialog-section-title"
          id="paragraph-spacing-title"
        >
          Spacing
        </h3>
        <div className="paragraph-dialog-grid">
          <Field label="Before">
            <Input
              value={form.spaceBefore.mixed ? "" : form.spaceBefore.value}
              placeholder={form.spaceBefore.mixed ? "Mixed" : "Theme default"}
              aria-invalid={Boolean(errors.spaceBefore)}
              onChange={(event) =>
                setText("spaceBefore", "spaceBefore", event.target.value)
              }
            />
            {errorNode("spaceBefore")}
          </Field>
          <Field label="After">
            <Input
              value={form.spaceAfter.mixed ? "" : form.spaceAfter.value}
              placeholder={form.spaceAfter.mixed ? "Mixed" : "Theme default"}
              aria-invalid={Boolean(errors.spaceAfter)}
              onChange={(event) =>
                setText("spaceAfter", "spaceAfter", event.target.value)
              }
            />
            {errorNode("spaceAfter")}
          </Field>
          <Field label="Line spacing">
            <select
              className="input"
              value={form.lineChoice}
              onChange={(event) => handleLineChoiceChange(event.target.value)}
            >
              {form.lineChoice === "mixed" ? (
                <option value="mixed">Mixed</option>
              ) : null}
              <option value="theme">Theme default</option>
              {LINE_SPACING_PRESETS.map((preset) => (
                <option key={preset} value={String(preset)}>
                  {formatValueText(preset)}
                </option>
              ))}
              <option value="custom">Custom…</option>
            </select>
          </Field>
          {form.lineChoice === "custom" ? (
            <Field label="Custom line spacing">
              <Input
                value={form.customLine}
                placeholder="1.15"
                aria-invalid={Boolean(errors.customLine)}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    customLine: event.target.value,
                    edited: addEdit(previous.edited, "lineHeight"),
                  }))
                }
              />
              {errorNode("customLine")}
            </Field>
          ) : null}
        </div>
      </section>

      <div className="dialog-actions">
        <Button variant="ghost" className="dialog-reset" onClick={handleReset}>
          Reset
        </Button>
        <Button onClick={handleCancel}>Cancel</Button>
        <Button variant="primary" disabled={hasErrors} onClick={handleApply}>
          OK
        </Button>
      </div>
    </Modal>
  );
}
