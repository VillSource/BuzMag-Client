import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import {
  CorrelationIdHint,
  InputFieldHeader,
} from "@/components/workflows/studio/studio-input-field-parts"
import { StudioInputValueBody } from "@/components/workflows/studio/studio-input-value-body"
import { useActivityPropertyOptions } from "@/hooks/use-workflow-catalog"
import { extractStaticUiOptions } from "@/lib/workflows/elsa-api-parsers"
import {
  readActivityInputValue,
  serializeElsaVariableRef,
  writeActivityInputValue,
} from "@/lib/workflows/elsa-expression-codec"
import { hasRefreshUiSpec } from "@/lib/workflows/elsa-options-parser"
import {
  extractUiSpecMeta,
  getUiHintLabel,
  resolveUiHintKind,
  shouldFetchServerOptions,
  type UiHintKind,
} from "@/lib/workflows/elsa-ui-hints"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

function buildSyntaxChoices(
  expressionDescriptors: ExpressionDescriptorModel[],
  uiHintKind: UiHintKind,
  t: (key: string) => string
) {
  const literalLabel = getUiHintLabel(uiHintKind)
  const base = expressionDescriptors
    .filter((item) => item.type !== "Input")
    .map((item) => ({
      value: item.type,
      label: item.type.toLowerCase() === "literal" ? literalLabel : item.displayName || item.type,
    }))
  if (!base.some((b) => b.value.toLowerCase() === "literal")) {
    base.unshift({ value: "Literal", label: literalLabel })
  }
  if (!base.some((b) => b.value === "Variable")) {
    base.push({ value: "Variable", label: t("workflowsUi.studio.inputMode.variable") })
  }
  if (!base.some((b) => b.value === "JavaScript")) {
    base.push({ value: "JavaScript", label: t("workflowsUi.studio.inputMode.javascript") })
  }
  return base
}

export interface StudioInputFieldProps {
  activity: ElsaActivityJson
  descriptor: InputDescriptor
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
}

function useResolvedInputOptions(
  activityType: string,
  descriptor: InputDescriptor,
  uiHintKind: UiHintKind
) {
  const staticOptions = React.useMemo(() => extractStaticUiOptions(descriptor), [descriptor])
  const needsRefresh = hasRefreshUiSpec(descriptor)
  const shouldFetch =
    shouldFetchServerOptions(uiHintKind) && (staticOptions.length === 0 || needsRefresh)
  const dynamicQuery = useActivityPropertyOptions({
    activityTypeName: activityType,
    propertyName: descriptor.name,
    enabled: shouldFetch,
  })
  const dynamicOptions = dynamicQuery.data ?? []
  const options = dynamicOptions.length > 0 ? dynamicOptions : staticOptions
  return {
    options,
    isLoadingOptions: shouldFetch && dynamicQuery.isLoading && options.length === 0,
  }
}

export function StudioInputField(props: Readonly<StudioInputFieldProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, descriptor, expressionDescriptors, variables, workflowInputs } = props
  const decoded = readActivityInputValue(activity, descriptor)
  const uiHintKind = resolveUiHintKind(descriptor, decoded.typeName)
  const uiSpecMeta = React.useMemo(() => extractUiSpecMeta(descriptor), [descriptor])
  const { options, isLoadingOptions } = useResolvedInputOptions(
    activity.type,
    descriptor,
    uiHintKind
  )
  const disabled = Boolean(props.readOnly || descriptor.isReadOnly)
  const syntaxChoices = React.useMemo(
    () => buildSyntaxChoices(expressionDescriptors, uiHintKind, workflowT),
    [expressionDescriptors, uiHintKind, workflowT]
  )

  const bindVariable = (varId: string) => {
    const matched = variables.find((v) => (v.id || v.name) === varId)
    const varRef = serializeElsaVariableRef(matched ?? { id: varId, name: varId })
    props.onChangeActivity(
      writeActivityInputValue(activity, descriptor, {
        syntax: "Variable",
        value: decoded.isWrapped ? JSON.stringify(varRef) : varRef,
      })
    )
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-muted/15 p-2.5">
      <InputFieldHeader
        title={descriptor.displayName || descriptor.name || ""}
        typeName={decoded.typeName}
        syntax={decoded.syntax}
        isWrapped={decoded.isWrapped}
        disabled={disabled}
        syntaxChoices={syntaxChoices}
        onChangeSyntax={(syntax) =>
          props.onChangeActivity(writeActivityInputValue(activity, descriptor, { syntax }))
        }
      />
      {descriptor.description && (
        <p className="text-[11px] leading-snug text-muted-foreground wrap-anywhere">
          {descriptor.description}
        </p>
      )}
      <StudioInputValueBody
        activity={activity}
        descriptor={descriptor}
        decoded={decoded}
        uiHintKind={uiHintKind}
        uiSpecMeta={uiSpecMeta}
        options={options}
        isLoadingOptions={isLoadingOptions}
        definitionId={props.definitionId}
        variables={variables}
        workflowInputs={workflowInputs}
        workflowOutputs={props.workflowOutputs}
        disabled={disabled}
        onBindVariable={bindVariable}
        onChangeActivity={props.onChangeActivity}
      />
      <CorrelationIdHint
        activity={activity}
        descriptor={descriptor}
        decoded={decoded}
        disabled={disabled}
        onUseCurrent={() =>
          props.onChangeActivity(
            writeActivityInputValue(activity, descriptor, {
              syntax: "JavaScript",
              value: "getCorrelationId()",
            })
          )
        }
      />
    </div>
  )
}
