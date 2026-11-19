import type { Monaco } from '@monaco-editor/react';
import type * as monacoEditor from 'monaco-editor';
import vscodeJsSnippets from './vscode-javascript.code-snippets.json';

export interface JsSnippetDefinition {
  label: string;
  detail: string;
  insertText: string;
}

interface VsCodeSnippetEntry {
  prefix: string | string[];
  body: string | string[];
  description?: string;
}

function fromVsCodeSnippets(
  catalog: Record<string, VsCodeSnippetEntry>,
): JsSnippetDefinition[] {
  const result: JsSnippetDefinition[] = [];
  for (const [name, entry] of Object.entries(catalog)) {
    const prefixes = Array.isArray(entry.prefix) ? entry.prefix : [entry.prefix];
    const insertText = Array.isArray(entry.body) ? entry.body.join('\n') : entry.body;
    const detail = entry.description || name;
    for (const label of prefixes) {
      result.push({ label, detail, insertText });
    }
  }
  return result;
}

const ELSA_WORKFLOW_SNIPPETS: JsSnippetDefinition[] = [
  {
    label: 'iife',
    detail: 'Elsa Multi-Line Block (allows return)',
    insertText: [
      '(() => {',
      '\tconst ${1:val} = variables.${2:VariableName};',
      '\treturn ${0:val};',
      '})()',
    ].join('\n'),
  },
  {
    label: 'getvar',
    detail: 'Get Elsa Workflow Variable',
    insertText: "getVariable('${1:VariableName}')$0",
  },
  {
    label: 'setvar',
    detail: 'Set Elsa Workflow Variable',
    insertText: "setVariable('${1:VariableName}', ${2:value});$0",
  },
];

const DEFAULT_JS_SNIPPETS: JsSnippetDefinition[] = [
  ...ELSA_WORKFLOW_SNIPPETS,
  ...fromVsCodeSnippets(vscodeJsSnippets as Record<string, VsCodeSnippetEntry>),
];

export function registerJsSnippets(
  monaco: Monaco,
  snippets: JsSnippetDefinition[] = DEFAULT_JS_SNIPPETS,
): monacoEditor.IDisposable {
  return monaco.languages.registerCompletionItemProvider('javascript', {
    provideCompletionItems(
      model: monacoEditor.editor.ITextModel,
      position: monacoEditor.Position,
    ) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      return {
        suggestions: snippets.map((s) => ({
          label: s.label,
          kind: monaco.languages.CompletionItemKind.Snippet,
          documentation: s.detail,
          detail: s.detail,
          insertText: s.insertText,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          range,
        })),
      };
    },
  });
}
