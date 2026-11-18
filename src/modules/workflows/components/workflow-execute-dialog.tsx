import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation } from '@tanstack/react-query';
import { ExternalLink, Play, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { Select } from '@/core/components/ui/select';
import { Textarea } from '@/core/components/ui/textarea';
import {
  dispatchWorkflowDefinitionMutationOptions,
  executeWorkflowDefinitionMutationOptions,
} from '@/modules/workflows/api/elsa-api';
import { useWorkflowInvalidate } from '@/modules/workflows/hooks/use-workflow-module-state';

interface WorkflowExecuteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  definitionId: string;
  workflowName: string;
}

export function WorkflowExecuteDialog({
  open,
  onOpenChange,
  definitionId,
  workflowName,
}: WorkflowExecuteDialogProps) {
  const navigate = useNavigate();
  const invalidate = useWorkflowInvalidate();
  const [mode, setMode] = useState<'execute' | 'dispatch'>('execute');
  const [correlationId, setCorrelationId] = useState('');
  const [inputJson, setInputJson] = useState('{}');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [lastInstanceId, setLastInstanceId] = useState<string | null>(null);

  const executeMut = useMutation({
    ...executeWorkflowDefinitionMutationOptions(),
    onSuccess: (result) => {
      void invalidate('/api/v1/elsa/workflow-instances');
      setLastInstanceId(result?.workflowInstanceId ?? null);
      toast.success('Workflow executed', {
        description: result?.workflowInstanceId
          ? `Instance ${result.workflowInstanceId} (${result.subStatus ?? result.status ?? 'Finished'})`
          : undefined,
      });
    },
    onError: (err) => toast.error('Execution failed', { description: err.message }),
  });

  const dispatchMut = useMutation({
    ...dispatchWorkflowDefinitionMutationOptions(),
    onSuccess: (result) => {
      void invalidate('/api/v1/elsa/workflow-instances');
      setLastInstanceId(result?.workflowInstanceId ?? null);
      toast.success('Workflow dispatched', {
        description: result?.workflowInstanceId
          ? `Queued instance ${result.workflowInstanceId}`
          : undefined,
      });
    },
    onError: (err) => toast.error('Dispatch failed', { description: err.message }),
  });

  const handleRun = () => {
    setJsonError(null);
    let parsedInput: Record<string, unknown> | undefined;
    const trimmed = inputJson.trim();
    if (trimmed && trimmed !== '{}') {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          setJsonError('Input must be a JSON object.');
          return;
        }
        parsedInput = parsed as Record<string, unknown>;
      } catch {
        setJsonError('Invalid JSON syntax in Input payload.');
        return;
      }
    }

    const payload = {
      definitionId,
      correlationId: correlationId.trim() || undefined,
      input: parsedInput,
    };

    if (mode === 'execute') {
      executeMut.mutate(payload);
    } else {
      dispatchMut.mutate(payload);
    }
  };

  const isPending = executeMut.isPending || dispatchMut.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Run Workflow: {workflowName}</DialogTitle>
          <DialogDescription>
            Execute synchronously or dispatch asynchronously to create a new workflow instance.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Run Mode</Label>
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'execute' | 'dispatch')}
              >
                <option value="execute">Execute Synchronously</option>
                <option value="dispatch">Dispatch to Queue (Async)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Correlation ID</Label>
              <Input
                value={correlationId}
                onChange={(e) => setCorrelationId(e.target.value)}
                placeholder="Optional correlation key"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Input Payload (JSON)</Label>
            <Textarea
              rows={5}
              value={inputJson}
              onChange={(e) => setInputJson(e.target.value)}
              className="font-mono text-xs"
            />
            {jsonError ? <p className="text-xs text-destructive">{jsonError}</p> : null}
          </div>

          {lastInstanceId ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-xs">
              <span className="truncate font-mono text-foreground">
                Created instance: {lastInstanceId}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  void navigate({
                    to: '/$moduleId/$menuId',
                    params: { moduleId: 'workflows', menuId: 'running' },
                    search: { inspectId: lastInstanceId },
                  });
                }}
              >
                <ExternalLink className="size-3.5" />
                Inspect Run
              </Button>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Close
          </Button>
          <Button onClick={handleRun} disabled={isPending}>
            {mode === 'execute' ? <Play className="size-3.5" /> : <Send className="size-3.5" />}
            {isPending ? 'Running...' : mode === 'execute' ? 'Execute Now' : 'Dispatch'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
