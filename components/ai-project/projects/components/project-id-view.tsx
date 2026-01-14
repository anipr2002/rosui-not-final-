"use client";

import { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { FaGithub } from "react-icons/fa";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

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

export const ProjectIdView = ({ projectId }: ProjectIdViewProps) => {
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");

  return (
    <div className="h-full flex flex-col bg-background border-l">
      {/* Header Section */}
      <div className="flex-none px-4 py-3 border-b bg-background">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* <Link
              href="/projects"
              className="p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-4" />
            </Link> */}

            <div className="bg-muted/50 p-1 rounded-lg flex items-center gap-1">
              <button
                onClick={() => setActiveTab("editor")}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200",
                  activeTab === "editor"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
              >
                Editor
              </button>
              <button
                onClick={() => setActiveTab("preview")}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200",
                  activeTab === "preview"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
              >
                Preview
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted rounded-md transition-colors border border-transparent hover:border-border">
              <FaGithub className="size-3.5" />
              <span>Export to GitHub</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 relative overflow-hidden">
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-300",
            activeTab === "editor"
              ? "opacity-100 z-10 pointer-events-auto"
              : "opacity-0 z-0 pointer-events-none"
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
            "absolute inset-0 bg-background transition-opacity duration-300 flex items-center justify-center",
            activeTab === "preview"
              ? "opacity-100 z-10 pointer-events-auto"
              : "opacity-0 z-0 pointer-events-none"
          )}
        >
          <div className="text-center">
            <h3 className="text-lg font-medium text-foreground">
              Preview Mode
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Preview functionality coming soon
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
