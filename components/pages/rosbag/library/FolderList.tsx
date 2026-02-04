"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import {
  FolderIcon,
  MoreVertical,
  Pencil,
  Trash2,
  FolderOpen,
} from "lucide-react";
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
import { cn } from "@/lib/utils";

interface FolderListProps {
  folders:
    | {
        _id: Id<"rosbagFolders">;
        name: string;
        createdAt: number;
        fileCount: number;
      }[]
    | undefined;
  isLoading: boolean;
  onFolderClick: (folderId: Id<"rosbagFolders">) => void;
}

export function FolderList({
  folders,
  isLoading,
  onFolderClick,
}: FolderListProps) {
  const [deleteId, setDeleteId] = useState<Id<"rosbagFolders"> | null>(null);
  const [editId, setEditId] = useState<Id<"rosbagFolders"> | null>(null);
  const [newName, setNewName] = useState("");

  const deleteFolder = useMutation(api.rosbagLibrary.deleteFolder);
  const renameFolder = useMutation(api.rosbagLibrary.renameFolder);

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await deleteFolder({ folderId: deleteId });
      toast.success("Folder deleted successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete folder");
    } finally {
      setDeleteId(null);
    }
  };

  const handleRename = async () => {
    if (!editId || !newName.trim()) return;

    try {
      await renameFolder({ folderId: editId, name: newName.trim() });
      toast.success("Folder renamed successfully");
      setEditId(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to rename folder");
    }
  };

  const startEdit = (id: Id<"rosbagFolders">, currentName: string) => {
    setEditId(id);
    setNewName(currentName);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-muted/40 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  if (!folders || folders.length === 0) {
    return null;
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {folders.map((folder) => (
          <div
            key={folder._id}
            className={cn(
              "group relative flex flex-col p-4 rounded-lg border bg-background",
              "hover:bg-muted/30 transition-colors cursor-pointer"
            )}
          >
            {editId === folder._id ? (
              <div
                className="flex flex-col gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename();
                    if (e.key === "Escape") setEditId(null);
                  }}
                  autoFocus
                />
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    className="h-7 text-xs flex-1"
                    onClick={handleRename}
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs flex-1"
                    onClick={() => setEditId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div
                  className="flex-1"
                  onClick={() => onFolderClick(folder._id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded mb-2">
                      <FolderIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onFolderClick(folder._id);
                          }}
                        >
                          <FolderOpen className="mr-2 h-4 w-4" />
                          Open
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            startEdit(folder._id, folder.name);
                          }}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteId(folder._id);
                          }}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <h3 className="font-medium text-sm truncate">
                    {folder.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {folder.fileCount} file{folder.fileCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Delete Folder Dialog */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete folder?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the folder. The folder must be empty to delete
              it.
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
    </>
  );
}
