import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    // this the Clerk ID, stored in the subject JWT field
    externalId: v.string(),
    // Subscription plan - defaults to free if not set
    plan: v.optional(
      v.union(v.literal("free"), v.literal("plus"), v.literal("pro")),
    ),
  }).index("byExternalId", ["externalId"]),

  projects: defineTable({
    name: v.string(),
    userId: v.id("users"),
    updatedAt: v.number(),
    importedStatus: v.optional(
      v.union(
        v.literal("completed"),
        v.literal("importing"),
        v.literal("failed"),
      ),
    ),
    exportStatus: v.optional(
      v.union(
        v.literal("completed"),
        v.literal("failed"),
        v.literal("cancelled"),
      ),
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

  conversations: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    updatedAt: v.number(),
  }).index("by_project", ["projectId"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    projectId: v.id("projects"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    status: v.optional(
      v.union(
        v.literal("processing"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
    ),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_project_status", ["projectId", "status"]),

  // Rosbag library folders
  rosbagFolders: defineTable({
    userId: v.id("users"),
    name: v.string(),
    parentId: v.optional(v.id("rosbagFolders")), // For nested folders (future)
    createdAt: v.number(),
  })
    .index("byUserId", ["userId"])
    .index("byParentId", ["parentId"]),

  // Rosbag library files stored in Cloudflare R2
  rosbagFiles: defineTable({
    userId: v.id("users"),
    key: v.string(), // R2 object key
    name: v.string(), // Display name
    size: v.number(), // File size in bytes
    uploadedAt: v.number(), // Timestamp
    folderId: v.optional(v.id("rosbagFolders")), // Optional folder reference
  })
    .index("byUserId", ["userId"])
    .index("byKey", ["key"])
    .index("byFolderId", ["folderId"]),
});
