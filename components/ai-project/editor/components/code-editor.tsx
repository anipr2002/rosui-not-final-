import { useEffect, useRef } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { oneDark } from "@codemirror/theme-one-dark";
import { customTheme } from "../extensions/theme";
import { getLanguageExtension } from "../extensions/language-extension";
import { Doc } from "@/convex/_generated/dataModel";
import { indentWithTab } from "@codemirror/commands";
import { minimap } from "../extensions/minimap";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";
import { customSetup } from "./custom-setup";

interface CodeEditorProps {
  file: Doc<"files">;

  initialValue?: string;
  onChange: (value: string) => void;
}

export const CodeEditor = ({
  file,
  initialValue = "",
  onChange,
}: CodeEditorProps) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    const languageExtension = getLanguageExtension(file.name);
    const content = initialValue;

    const view = new EditorView({
      doc: content,
      parent: editorRef.current,
      extensions: [
        languageExtension,
        oneDark,
        customTheme,
        keymap.of([indentWithTab]),
        minimap(),
        indentationMarkers(),
        customSetup,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        }),
      ],
    });
    viewRef.current = view;
    return () => {
      view.destroy();
    };
  }, [file.name, file.content]);

  return (
    <div ref={editorRef} className="h-full w-full pl-4 bg-background"></div>
  );
};
