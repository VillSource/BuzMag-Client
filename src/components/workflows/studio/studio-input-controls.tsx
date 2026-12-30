import type * as React from "react"
import { DictionaryInputControl } from "@/components/workflows/studio/studio-dictionary-control"
import {
  BooleanInputControl,
  ColorPickerControl,
  DropdownSelectControl,
  MultiLineTextControl,
  OptionsLoadingState,
  ScalarTextOrNumberControl,
} from "@/components/workflows/studio/studio-literal-primitives"
import { StudioMultiChipControl } from "@/components/workflows/studio/studio-multi-chip-control"
import {
  CheckListInputControl,
  CodeInputControl,
  PasswordInputControl,
  RadioListInputControl,
} from "@/components/workflows/studio/studio-ui-hint-controls"
import type { UiHintKind, UiSpecMeta } from "@/lib/workflows/elsa-ui-hints"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

const MULTI_CHIP_KINDS = new Set<UiHintKind>([
  "multi-text",
  "outcome-picker",
  "dynamic-outcomes",
  "http-status-codes",
])

export interface StudioLiteralInputControlProps {
  uiHintKind: UiHintKind
  label?: string
  value: unknown
  options: SelectOptionItem[]
  isLoadingOptions?: boolean
  meta?: UiSpecMeta
  disabled?: boolean
  onChange: (nextValue: unknown) => void
}

function renderCheckListControl(props: StudioLiteralInputControlProps) {
  const { value, options, disabled, onChange } = props
  if (options.length > 0) {
    return (
      <CheckListInputControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return (
    <StudioMultiChipControl
      value={value}
      options={options}
      disabled={disabled}
      onChange={onChange}
    />
  )
}

function renderOptionControl(props: StudioLiteralInputControlProps) {
  const { uiHintKind, value, options, meta, disabled, onChange } = props
  if (uiHintKind === "drop-down") {
    return (
      <DropdownSelectControl
        value={value}
        options={options}
        placeholder={meta?.placeholder}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (uiHintKind === "radio-list" && options.length > 0) {
    return (
      <RadioListInputControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (uiHintKind === "check-list") return renderCheckListControl(props)
  if (MULTI_CHIP_KINDS.has(uiHintKind)) {
    return (
      <StudioMultiChipControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return null
}

type ControlRenderer = (props: StudioLiteralInputControlProps) => React.ReactNode

const STRUCTURED_RENDERERS: Partial<Record<UiHintKind, ControlRenderer>> = {
  "code-editor": ({ label, value, meta, disabled, onChange }) => (
    <CodeInputControl
      value={value}
      label={label}
      language={meta?.codeLanguage || "javascript"}
      disabled={disabled}
      onChange={onChange}
    />
  ),
  "json-editor": ({ label, value, disabled, onChange }) => (
    <CodeInputControl
      value={value}
      label={label}
      language="json"
      disabled={disabled}
      onChange={onChange}
    />
  ),
  dictionary: ({ value, disabled, onChange }) => (
    <DictionaryInputControl value={value} disabled={disabled} onChange={onChange} />
  ),
  "multi-line": ({ value, meta, disabled, onChange }) => (
    <MultiLineTextControl value={value} meta={meta} disabled={disabled} onChange={onChange} />
  ),
  "color-picker": ({ value, disabled, onChange }) => (
    <ColorPickerControl value={value} disabled={disabled} onChange={onChange} />
  ),
}

function renderStructuredControl(props: StudioLiteralInputControlProps) {
  const renderer = STRUCTURED_RENDERERS[props.uiHintKind]
  return renderer ? renderer(props) : null
}

export function StudioLiteralInputControl(props: Readonly<StudioLiteralInputControlProps>) {
  const { uiHintKind, value, options, isLoadingOptions, meta, disabled, onChange } = props
  if (uiHintKind === "checkbox") {
    return <BooleanInputControl value={value} disabled={disabled} onChange={onChange} />
  }
  if (uiHintKind === "password") {
    return (
      <PasswordInputControl
        value={value}
        placeholder={meta?.placeholder}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (isLoadingOptions && options.length === 0) {
    return <OptionsLoadingState />
  }
  return (
    renderOptionControl(props) ??
    renderStructuredControl(props) ?? (
      <ScalarTextOrNumberControl
        kind={uiHintKind}
        value={value}
        meta={meta}
        disabled={disabled}
        onChange={onChange}
      />
    )
  )
}
