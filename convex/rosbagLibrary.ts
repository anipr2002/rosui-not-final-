import { v } from "convex/values";
import { R2 } from "@convex-dev/r2";
import { components } from "./_generated/api";
import {
  internalMutation,
  mutation,
  query,
  internalAction,
} from "./_generated/server";
import { getCurrentUserOrThrow } from "./users";
import { internal } from "./_generated/api";

// Storage limits in bytes
const STORAGE_LIMITS = {
  free: 0, // Cannot upload
  plus: 10 * 1024 * 1024 * 1024, // 10 GB
  pro: 100 * 1024 * 1024 * 1024, // 100 GB
} as const;

// Initialize R2 component
export const r2 = new R2(components.r2);

// Export client API for upload hook
export const { generateUploadUrl, syncMetadata } = r2.clientApi({
  checkUpload: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }
    const user = await ctx.db
      .query("users")
      .withIndex("byExternalId", (q) => q.eq("externalId", identity.subject))
      .first();

    if (!user) {
      throw new Error("User not found");
    }

    const plan = (user.plan ?? "free") as keyof typeof STORAGE_LIMITS;

    if (plan === "free") {
      throw new Error(
        "Free plan does not allow file uploads. Please upgrade to Plus or Pro."
      );
    }

    // Check storage limit
    const files = await ctx.db
      .query("rosbagFiles")
      // @ts-ignore - Generic context typing issue
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .collect();

    const totalUsed = files.reduce(
      (sum, file) => sum + (file.size as number),
      0
    );
    const limit = STORAGE_LIMITS[plan];

    if (totalUsed >= limit) {
      throw new Error(
        `Storage limit reached. You are using ${formatBytes(totalUsed)} of ${formatBytes(limit)}.`
      );
    }
  },
  onUpload: async (ctx, _bucket, key) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("byExternalId", (q) => q.eq("externalId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    // Get file ID for the scheduled update
    const fileId = await ctx.db.insert("rosbagFiles", {
      userId: user._id,
      key,
      name: key, // Will be updated by user
      size: 0, // Will be updated asynchronously
      uploadedAt: Date.now(),
    });

    // Schedule metadata update to run immediately
    await ctx.scheduler.runAfter(0, internal.rosbagLibrary.updateFileMetadata, {
      fileId,
      key,
    });
  },
});

// List all rosbag files for current user
export const listFiles = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const files = await ctx.db
      .query("rosbagFiles")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    // Add download URLs to files
    return Promise.all(
      files.map(async (file) => ({
        ...file,
        url: await r2.getUrl(file.key, { expiresIn: 60 * 60 }), // 1 hour expiry
      }))
    );
  },
});

// Rename a file
export const renameFile = mutation({
  args: {
    fileId: v.id("rosbagFiles"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const file = await ctx.db.get(args.fileId);

    if (!file) {
      throw new Error("File not found");
    }

    if (file.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.fileId, { name: args.name });
  },
});

// Delete a file from R2 and database
export const deleteFile = mutation({
  args: {
    fileId: v.id("rosbagFiles"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const file = await ctx.db.get(args.fileId);

    if (!file) {
      throw new Error("File not found");
    }

    if (file.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Delete from R2
    await r2.deleteObject(ctx, file.key);

    // Delete from database
    await ctx.db.delete(args.fileId);
  },
});

// Get storage usage for current user
export const getStorageUsage = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);
    const plan = user.plan ?? "free";

    const files = await ctx.db
      .query("rosbagFiles")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .collect();

    const used = files.reduce((sum, file) => sum + file.size, 0);
    const limit = STORAGE_LIMITS[plan];

    return {
      used,
      limit,
      plan,
      fileCount: files.length,
    };
  },
});

