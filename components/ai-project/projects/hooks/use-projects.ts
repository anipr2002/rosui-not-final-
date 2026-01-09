import { useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";

export const useProjects = () => {
  return useQuery(api.projects.get);
};

export const usePartialProjects = (limit: number) => {
  return useQuery(api.projects.getPartial, { limit });
};

export const useCreateProject = () => {
  return useMutation(api.projects.create).withOptimisticUpdate(
    (localStore, args) => {
      const existingProjects = localStore.getQuery(api.projects.get);
      const now = Date.now();
      const newProject = {
        _id: crypto.randomUUID() as Id<"projects">,
        _creationTime: now,
        name: args.name,
        userId: "anon" as Id<"users">,
        updatedAt: now,
      };

      // Update the full projects query
      if (existingProjects !== undefined) {
        localStore.setQuery(api.projects.get, {}, [
          newProject,
          ...existingProjects,
        ]);
      }

      // Update the partial projects query (used by ProjectsList with limit 6)
      const partialProjects = localStore.getQuery(api.projects.getPartial, {
        limit: 6,
      });
      if (partialProjects !== undefined) {
        localStore.setQuery(
          api.projects.getPartial,
          { limit: 6 },
          [newProject, ...partialProjects].slice(0, 6)
        );
      }
    }
  );
};

export const useProject = (projectId: Id<"projects"> | undefined) => {
  return useQuery(
    api.projects.getById,
    projectId ? { projectId } : "skip"
  );
};

export const useRenameProject = () => {
  return useMutation(api.projects.rename).withOptimisticUpdate(
    (localStore, args) => {
      const project = localStore.getQuery(api.projects.getById, {
        projectId: args.projectId,
      });
      if (project !== undefined && project !== null) {
        localStore.setQuery(
          api.projects.getById,
          {
            projectId: args.projectId,
          },
          {
            ...project,
            name: args.name,
            updatedAt: Date.now(),
          }
        );
      }

      const existingProjects = localStore.getQuery(api.projects.get);
      if (existingProjects !== undefined) {
        localStore.setQuery(
          api.projects.get,
          {},
          existingProjects.map((p) => {
            return p._id === args.projectId
              ? {
                  ...p,
                  name: args.name,
                  updatedAt: Date.now(),
                }
              : p;
          })
        );
      }
    }
  );
};
