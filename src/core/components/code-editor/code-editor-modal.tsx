import { useEffect, useState } from 'react';
import { Check, Code2, Sparkles } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { CodeEditor } from './code-editor';

export interface CodeEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  value: string;
  onSave: (nextValue: string) => void;
  language?: string;
  typeDefinitions?: string;
  extraLibUri?: string;
  readOnly?: boolean;
  helperHint?: string;
}

export function CodeEditorModal({
  open,
  onOpenChange,
  title = 'Code Editor',
  description,
  value,
  onSave,
  language = 'javascript',
  typeDefinitions,
  extraLibUri,
  readOnly = false,
  helperHint,
}: CodeEditorModalProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  const lineCount = draft ? draft.split(/\r\n|\r|\n/).length : 1;
  const hasTypeDefs = Boolean(typeDefinitions && typeDefinitions.trim().length > 0);
  const isDirty = draft !== value;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !readOnly && isDirty) {
      onSave(draft);
    }
    onOpenChange(nextOpen);
  };

  const handleDiscard = () => {
    setDraft(value);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-4xl flex-col gap-3 overflow-hidden p-4 sm:p-5">
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-center gap-2">
            <Code2 className="size-4 text-primary" />
            <DialogTitle className="text-sm sm:text-base">{title}</DialogTitle>
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              {language}
            </Badge>
            {hasTypeDefs ? (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Sparkles className="size-2.5 text-primary" />
                IntelliSense
              </Badge>
            ) : null}
            {readOnly ? (
              <Badge variant="outline" className="text-[10px] text-muted-foreground">
                Read-only
              </Badge>
            ) : null}
          </div>
          {description ? (
            <DialogDescription className="text-xs">{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="min-h-0 flex-1">
          <CodeEditor
            value={draft}
            onChange={setDraft}
            language={language}
            typeDefinitions={typeDefinitions}
            extraLibUri={extraLibUri}
            readOnly={readOnly}
            height="min(58vh, 480px)"
          />
        </div>

        <DialogFooter className="flex-col items-stretch justify-between gap-2 border-t border-border/60 pt-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-mono">{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
            {helperHint ? (
              <span className="truncate border-l border-border/70 pl-2">{helperHint}</span>
            ) : null}
          </div>
          <div className="flex items-center justify-end gap-2">
            {!readOnly && isDirty ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDiscard}
              >
                Discard
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              onClick={() => handleOpenChange(false)}
            >
              {!readOnly ? <Check className="size-3.5" /> : null}
              {readOnly ? 'Close' : 'Done'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