// Helper function to format bytes
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Internal action to fetch file size from R2 via GET request with range
export const updateFileMetadata = internalAction({
  args: {
    fileId: v.id("rosbagFiles"),
    key: v.string(),
  },
  handler: async (ctx, args) => {
    console.log(
      `[updateFileMetadata] Starting for key: ${args.key}, fileId: ${args.fileId}`
    );

    try {
      // Get a signed URL for the file
      const url = await r2.getUrl(args.key, { expiresIn: 60 });

      if (!url) {
        console.error(
          `[updateFileMetadata] Failed to get URL for key: ${args.key}`
        );
        return;
      }

      console.log(
        `[updateFileMetadata] Got URL, fetching metadata via GET with Range header`
      );

      // Make a GET request with Range header to get just 1 byte
      // This gives us Content-Range header which includes total file size
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Range: "bytes=0-0", // Request only first byte
        },
      });

      // 206 Partial Content is the success response for range requests
      if (response.status !== 206 && !response.ok) {
        console.error(
          `[updateFileMetadata] Request failed: ${response.status} ${response.statusText}`
        );
        return;
      }

      // Content-Range header format: "bytes 0-0/TOTAL_SIZE"
      const contentRange = response.headers.get("content-range");
      console.log(`[updateFileMetadata] Content-Range header: ${contentRange}`);

      let fileSize = 0;

      if (contentRange) {
        // Parse "bytes 0-0/195493888" -> extract 195493888
        const match = contentRange.match(/\/(\d+)$/);
        if (match) {
          fileSize = parseInt(match[1], 10);
        }
      } else {
        // Fallback: check Content-Length (for smaller files that might not use range)
        const contentLength = response.headers.get("content-length");
        console.log(
          `[updateFileMetadata] Content-Length header: ${contentLength}`
        );
        fileSize = contentLength ? parseInt(contentLength, 10) : 0;
      }

      console.log(`[updateFileMetadata] Parsed file size: ${fileSize}`);

      if (fileSize > 0) {
        await ctx.runMutation(internal.rosbagLibrary.patchFileSize, {
          fileId: args.fileId,
          size: fileSize,
        });
        console.log(
          `[updateFileMetadata] Successfully patched file size: ${fileSize} bytes`
        );
      } else {
        console.warn(
          `[updateFileMetadata] Got zero or invalid file size for key: ${args.key}`
        );
      }
    } catch (error) {
      console.error(`[updateFileMetadata] Error:`, error);
    }
  },
});
// Internal mutation to update file size
export const patchFileSize = internalMutation({
  args: {
    fileId: v.id("rosbagFiles"),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.fileId, { size: args.size });
  },
});

// Get file by key (for renaming after upload)
export const getFileByKey = query({
  args: {
    key: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const file = await ctx.db
      .query("rosbagFiles")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("key"), args.key))
      .first();

    return file;
  },
});

// Re-sync file metadata for a single file (for fixing 0 B size)
export const resyncFileSize = mutation({
  args: {
    fileId: v.id("rosbagFiles"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const file = await ctx.db.get(args.fileId);

    if (!file) {
      throw new Error("File not found");
    }

    if (file.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Schedule metadata update
    await ctx.scheduler.runAfter(0, internal.rosbagLibrary.updateFileMetadata, {
      fileId: args.fileId,
      key: file.key,
    });

    return { scheduled: true };
  },
});

// Re-sync all file sizes for current user
export const resyncAllFileSizes = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const files = await ctx.db
      .query("rosbagFiles")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .collect();

    // Schedule metadata update for all files
    for (const file of files) {
      await ctx.scheduler.runAfter(
        0,
        internal.rosbagLibrary.updateFileMetadata,
        {
          fileId: file._id,
          key: file.key,
        }
      );
    }

    return { scheduled: files.length };
  },
});

// Admin action to resync ALL file sizes (can be run from dashboard)
export const adminResyncAllFileSizes = internalMutation({
  args: {},
  handler: async (ctx) => {
    const files = await ctx.db.query("rosbagFiles").collect();

    console.log(
      `[adminResyncAllFileSizes] Found ${files.length} files to resync`
    );

    // Schedule metadata update for all files
    for (const file of files) {
      await ctx.scheduler.runAfter(
        0,
        internal.rosbagLibrary.updateFileMetadata,
        {
          fileId: file._id,
          key: file.key,
        }
      );
    }

    return { scheduled: files.length };
  },
});

// ============= FOLDER OPERATIONS =============

