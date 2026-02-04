"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import {
  MoreVertical,
  Download,
  Trash2,
  FileText,
  Pencil,
  HardDrive,
  ChevronDown,
  Loader2,
  FolderInput,
} from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { BulkActionBar } from "@/components/misc-components/bulk-action-bar";
import { MoveToFolderDialog } from "./MoveToFolderDialog";
import { Id as ConvexId } from "@/convex/_generated/dataModel";

interface FileListProps {
  files:
    | {
        _id: Id<"rosbagFiles">;
        key: string;
        name: string;
        size: number;
        uploadedAt: number;
        url: string;
        folderId?: Id<"rosbagFolders">;
      }[]
    | undefined;
  isLoading: boolean;
  currentFolderId?: Id<"rosbagFolders">;
}

export function FileList({ files, isLoading, currentFolderId }: FileListProps) {
  const [deleteId, setDeleteId] = useState<Id<"rosbagFiles"> | null>(null);
  const [editId, setEditId] = useState<Id<"rosbagFiles"> | null>(null);
  const [newName, setNewName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<Id<"rosbagFiles">>>(
    new Set()
  );
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [moveFileId, setMoveFileId] = useState<Id<"rosbagFiles"> | null>(null);

  // State for expandable topic info
  const [expandedIds, setExpandedIds] = useState<Set<Id<"rosbagFiles">>>(
    new Set()
  );
  const [loadingTopics, setLoadingTopics] = useState<Set<Id<"rosbagFiles">>>(
    new Set()
  );
  const [topicsCache, setTopicsCache] = useState<
    Map<Id<"rosbagFiles">, { topic: string; messageType: string }[]>
  >(new Map());

  const deleteFile = useMutation(api.rosbagLibrary.deleteFile);
  const renameFile = useMutation(api.rosbagLibrary.renameFile);

  // Function to toggle expansion and load topics
  const toggleExpand = async (fileId: Id<"rosbagFiles">, fileUrl: string) => {
    const newExpanded = new Set(expandedIds);

    if (expandedIds.has(fileId)) {
      // Collapse
      newExpanded.delete(fileId);
      setExpandedIds(newExpanded);
    } else {
      // Expand
      newExpanded.add(fileId);
      setExpandedIds(newExpanded);

      // Load topics if not already cached
      if (!topicsCache.has(fileId)) {
        setLoadingTopics((prev) => new Set(prev).add(fileId));

        try {
          // Dynamically import MCAP reader
          const { McapIndexedReader } = await import("@mcap/core");

          // Fetch the file
          const response = await fetch(fileUrl);
          const buffer = await response.arrayBuffer();

          // Create readable interface
          const readable = {
            size: async () => BigInt(buffer.byteLength),
            read: async (offset: bigint, size: bigint) => {
              const start = Number(offset);
              const length = Number(size);
              return new Uint8Array(buffer, start, length);
            },
          };

          // Initialize reader
          const reader = await McapIndexedReader.Initialize({ readable });

          // Extract topic info
          const topics: { topic: string; messageType: string }[] = [];
          for (const channel of reader.channelsById.values()) {
            const schema = reader.schemasById.get(channel.schemaId);
            topics.push({
              topic: channel.topic,
              messageType: schema?.name ?? "unknown",
            });
          }

          setTopicsCache((prev) => new Map(prev).set(fileId, topics));
        } catch (error) {
          console.error("Failed to extract topics:", error);
          setTopicsCache((prev) => new Map(prev).set(fileId, []));
        } finally {
          setLoadingTopics((prev) => {
            const next = new Set(prev);
            next.delete(fileId);
            return next;
          });
        }
      }
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await deleteFile({ fileId: deleteId });
      toast.success("File deleted successfully");
    } catch (error) {
      toast.error("Failed to delete file");
    } finally {
      setDeleteId(null);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      // Delete files in parallel
      await Promise.all(
        Array.from(selectedIds).map((fileId) => deleteFile({ fileId }))
      );
      toast.success(`${selectedIds.size} file(s) deleted successfully`);
      setSelectedIds(new Set());
    } catch (error) {
      toast.error("Failed to delete files");
    } finally {
      setShowBulkDeleteDialog(false);
    }
  };

  const handleRename = async () => {
    if (!editId || !newName.trim()) return;

    // Find the original file to get its extension
    const originalFile = files?.find((f) => f._id === editId);
    if (!originalFile) return;

    // Extract the extension from the original filename
    const lastDotIndex = originalFile.name.lastIndexOf(".");
    const extension =
      lastDotIndex > 0 ? originalFile.name.substring(lastDotIndex) : "";

    // Combine new name with original extension
    const fullNewName = newName.trim() + extension;

    try {
      await renameFile({ fileId: editId, name: fullNewName });
      toast.success("File renamed successfully");
      setEditId(null);
    } catch (error) {
      toast.error("Failed to rename file");
    }
  };

  const startEdit = (id: Id<"rosbagFiles">, currentName: string) => {
    setEditId(id);
    // Extract filename without extension
    const lastDotIndex = currentName.lastIndexOf(".");
    const nameWithoutExt =
      lastDotIndex > 0 ? currentName.substring(0, lastDotIndex) : currentName;
    setNewName(nameWithoutExt);
  };

  const toggleSelection = (id: Id<"rosbagFiles">) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (!files) return;
    if (selectedIds.size === files.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(files.map((f) => f._id)));
    }
  };

  const isAllSelected = files && selectedIds.size === files.length;
  const isSomeSelected = selectedIds.size > 0 && !isAllSelected;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  if (!files || files.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <HardDrive className="mx-auto h-12 w-12 opacity-20 mb-4" />
        <p>No rosbag files uploaded yet.</p>
      </div>
    );
  }

  return (
    <>
      {/* Bulk Action Bar */}
      <BulkActionBar
        show={selectedIds.size > 0}
        selectedCount={selectedIds.size}
        onCancel={() => setSelectedIds(new Set())}
        onDelete={() => setShowBulkDeleteDialog(true)}
      />

      <div className="bg-background rounded-lg border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all files"
                  className={cn(
                    isSomeSelected && "data-[state=checked]:bg-muted-foreground"
                  )}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="w-32">Size</TableHead>
              <TableHead className="w-48">Uploaded</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.map((file) => (
              <React.Fragment key={file._id}>
                <TableRow
                  data-state={
                    selectedIds.has(file._id) ? "selected" : undefined
                  }
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(file._id)}
                      onCheckedChange={() => toggleSelection(file._id)}
                      aria-label={`Select ${file.name}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded text-blue-600 dark:text-blue-400 shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>

                      {editId === file._id ? (
                        <div className="flex items-center gap-2 w-full">
                          <div className="flex items-center flex-1 min-w-0">
                            <Input
                              value={newName}
                              onChange={(e) => setNewName(e.target.value)}
                              className="h-8 text-sm rounded-r-none border-r-0"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleRename();
                                if (e.key === "Escape") setEditId(null);
                              }}
                              autoFocus
                            />
                            <span className="h-8 px-3 flex items-center text-sm bg-muted border border-l-0 rounded-r-md text-muted-foreground">
                              {file.name.substring(file.name.lastIndexOf("."))}
                            </span>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={handleRename}
                          >
                            <span className="sr-only">Save</span>-
                          </Button>
                        </div>
                      ) : (
                        <button
                          onClick={() => toggleExpand(file._id, file.url)}
                          className="flex items-center gap-2 font-medium truncate hover:text-primary transition-colors text-left"
                        >
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform duration-200",
                              expandedIds.has(file._id) && "rotate-180"
                            )}
                          />
                          <span className="truncate">{file.name}</span>
                        </button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {formatBytes(file.size)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {format(file.uploadedAt, "MMM d, yyyy h:mm a")}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <a
                            href={file.url}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => startEdit(file._id, file.name)}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setMoveFileId(file._id)}
                        >
                          <FolderInput className="mr-2 h-4 w-4" />
                          Move to Folder
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteId(file._id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>

                {/* Expanded Topics Row */}
                {expandedIds.has(file._id) && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={5} className="py-3">
                      <div className="pl-12">
                        {loadingTopics.has(file._id) ? (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Loading topics...
                          </div>
                        ) : topicsCache.has(file._id) &&
                          topicsCache.get(file._id)!.length > 0 ? (
                          <div className="space-y-2">
                            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                              Topics ({topicsCache.get(file._id)!.length})
                            </h4>
                            <div className="grid gap-1.5">
                              {topicsCache.get(file._id)!.map((t, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-3 text-sm py-1.5 px-3 bg-background rounded-md border"
                                >
                                  <code className="font-mono text-xs text-primary">
                                    {t.topic}
                                  </code>
                                  <span className="text-muted-foreground text-xs">
                                    {t.messageType}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No topics found in this file.
                          </p>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Single File Delete Dialog */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              file from storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog */}
      <AlertDialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} files?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete{" "}
              {selectedIds.size} file{selectedIds.size > 1 ? "s" : ""} from
              storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Move to Folder Dialog */}
      {moveFileId && (
        <MoveToFolderDialog
          open={!!moveFileId}
          onOpenChange={(open) => !open && setMoveFileId(null)}
          fileId={moveFileId}
          currentFolderId={currentFolderId}
          onMoved={() => setMoveFileId(null)}
        />
      )}
    </>
  );
}
