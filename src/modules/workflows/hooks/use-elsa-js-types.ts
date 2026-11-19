import { useQuery } from '@tanstack/react-query';
import { elsaJsTypeDefinitionsQueryOptions } from '@/modules/workflows/api/elsa-api';
import {
  scopedWorkflowQueryOptions,
  useWorkflowScope,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import type { VariableDefinition } from '@/modules/workflows/types/elsa.types';

export const ELSA_JS_HELPER_HINT =
  'ctrl+space to trigger code completion, or use the "Insert Snippet" command to insert a snippet of code.';

export function useElsaJsTypeDefinitions(
  workflowDefinitionId?: string,
  variables: VariableDefinition[] = [],
  enabled = true,
) {
  const scope = useWorkflowScope();

  return useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      elsaJsTypeDefinitionsQueryOptions(workflowDefinitionId ?? '', variables),
    ),
    enabled: Boolean(workflowDefinitionId) && enabled,
  });
}
