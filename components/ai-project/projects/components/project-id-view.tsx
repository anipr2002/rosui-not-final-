"use client";

import { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { FaGithub } from "react-icons/fa";

import { Allotment } from "allotment";
import "allotment/dist/style.css";
import { FileExplorer } from "./file-explorer";
import { EditorView } from "../../editor/components/editor-view";

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 800;
const DEFUALT_SIDEBAR_WIDTH = 350;
const DEFAULT_MAIN_SIZE = 1000;

interface ProjectIdViewProps {
  projectId: Id<"projects">;
}

const Tab = ({
  label,
  isActive,
  onClick,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
}) => {
  return (
    <div
      className={cn(
        "h-full px-4 flex items-center border-r hover:bg-sidebar/30 justify-center cursor-pointer transition-colors",
        isActive && "bg-sidebar"
      )}
      onClick={onClick}
    >
      <span className="text-sm">{label}</span>
    </div>
  );
};

export const ProjectIdView = ({ projectId }: ProjectIdViewProps) => {
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");

  return (
    <div className="h-full flex flex-col">
      <nav className="h-[35px] flex items-center bg-background border-b">
        <Tab
          label="Editor"
          isActive={activeTab === "editor"}
          onClick={() => setActiveTab("editor")}
        />
        <Tab
          label="Preview"
          isActive={activeTab === "preview"}
          onClick={() => setActiveTab("preview")}
        />
        <div className="flex-1 flex justify-end h-full">
          <div className="h-full px-4 flex items-center border-l gap-1.5 hover:bg-sidebar/30 justify-center cursor-pointer transition-colors">
            <FaGithub className="size-3.5" />
            <span className=""> Export </span>
          </div>
        </div>
      </nav>
      <div className="flex-1 relative">
        <div
          className={cn(
            "absolute inset-0",
            activeTab === "editor" ? "visible" : "invisible"
          )}
        >
          <Allotment
            className="h-full"
            defaultSizes={[DEFUALT_SIDEBAR_WIDTH, DEFAULT_MAIN_SIZE]}
          >
            <Allotment.Pane
              snap
              minSize={MIN_SIDEBAR_WIDTH}
              maxSize={MAX_SIDEBAR_WIDTH}
              preferredSize={DEFUALT_SIDEBAR_WIDTH}
            >
              <FileExplorer projectId={projectId} />
            </Allotment.Pane>
            <Allotment.Pane>
              <EditorView projectId={projectId} />
            </Allotment.Pane>
          </Allotment>
        </div>
        <div
          className={cn(
            "absolute inset-0",
            activeTab === "preview" ? "visible" : "invisible"
          )}
        >
          <div>Preview</div>
        </div>
      </div>
    </div>
  );
};