// Create a new folder
export const createFolder = mutation({
  args: {
    name: v.string(),
    parentId: v.optional(v.id("rosbagFolders")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    // Validate name
    if (!args.name.trim()) {
      throw new Error("Folder name cannot be empty");
    }

    // Check for duplicate folder names within the same parent
    const existingFolder = await ctx.db
      .query("rosbagFolders")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(
          q.eq(q.field("name"), args.name.trim()),
          args.parentId
            ? q.eq(q.field("parentId"), args.parentId)
            : q.eq(q.field("parentId"), undefined)
        )
      )
      .first();

    if (existingFolder) {
      throw new Error("A folder with this name already exists");
    }

    const folderId = await ctx.db.insert("rosbagFolders", {
      userId: user._id,
      name: args.name.trim(),
      parentId: args.parentId,
      createdAt: Date.now(),
    });

    return folderId;
  },
});

// List all folders for current user
export const listFolders = query({
  args: {
    parentId: v.optional(v.id("rosbagFolders")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const folders = await ctx.db
      .query("rosbagFolders")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .filter((q) =>
        args.parentId
          ? q.eq(q.field("parentId"), args.parentId)
          : q.eq(q.field("parentId"), undefined)
      )
      .collect();

    // Get file count for each folder
    return Promise.all(
      folders.map(async (folder) => {
        const fileCount = await ctx.db
          .query("rosbagFiles")
          .withIndex("byFolderId", (q) => q.eq("folderId", folder._id))
          .collect();
        return {
          ...folder,
          fileCount: fileCount.length,
        };
      })
    );
  },
});

// Rename a folder
export const renameFolder = mutation({
  args: {
    folderId: v.id("rosbagFolders"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const folder = await ctx.db.get(args.folderId);

    if (!folder) {
      throw new Error("Folder not found");
    }

    if (folder.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    if (!args.name.trim()) {
      throw new Error("Folder name cannot be empty");
    }

    await ctx.db.patch(args.folderId, { name: args.name.trim() });
  },
});

// Delete a folder (only if empty)
export const deleteFolder = mutation({
  args: {
    folderId: v.id("rosbagFolders"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const folder = await ctx.db.get(args.folderId);

    if (!folder) {
      throw new Error("Folder not found");
    }

    if (folder.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Check if folder has files
    const filesInFolder = await ctx.db
      .query("rosbagFiles")
      .withIndex("byFolderId", (q) => q.eq("folderId", args.folderId))
      .first();

    if (filesInFolder) {
      throw new Error(
        "Cannot delete folder that contains files. Move or delete files first."
      );
    }

    // Check if folder has subfolders
    const subfolders = await ctx.db
      .query("rosbagFolders")
      .withIndex("byParentId", (q) => q.eq("parentId", args.folderId))
      .first();

    if (subfolders) {
      throw new Error("Cannot delete folder that contains subfolders.");
    }

    await ctx.db.delete(args.folderId);
  },
});

// Move file to a folder
export const moveFileToFolder = mutation({
  args: {
    fileId: v.id("rosbagFiles"),
    folderId: v.optional(v.id("rosbagFolders")), // null/undefined = move to root
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const file = await ctx.db.get(args.fileId);

    if (!file) {
      throw new Error("File not found");
    }

    if (file.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Validate folder exists and belongs to user
    if (args.folderId) {
      const folder = await ctx.db.get(args.folderId);
      if (!folder) {
        throw new Error("Folder not found");
      }
      if (folder.userId !== user._id) {
        throw new Error("Unauthorized");
      }
    }

    await ctx.db.patch(args.fileId, { folderId: args.folderId });
  },
});

// Get folder by ID (for breadcrumb navigation)
export const getFolder = query({
  args: {
    folderId: v.id("rosbagFolders"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const folder = await ctx.db.get(args.folderId);

    if (!folder || folder.userId !== user._id) {
      return null;
    }

    return folder;
  },
});

// List files in a specific folder (or root)
export const listFilesInFolder = query({
  args: {
    folderId: v.optional(v.id("rosbagFolders")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const files = await ctx.db
      .query("rosbagFiles")
      .withIndex("byUserId", (q) => q.eq("userId", user._id))
      .filter((q) =>
        args.folderId
          ? q.eq(q.field("folderId"), args.folderId)
          : q.eq(q.field("folderId"), undefined)
      )
      .order("desc")
      .collect();

    // Add download URLs to files
    return Promise.all(
      files.map(async (file) => ({
        ...file,
        url: await r2.getUrl(file.key, { expiresIn: 60 * 60 }), // 1 hour expiry
      }))
    );
  },
});
