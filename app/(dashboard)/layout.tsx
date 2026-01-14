"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Button } from "@/components/ui/button";
import {
  CloudCheckIcon,
  CloudIcon,
  Command,
  LoaderIcon,
  Search,
} from "lucide-react";
import { RosConnectionStatus } from "@/components/misc-components/ros-connection-button";
import { useProject } from "@/components/ai-project/projects/hooks/use-projects";
import { EditableProjectName } from "@/components/ai-project/projects/components/editable-project-name";
import { Id } from "@/convex/_generated/dataModel";
import { formatDistanceToNow } from "date-fns";

const Layout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();

  // Generate breadcrumb items from pathname
  const pathSegments = pathname.split("/").filter((segment) => segment !== "");

  // Check if we're on a project page and extract the project ID
  const projectsIndex = pathSegments.findIndex(
    (segment) => segment === "projects"
  );
  const projectId =
    projectsIndex !== -1 && pathSegments[projectsIndex + 1]
      ? (pathSegments[projectsIndex + 1] as Id<"projects">)
      : undefined;

  // Fetch project data if we have a project ID - MUST be called before any early returns
  const project = useProject(projectId);

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/sign-in");
    }
  }, [isLoaded, isSignedIn, router]);

  // Loading state
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Not authenticated - show nothing while redirecting
  if (!isSignedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Capitalize and format segment names
  const formatSegment = (segment: string, index: number) => {
    // If this is the project ID segment and we have project data, show the project name
    if (index === projectsIndex + 1 && project?.name) {
      return project.name;
    }

    return segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <div className="min-w-0 overflow-hidden">
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0 overflow-hidden">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b">
            <div className="flex items-center gap-2 px-4 flex-1">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mr-2 data-[orientation=vertical]:h-4"
              />
              <Breadcrumb>
                <BreadcrumbList>
                  {pathSegments.map((segment, index) => {
                    const isLast = index === pathSegments.length - 1;
                    const href = `/${pathSegments
                      .slice(0, index + 1)
                      .join("/")}`;

                    const isProjectPage =
                      index === projectsIndex + 1 && projectId && isLast;
                    const displayName = formatSegment(segment, index);

                    return (
                      <React.Fragment key={segment}>
                        <BreadcrumbItem
                          className={index === 0 ? "hidden md:block" : ""}
                        >
                          {isLast ? (
                            <BreadcrumbPage>
                              {isProjectPage && project ? (
                                <EditableProjectName
                                  projectId={projectId}
                                  name={project.name}
                                />
                              ) : isProjectPage && project === undefined ? (
                                <LoaderIcon className="size-4 text-muted-foreground animate-spin" />
                              ) : (
                                displayName
                              )}
                            </BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink href={href}>
                              {displayName}
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                        {!isLast && (
                          <BreadcrumbSeparator
                            className={index === 0 ? "hidden md:block" : ""}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </BreadcrumbList>
              </Breadcrumb>
              {project?.importedStatus === "importing" ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <LoaderIcon className="size-4 text-muted-foreground animate-spin" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Importing project...</p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                project?.updatedAt && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <CloudCheckIcon className="size-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        Saved at{" "}
                        {formatDistanceToNow(new Date(project.updatedAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )
              )}
            </div>
            <div className="flex items-center gap-2 px-4">
              <RosConnectionStatus />
            </div>
          </header>

          {children}
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
};

export default Layout;
