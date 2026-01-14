import { Skeleton } from "@/components/ui/skeleton";
import { usePartialProjects } from "../hooks/use-projects";
import { Kbd } from "@/components/ui/kbd";
import { Doc } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { ArrowRightIcon, GlobeIcon, LoaderIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { FaExclamationTriangle, FaGithub, FaRocket } from "react-icons/fa";
import { cn } from "@/lib/utils";
interface ProjectsListProps {
  onViewAll?: () => void;
}

const formatTimestamp = (timestamp: number) => {
  return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
};

export const getProjectIcon = (project: Doc<"projects">) => {
  if (project.importedStatus === "completed") {
    return <FaGithub className="size-3.5 text-muted-foreground" />;
  }

  if (project.importedStatus === "failed") {
    return <FaExclamationTriangle className="size-3.5 text-muted-foreground" />;
  }

  if (project.importedStatus === "importing") {
    return (
      <LoaderIcon className="size-3.5 text-muted-foreground animate-spin" />
    );
  }

  return <GlobeIcon className="size-3.5 text-muted-foreground" />;
};

const ContinueCard = ({ data }: { data: Doc<"projects"> }) => {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        Last Updated
      </span>
      <Link
        href={`/projects/${data._id}`}
        className={cn(
          "group relative flex flex-col text-left w-full",
          "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
          "transition-all duration-200 hover:shadow-md"
        )}
      >
        <div className="flex flex-col w-full h-full bg-white dark:bg-background rounded-lg p-4 border shadow-sm group-hover:border-border/80 transition-colors">
          <div className="flex items-center justify-between w-full mb-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {getProjectIcon(data)}
              <span className="truncate text-sm font-medium text-foreground">
                {data.name}
              </span>
            </div>
            <ArrowRightIcon className="size-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 ml-2" />
          </div>
          <span className="text-xs text-muted-foreground group-hover:text-foreground/80 transition-colors">
            {formatTimestamp(data.updatedAt)}
          </span>
        </div>
      </Link>
    </div>
  );
};

const ProjectItem = ({ data }: { data: Doc<"projects"> }) => {
  return (
    <Link
      className={cn(
        "text-sm font-medium py-2 px-3 rounded-md",
        "flex items-center justify-between w-full group",
        "text-foreground/70 hover:text-foreground hover:bg-muted/50",
        "transition-all duration-200"
      )}
      href={`/projects/${data._id}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {getProjectIcon(data)}
        <span className="truncate">{data.name}</span>
      </div>
      <span className="text-xs text-muted-foreground group-hover:text-foreground/80 transition-colors shrink-0 ml-2">
        {formatTimestamp(data.updatedAt)}
      </span>
    </Link>
  );
};

export const ProjectsList = ({ onViewAll }: ProjectsListProps) => {
  const projects = usePartialProjects(6);

  if (projects === undefined)
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );

  const [mostRecent, ...rest] = projects;

  return (
    <div className="flex flex-col gap-4">
      {mostRecent && <ContinueCard data={mostRecent} />}
      {rest.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Recent Projects
            </span>
            <button
              onClick={onViewAll}
              className={cn(
                "flex items-center gap-2 text-xs",
                "text-muted-foreground hover:text-foreground",
                "transition-colors focus-visible:outline-none",
                "focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:ring-offset-2 rounded"
              )}
            >
              <span>View all</span>
              <Kbd className="bg-accent border text-muted-foreground text-xs">
                ⌘K
              </Kbd>
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {rest.map((project) => (
              <ProjectItem key={project._id} data={project} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
