import { Id } from "@/convex/_generated/dataModel";
import { FileIcon } from "@react-symbols/icons/utils";
import { useFilePath } from "../../projects/hooks/use-files";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useEditor } from "../hooks/use-editor";
import React from "react";

export const FileBreadCrumbs = ({
  projectId,
}: {
  projectId: Id<"projects">;
}) => {
  const { activeTabId } = useEditor(projectId);
  const filePath = useFilePath(activeTabId);

  if (filePath === undefined || !activeTabId) {
    return (
      <Breadcrumb>
        <BreadcrumbList className="gap-0.5">
          <BreadcrumbItem className="text-sm">
            <BreadcrumbPage>&nbsp;</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );
  }

  if (filePath === null) {
    return <div>File not found</div>;
  }

  return (
    <div className="p-2 bg-background pl-4 border-b">
      <Breadcrumb>
        <BreadcrumbList className="sm:gap-0.5 gap-0.5">
          {filePath.map((file, index) => {
            const isLast = index === filePath.length - 1;
            return (
              <React.Fragment key={file._id}>
                <BreadcrumbItem className="text-sm">
                  {isLast ? (
                    <BreadcrumbPage className="flex items-center gap-1">
                      <FileIcon
                        fileName={file.name}
                        autoAssign
                        className="size-4"
                      />
                      {file.name}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink href={`#`}>{file.name}</BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
};
