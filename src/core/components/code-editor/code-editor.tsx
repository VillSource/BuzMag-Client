import { useEffect, useRef, useState } from 'react';
import Editor, { loader, type Monaco, type OnMount } from '@monaco-editor/react';
import * as monacoEditor from 'monaco-editor';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { cn } from '@/core/utils/cn';
import { resolveIsDark } from '@/core/utils/theme-density-engine';

let monacoConfigured = false;

function ensureMonacoConfigured() {
  if (monacoConfigured || typeof window === 'undefined') return;
  monacoConfigured = true;
  loader.config({ monaco: monacoEditor });
}

ensureMonacoConfigured();

export interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  /** Optional raw .d.ts declarations for JavaScript/TypeScript IntelliSense */
  typeDefinitions?: string;
  /** Virtual file URI for registered type definitions */
  extraLibUri?: string;
  singleLine?: boolean;
  height?: string;
  readOnly?: boolean;
  theme?: 'light' | 'dark' | 'auto';
  fixedOverflowWidgets?: boolean;
  className?: string;
}

function useResolvedMonacoTheme(theme: 'light' | 'dark' | 'auto'): 'vs' | 'vs-dark' {
  const mode = useShellConfigStore((s) => s.modeOverride ?? s.mode);
  const [domDark, setDomDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setDomDark(root.classList.contains('dark'));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [mode]);

  if (theme === 'dark') return 'vs-dark';
  if (theme === 'light') return 'vs';
  return domDark || resolveIsDark(mode) ? 'vs-dark' : 'vs';
}

function getTypeScriptApi(monaco: Monaco) {
  const monacoWithTs = monaco as Monaco & {
    typescript?: typeof monacoEditor.typescript;
  };
  return monacoWithTs.typescript ?? monacoEditor.typescript;
}

export function CodeEditor({
  value,
  onChange,
  language = 'javascript',
  typeDefinitions,
  extraLibUri = 'ts:elsa-workflow-context.d.ts',
  singleLine = false,
  height = '320px',
  readOnly = false,
  theme = 'auto',
  fixedOverflowWidgets = false,
  className,
}: CodeEditorProps) {
  const monacoRef = useRef<Monaco | null>(null);
  const extraLibRef = useRef<monacoEditor.IDisposable | null>(null);
  const resolvedTheme = useResolvedMonacoTheme(theme);

  const syncTypeDefinitions = (monaco: Monaco, dts?: string, uri = extraLibUri) => {
    extraLibRef.current?.dispose();
    extraLibRef.current = null;

    const tsApi = getTypeScriptApi(monaco);
    if (!tsApi?.javascriptDefaults) return;

    tsApi.javascriptDefaults.setCompilerOptions({
      target: tsApi.ScriptTarget.ES2022,
      allowNonTsExtensions: true,
      checkJs: true,
      noLib: false,
    });

    tsApi.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });

    if (dts) {
      extraLibRef.current = tsApi.javascriptDefaults.addExtraLib(dts, uri);
    }
  };

  const handleMount: OnMount = (editor, monaco) => {
    monacoRef.current = monaco;
    syncTypeDefinitions(monaco, typeDefinitions, extraLibUri);

    if (singleLine) {
      editor.onKeyDown((e) => {
        if (e.keyCode === monaco.KeyCode.Enter) {
          e.preventDefault();
        }
      });
    }
  };

  useEffect(() => {
    if (monacoRef.current) {
      syncTypeDefinitions(monacoRef.current, typeDefinitions, extraLibUri);
    }
    return () => {
      extraLibRef.current?.dispose();
      extraLibRef.current = null;
    };
  }, [typeDefinitions, extraLibUri]);

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-border bg-background',
        className,
      )}
    >
      <Editor
        height={singleLine ? '36px' : height}
        language={language}
        value={value}
        theme={resolvedTheme}
        onMount={handleMount}
        onChange={(nextValue) => onChange?.(nextValue ?? '')}
        loading={
          <div className="flex h-full min-h-[120px] items-center justify-center text-xs text-muted-foreground">
            Loading editor...
          </div>
        }
        options={{
          readOnly,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          fontSize: 13,
          tabSize: 2,
          wordBasedSuggestions: 'off',
          quickSuggestions: { other: true, comments: false, strings: true },
          suggestOnTriggerCharacters: true,
          fixedOverflowWidgets,
          padding: singleLine ? { top: 6, bottom: 6 } : { top: 10, bottom: 10 },
          ...(singleLine
            ? {
                lineNumbers: 'off',
                folding: false,
                glyphMargin: false,
                lineDecorationsWidth: 8,
                overviewRulerLanes: 0,
                scrollbar: { vertical: 'hidden', horizontal: 'auto' },
              }
            : {
                lineNumbers: 'on',
              }),
        }}
      />
    </div>
  );
}
