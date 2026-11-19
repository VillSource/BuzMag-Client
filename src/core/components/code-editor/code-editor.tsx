import { useEffect, useRef, useState } from 'react';
import Editor, { loader, type Monaco, type OnMount } from '@monaco-editor/react';
import * as monacoEditor from 'monaco-editor';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { cn } from '@/core/utils/cn';
import { resolveIsDark } from '@/core/utils/theme-density-engine';
import { registerJsSnippets } from './register-js-snippets';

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
  /** Register built-in JS/Elsa snippets when language is javascript (default: true) */
  enableJsSnippets?: boolean;
  singleLine?: boolean;
  height?: string;
  readOnly?: boolean;
  theme?: 'light' | 'dark' | 'auto';
  fixedOverflowWidgets?: boolean;
  className?: string;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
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
  enableJsSnippets = true,
  singleLine = false,
  height = '320px',
  readOnly = false,
  theme = 'auto',
  fixedOverflowWidgets = false,
  className,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monacoEditor.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const extraLibRef = useRef<monacoEditor.IDisposable | null>(null);
  const snippetRef = useRef<monacoEditor.IDisposable | null>(null);
  const resolvedTheme = useResolvedMonacoTheme(theme);

  const [menu, setMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
  });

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
    editorRef.current = editor;
    monacoRef.current = monaco;
    syncTypeDefinitions(monaco, typeDefinitions, extraLibUri);

    snippetRef.current?.dispose();
    snippetRef.current = null;
    if (enableJsSnippets && language === 'javascript') {
      snippetRef.current = registerJsSnippets(monaco);
    }

    editor.onContextMenu((e) => {
      e.event.preventDefault();
      e.event.stopPropagation();

      const rect = containerRef.current?.getBoundingClientRect();
      const rawX = rect ? e.event.posx - rect.left : e.event.posx;
      const rawY = rect ? e.event.posy - rect.top : e.event.posy;
      const maxX = rect ? Math.max(8, rect.width - 152) : rawX;
      const maxY = rect ? Math.max(8, rect.height - 110) : rawY;

      setMenu({
        visible: true,
        x: Math.min(Math.max(8, rawX), maxX),
        y: Math.min(Math.max(8, rawY), maxY),
      });
    });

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

  useEffect(() => {
    if (!monacoRef.current) return;
    snippetRef.current?.dispose();
    snippetRef.current = null;
    if (enableJsSnippets && language === 'javascript') {
      snippetRef.current = registerJsSnippets(monacoRef.current);
    }
    return () => {
      snippetRef.current?.dispose();
      snippetRef.current = null;
    };
  }, [enableJsSnippets, language]);

  useEffect(() => {
    const closeMenu = () => setMenu((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleClipboardAction = async (action: 'cut' | 'copy' | 'paste') => {
    const editor = editorRef.current;
    setMenu((prev) => ({ ...prev, visible: false }));
    if (!editor) return;

    editor.focus();
    const selection = editor.getSelection();
    const selectedText = selection ? (editor.getModel()?.getValueInRange(selection) ?? '') : '';

    if (action === 'copy') {
      if (selectedText && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedText);
      }
      return;
    }

    if (action === 'cut' && !readOnly) {
      if (selectedText && selection) {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(selectedText);
        }
        editor.executeEdits('contextmenu-cut', [{ range: selection, text: '' }]);
      }
      return;
    }

    if (action === 'paste' && !readOnly && selection && navigator.clipboard?.readText) {
      const text = await navigator.clipboard.readText();
      editor.executeEdits('contextmenu-paste', [{ range: selection, text }]);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative overflow-hidden rounded-lg border border-border bg-background',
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
          contextmenu: false,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          fontSize: 13,
          tabSize: 2,
          autoClosingBrackets: 'always',
          autoClosingQuotes: 'always',
          autoClosingDelete: 'always',
          autoClosingOvertype: 'always',
          autoSurround: 'languageDefined',
          autoIndent: 'full',
          formatOnType: true,
          formatOnPaste: true,
          matchBrackets: 'always',
          bracketPairColorization: { enabled: true },
          snippetSuggestions: 'top',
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

      {menu.visible ? (
        <div
          style={{ top: menu.y, left: menu.x }}
          className="absolute z-50 min-w-[140px] rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
          onClick={(e) => e.stopPropagation()}
        >
          {!readOnly ? (
            <button
              type="button"
              onClick={() => void handleClipboardAction('cut')}
              className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
            >
              <span>Cut</span>
              <span className="text-[10px] text-muted-foreground">Ctrl+X</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void handleClipboardAction('copy')}
            className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
          >
            <span>Copy</span>
            <span className="text-[10px] text-muted-foreground">Ctrl+C</span>
          </button>
          {!readOnly ? (
            <button
              type="button"
              onClick={() => void handleClipboardAction('paste')}
              className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
            >
              <span>Paste</span>
              <span className="text-[10px] text-muted-foreground">Ctrl+V</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
