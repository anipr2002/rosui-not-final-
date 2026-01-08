import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";

export const useCreateFile = () => {
  return useMutation(api.files.createFile).withOptimisticUpdate(
    (localStore, args) => {
      const existingFiles = localStore.getQuery(api.files.getFolderContents, {
        projectId: args.projectId,
        parentId: args.parentId,
      });

      if (existingFiles !== undefined) {
        const now = Date.now();
        const newFile: Doc<"files"> = {
          _id: crypto.randomUUID() as Id<"files">,
          _creationTime: now,
          projectId: args.projectId,
          parentId: args.parentId,
          name: args.name,
          type: "file",
          content: args.content,
          updatedAt: now,
        };

        // Add the new file and sort: folders first, then files, alphabetically
        const updatedFiles = [...existingFiles, newFile].sort((a, b) => {
          if (a.type === "folder" && b.type === "file") return -1;
          if (a.type === "file" && b.type === "folder") return 1;
          return a.name.localeCompare(b.name);
        });

        localStore.setQuery(
          api.files.getFolderContents,
          {
            projectId: args.projectId,
            parentId: args.parentId,
          },
          updatedFiles
        );
      }
    }
  );
};

export const useCreateFolder = () => {
  return useMutation(api.files.createFolder).withOptimisticUpdate(
    (localStore, args) => {
      const existingFiles = localStore.getQuery(api.files.getFolderContents, {
        projectId: args.projectId,
        parentId: args.parentId,
      });

      if (existingFiles !== undefined) {
        const now = Date.now();
        const newFolder: Doc<"files"> = {
          _id: crypto.randomUUID() as Id<"files">,
          _creationTime: now,
          projectId: args.projectId,
          parentId: args.parentId,
          name: args.name,
          type: "folder",
          updatedAt: now,
        };

        // Add the new folder and sort: folders first, then files, alphabetically
        const updatedFiles = [...existingFiles, newFolder].sort((a, b) => {
          if (a.type === "folder" && b.type === "file") return -1;
          if (a.type === "file" && b.type === "folder") return 1;
          return a.name.localeCompare(b.name);
        });

        localStore.setQuery(
          api.files.getFolderContents,
          {
            projectId: args.projectId,
            parentId: args.parentId,
          },
          updatedFiles
        );
      }
    }
  );
};

export const useRenameFile = () => {
  return useMutation(api.files.renameFile).withOptimisticUpdate(
    (localStore, args) => {
      // Get the file to know its projectId and parentId
      const file = localStore.getQuery(api.files.getFile, { id: args.id });

      if (file) {
        const existingFiles = localStore.getQuery(api.files.getFolderContents, {
          projectId: file.projectId,
          parentId: file.parentId,
        });

        if (existingFiles !== undefined) {
          // Update the file name and re-sort
          const updatedFiles = existingFiles
            .map((f) =>
              f._id === args.id
                ? { ...f, name: args.newName, updatedAt: Date.now() }
                : f
            )
            .sort((a, b) => {
              if (a.type === "folder" && b.type === "file") return -1;
              if (a.type === "file" && b.type === "folder") return 1;
              return a.name.localeCompare(b.name);
            });

          localStore.setQuery(
            api.files.getFolderContents,
            {
              projectId: file.projectId,
              parentId: file.parentId,
            },
            updatedFiles
          );
        }

        // Also update the getFile query if it exists
        localStore.setQuery(
          api.files.getFile,
          { id: args.id },
          { ...file, name: args.newName, updatedAt: Date.now() }
        );
      }
    }
  );
};

export const useDeletFile = () => {
  return useMutation(api.files.deleteFile).withOptimisticUpdate(
    (localStore, args) => {
      // Get the file to know its projectId and parentId
      const file = localStore.getQuery(api.files.getFile, { id: args.id });

      if (file) {
        const existingFiles = localStore.getQuery(api.files.getFolderContents, {
          projectId: file.projectId,
          parentId: file.parentId,
        });

        if (existingFiles !== undefined) {
          // Remove the file/folder from the folder contents
          const updatedFiles = existingFiles.filter((f) => f._id !== args.id);

          localStore.setQuery(
            api.files.getFolderContents,
            {
              projectId: file.projectId,
              parentId: file.parentId,
            },
            updatedFiles
          );
        }

        // If it's a folder, also remove its direct children from the folder's contents view
        // (if that folder's contents are currently loaded)
        if (file.type === "folder") {
          const folderContents = localStore.getQuery(
            api.files.getFolderContents,
            {
              projectId: file.projectId,
              parentId: args.id,
            }
          );

          if (folderContents !== undefined) {
            // Clear the folder contents since the folder is being deleted
            localStore.setQuery(
              api.files.getFolderContents,
              {
                projectId: file.projectId,
                parentId: args.id,
              },
              []
            );
          }
        }
      }
    }
  );
};

export const useFolderContents = ({
  projectId,
  parentId,
  enabled = true,
}: {
  projectId: Id<"projects">;
  parentId?: Id<"files">;
  enabled?: boolean;
}) => {
  return useQuery(
    api.files.getFolderContents,
    enabled ? { projectId, parentId } : "skip"
  );
};

export const useFile = (fileId: Id<"files"> | null) => {
  return useQuery(api.files.getFile, fileId ? { id: fileId } : "skip");
};

export const useFilePath = (fileId: Id<"files"> | null) => {
  return useQuery(api.files.getFilePath, fileId ? { id: fileId } : "skip");
};

export const useUpdateFile = () => {
  return useMutation(api.files.updateFile);
};
