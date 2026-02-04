"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { FolderIcon, Loader2, Home } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MoveToFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileId: Id<"rosbagFiles">;
  currentFolderId?: Id<"rosbagFolders">;
  onMoved?: () => void;
}

export function MoveToFolderDialog({
  open,
  onOpenChange,
  fileId,
  currentFolderId,
  onMoved,
}: MoveToFolderDialogProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<
    Id<"rosbagFolders"> | undefined
  >(undefined);
  const [isLoading, setIsLoading] = useState(false);

  const folders = useQuery(api.rosbagLibrary.listFolders, {
    parentId: undefined,
  });
  const moveFileToFolder = useMutation(api.rosbagLibrary.moveFileToFolder);

  const handleMove = async () => {
    setIsLoading(true);
    try {
      await moveFileToFolder({
        fileId,
        folderId: selectedFolderId,
      });
      toast.success("File moved successfully");
      onOpenChange(false);
      onMoved?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to move file");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move to Folder</DialogTitle>
          <DialogDescription>
            Select a folder to move this file to.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-2">
          {/* Root option */}
          <button
            type="button"
            onClick={() => setSelectedFolderId(undefined)}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors",
              "border hover:bg-muted/50",
              selectedFolderId === undefined &&
                currentFolderId !== undefined &&
                "ring-2 ring-primary bg-primary/5"
            )}
          >
            <div className="p-2 bg-muted rounded">
              <Home className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <div className="font-medium text-sm">Root</div>
              <div className="text-xs text-muted-foreground">
                Move to main library
              </div>
            </div>
          </button>

          {/* Folder list */}
          {folders === undefined ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : folders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No folders available
            </p>
          ) : (
            folders
              .filter((folder) => folder._id !== currentFolderId)
              .map((folder) => (
                <button
                  key={folder._id}
                  type="button"
                  onClick={() => setSelectedFolderId(folder._id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors",
                    "border hover:bg-muted/50",
                    selectedFolderId === folder._id &&
                      "ring-2 ring-primary bg-primary/5"
                  )}
                >
                  <div className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded">
                    <FolderIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <div className="font-medium text-sm">{folder.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {folder.fileCount} file{folder.fileCount !== 1 ? "s" : ""}
                    </div>
                  </div>
                </button>
              ))
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleMove}
            disabled={
              isLoading ||
              selectedFolderId === currentFolderId ||
              (selectedFolderId === undefined && currentFolderId === undefined)
            }
          >
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
