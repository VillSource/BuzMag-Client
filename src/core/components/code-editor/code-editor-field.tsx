import { useState } from 'react';
import { Code2, Maximize2, Sparkles } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { cn } from '@/core/utils/cn';
import { CodeEditorModal } from './code-editor-modal';

export interface CodeEditorFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  language?: string;
  label?: string;
  modalTitle?: string;
  modalDescription?: string;
  placeholder?: string;
  helperHint?: string;
  typeDefinitions?: string;
  extraLibUri?: string;
  readOnly?: boolean;
  className?: string;
}

export function CodeEditorField({
  value,
  onChange,
  language = 'javascript',
  label,
  modalTitle,
  modalDescription,
  placeholder = '// Click to write JavaScript expression...',
  helperHint,
  typeDefinitions,
  extraLibUri,
  readOnly = false,
  className,
}: CodeEditorFieldProps) {
  const [open, setOpen] = useState(false);
  const trimmed = value ?? '';
  const lines = trimmed ? trimmed.split(/\r\n|\r|\n/) : [];
  const lineCount = lines.length;
  const hasTypeDefs = Boolean(typeDefinitions && typeDefinitions.trim().length > 0);

  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          'group relative overflow-hidden rounded-lg border border-border bg-muted/35 text-left transition-colors',
          'hover:border-primary/50 hover:bg-muted/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-card/70 px-2.5 py-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <Code2 className="size-3.5 shrink-0 text-primary" />
            <Badge variant="outline" className="h-4 px-1.5 font-mono text-[9px] uppercase">
              {language === 'javascript' ? 'JS' : language}
            </Badge>
            {hasTypeDefs ? (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-primary">
                <Sparkles className="size-2.5" />
                <span className="hidden sm:inline">Autocomplete</span>
              </span>
            ) : null}
            {lineCount > 0 ? (
              <span className="font-mono text-[10px] text-muted-foreground">
                {lineCount}L
              </span>
            ) : null}
          </div>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            className="h-6 gap-1 px-2 text-[10px] font-medium text-primary hover:bg-primary/10 hover:text-primary"
          >
            <Maximize2 className="size-3" />
            {readOnly ? 'View Code' : 'Open Editor'}
          </Button>
        </div>

        <pre className="max-h-[112px] overflow-hidden whitespace-pre-wrap break-all px-2.5 py-2 font-mono text-[11px] leading-relaxed text-foreground">
          {trimmed ? (
            <code>{trimmed}</code>
          ) : (
            <span className="italic text-muted-foreground">{placeholder}</span>
          )}
        </pre>
      </div>

      <CodeEditorModal
        open={open}
        onOpenChange={setOpen}
        title={modalTitle || (label ? `${label} — Code Editor` : 'JavaScript Expression Editor')}
        description={modalDescription}
        value={trimmed}
        onSave={onChange}
        language={language}
        typeDefinitions={typeDefinitions}
        extraLibUri={extraLibUri}
        readOnly={readOnly}
        helperHint={helperHint}
      />
    </div>
  );
}
