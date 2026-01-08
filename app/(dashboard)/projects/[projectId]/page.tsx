import { ProjectIdView } from "@/components/ai-project/projects/components/project-id-view";
import { Id } from "@/convex/_generated/dataModel";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectIdView projectId={projectId as Id<"projects">} />;
}
