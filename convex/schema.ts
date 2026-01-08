import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    // this the Clerk ID, stored in the subject JWT field
    externalId: v.string(),
  }).index("byExternalId", ["externalId"]),

  projects: defineTable({
    name: v.string(),
    userId: v.id("users"),
    updatedAt: v.number(),
    importedStatus: v.optional(
      v.union(
        v.literal("completed"),
        v.literal("importing"),
        v.literal("failed")
      )
    ),
    exportStatus: v.optional(
      v.union(
        v.literal("completed"),
        v.literal("exporting"),
        v.literal("failed"),
        v.literal("cancelled")
      )
    ),
    exportRepoUrl: v.optional(v.string()),
  }).index("byUserId", ["userId"]),

  files: defineTable({
    projectId: v.id("projects"),
    parentId: v.optional(v.id("files")),
    name: v.string(),
    type: v.union(v.literal("file"), v.literal("folder")),
    content: v.optional(v.string()), // text files only
    storageId: v.optional(v.id("_storage")), // for binary files
    updatedAt: v.number(),
  })
    .index("byProjectId", ["projectId"])
    .index("byParentId", ["parentId"])
    .index("byProjectParent", ["projectId", "parentId"]),
});
