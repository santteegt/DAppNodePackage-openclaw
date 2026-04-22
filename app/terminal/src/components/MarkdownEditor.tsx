import { useRef, useEffect } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { LanguageDescription } from "@codemirror/language";
import { markdown } from "@codemirror/lang-markdown";
import { yaml } from "@codemirror/lang-yaml";
import { oneDark } from "@codemirror/theme-one-dark";
import { basicSetup } from "codemirror";

interface MarkdownEditorProps {
  content: string;
  onChange: (value: string) => void;
}

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "rgb(2 6 23)", // slate-950
  },
  ".cm-scroller": {
    fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace",
    fontSize: "14px",
  },
  ".cm-gutters": {
    backgroundColor: "rgb(15 23 42)", // slate-900
    borderRight: "1px solid rgb(51 65 85)", // slate-700
  },
});

export function MarkdownEditor({ content, onChange }: MarkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const safeContent = content ?? "";

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: safeContent,
      extensions: [
        basicSetup,
        markdown({
          codeLanguages: [
            LanguageDescription.of({ name: "yaml", alias: ["yml"], support: yaml() }),
            // { name: "yaml", alias: ["yml"], support: yaml() }] }),
          ],
        }),
        oneDark,
        editorTheme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Intentionally only run on mount — content synced via dispatch below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== safeContent) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: safeContent },
      });
    }
  }, [safeContent]);

  return (
    <div ref={containerRef} className="h-full w-full overflow-auto" />
  );
}
