import { Id } from "@/convex/_generated/dataModel";
import { TopNavigation } from "./top-navigation";
import { useEditor } from "../hooks/use-editor";
import { FileBreadCrumbs } from "./file-bread-crumbs";
import { useFile, useUpdateFile } from "../../projects/hooks/use-files";
import { Logo } from "@/components/ui/logo";
import { CodeEditor } from "./code-editor";
import { useEffect, useRef } from "react";

export const EditorView = ({ projectId }: { projectId: Id<"projects"> }) => {
  const { activeTabId } = useEditor(projectId);

  const activeFile = useFile(activeTabId);

  const updateFile = useUpdateFile();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isActiveFileBinary = activeFile && activeFile.storageId;
  const isActiveFileText = activeFile && !activeFile.storageId;

  // cleanup pending debounced updates
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [activeTabId]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center">
        <TopNavigation projectId={projectId} />
      </div>
      {activeTabId && <FileBreadCrumbs projectId={projectId} />}
      <div className="flex-1 min-h-0 bg-background">
        {!activeFile && (
          <div className="size-full flex items-center justify-center">
            <Logo className="size-[50px] opacity-25" />
          </div>
        )}
        {isActiveFileText && activeFile && (
          <CodeEditor
            fileName={activeFile.name || "untitled"}
            initialValue={activeFile.content || ""}
            onChange={(value) => {
              if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
              }
              timeoutRef.current = setTimeout(() => {
                updateFile({
                  id: activeFile._id,
                  content: value,
                });
              }, 1500);
            }}
            key={activeFile._id}
          />
        )}
        {isActiveFileBinary && activeFile && (
          <div className="size-full flex items-center justify-center">
            <Logo className="size-[50px]" />
          </div>
        )}
      </div>
    </div>
  );
};
