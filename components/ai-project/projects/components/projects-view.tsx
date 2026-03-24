"use client";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { PlusIcon } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { ProjectsList } from "./projects-list";
import { useCreateProject } from "../hooks/use-projects";
import { Logo } from "@/components/ui/logo";
import {
  adjectives,
  animals,
  colors,
  uniqueNamesGenerator,
} from "unique-names-generator";
import { useEffect, useState } from "react";
import { ProjectsCommandDialog } from "./projects-command-dialog";
import Lottie from "lottie-react";
import newProjectAnimation from "@/public/new-project.json";
import githubAnimation from "@/public/github.json";

export default function ProjectsView() {
  const createProject = useCreateProject();

  const [commandDialogOpen, setCommandDialogOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setCommandDialogOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [commandDialogOpen]);

  return (
    <>
      <ProjectsCommandDialog
        open={commandDialogOpen}
        onOpenChange={setCommandDialogOpen}
      />
      <div className="flex flex-col items-center w-full px-4 py-6">
        <div className="w-full max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Logo className="size-8" />
              <h1 className="text-2xl font-semibold text-foreground">
                AI Projects
              </h1>
            </div>
            <p className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Create and manage your AI projects. Start a new project or import
              from GitHub.
            </p>
          </div>

          {/* Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <button
              onClick={() =>
                createProject({
                  name: uniqueNamesGenerator({
                    dictionaries: [adjectives, colors, animals],
                    separator: "-",
                    length: 3,
                  }),
                })
              }
              className={cn(
                "group relative flex flex-col text-left w-full",
                "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
                "transition-all duration-200",
                "hover:shadow-md",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:ring-offset-2",
              )}
            >
              <div className="flex flex-col justify-between w-full bg-white dark:bg-background rounded-lg p-6 border shadow-sm group-hover:border-border/80 transition-colors overflow-hidden">
                <div className="w-full h-full flex items-center justify-center">
                  <Lottie
                    animationData={newProjectAnimation}
                    loop={true}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between w-full px-4 py-3">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium text-foreground">
                    New Project
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    Create a new AI project from scratch
                  </span>
                </div>
                <Kbd className="bg-accent border text-muted-foreground text-xs">
                  ⌘J
                </Kbd>
              </div>
            </button>

            <button
              className={cn(
                "group relative flex flex-col text-left w-full",
                "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
                "transition-all duration-200",
                "hover:shadow-md",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:ring-offset-2",
              )}
            >
              <div className="flex flex-col justify-between w-full bg-white dark:bg-background rounded-lg p-6 border shadow-sm group-hover:border-border/80 transition-colors overflow-hidden">
                <div className="w-full h-full flex items-center justify-center">
                  <Lottie
                    animationData={githubAnimation}
                    loop={true}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between w-full px-4 py-3">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium text-foreground">
                    Import
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    Import an existing project from GitHub
                  </span>
                </div>
                <Kbd className="bg-accent border text-muted-foreground text-xs">
                  ⌘I
                </Kbd>
              </div>
            </button>
          </div>

          {/* Projects List */}
          <ProjectsList onViewAll={() => setCommandDialogOpen(true)} />
        </div>
      </div>
    </>
  );
}
