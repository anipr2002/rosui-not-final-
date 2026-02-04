"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useConvex } from "convex/react";
import { useUploadFile } from "@convex-dev/r2/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { HardDrive, Upload, ChevronLeft, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { CeramicButton } from "@/components/ui/custom-button";
import { StorageUsageBar } from "./StorageUsageBar";
import { FileList } from "./FileList";
import { FolderList } from "./FolderList";
import { CreateFolderDialog } from "./CreateFolderDialog";
import { Button } from "@/components/ui/button";

interface UploadQueueItem {
  id: string;
  file: File;
  status: "pending" | "uploading" | "completed" | "error";
  progress: number;
  error?: string;
}

export function RosbagLibraryPage() {
  const [currentFolderId, setCurrentFolderId] = useState<
    Id<"rosbagFolders"> | undefined
  >(undefined);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fileData = useQuery(api.rosbagLibrary.getStorageUsage);
  const files = useQuery(api.rosbagLibrary.listFilesInFolder, {
    folderId: currentFolderId,
  });
  const folders = useQuery(api.rosbagLibrary.listFolders, {
    parentId: currentFolderId,
  });
  const currentFolder = useQuery(
    api.rosbagLibrary.getFolder,
    currentFolderId ? { folderId: currentFolderId } : "skip"
  );

  const uploadFile = useUploadFile(api.rosbagLibrary);
  const convex = useConvex();
  const renameFile = useMutation(api.rosbagLibrary.renameFile);

  const isFree = fileData?.plan === "free";
  const isUploading = queue.some((item) => item.status === "uploading");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = async (fileList: FileList) => {
    const newFiles = Array.from(fileList).filter((file) =>
      file.name.endsWith(".mcap")
    );

    if (newFiles.length < fileList.length) {
      toast.error("Some files were skipped", {
        description: "Only .mcap files are allowed",
      });
    }

    if (newFiles.length === 0) return;

    const newQueueItems: UploadQueueItem[] = newFiles.map((file) => ({
      id: Math.random().toString(36).substring(7),
      file,
      status: "pending",
      progress: 0,
    }));

    setQueue((prev) => [...prev, ...newQueueItems]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    await Promise.all(newQueueItems.map((item) => processUpload(item)));
  };

  const updateItemStatus = (id: string, updates: Partial<UploadQueueItem>) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const processUpload = async (item: UploadQueueItem) => {
    updateItemStatus(item.id, { status: "uploading", progress: 0 });

    try {
      const progressInterval = setInterval(() => {
        setQueue((prev) => {
          const currentItem = prev.find((i) => i.id === item.id);
          if (
            currentItem &&
            currentItem.status === "uploading" &&
            currentItem.progress < 90
          ) {
            return prev.map((i) =>
              i.id === item.id ? { ...i, progress: i.progress + 10 } : i
            );
          }
          return prev;
        });
      }, 500);

      const result = await uploadFile(item.file);

      clearInterval(progressInterval);
      updateItemStatus(item.id, { progress: 100 });

      if (typeof result === "string") {
        const key = result;
        await new Promise((resolve) => setTimeout(resolve, 500));

        const fileRecord = await convex.query(api.rosbagLibrary.getFileByKey, {
          key,
        });

        if (fileRecord) {
          await renameFile({
            fileId: fileRecord._id,
            name: item.file.name,
          });
        }
      }

      updateItemStatus(item.id, { status: "completed" });
      toast.success(`Uploaded ${item.file.name}`);

      // Remove from queue after a delay
      setTimeout(() => {
        setQueue((prev) => prev.filter((i) => i.id !== item.id));
      }, 2000);
    } catch (error: any) {
      console.error("Upload failed:", error);
      updateItemStatus(item.id, {
        status: "error",
        error: error.message || "Upload failed",
      });
      toast.error(`Failed to upload ${item.file.name}`);
    }
  };

  const handleFolderClick = (folderId: Id<"rosbagFolders">) => {
    setCurrentFolderId(folderId);
  };

  const handleBackToRoot = () => {
    if (currentFolder?.parentId) {
      setCurrentFolderId(currentFolder.parentId);
    } else {
      setCurrentFolderId(undefined);
    }
  };

  return (
    <div className="flex flex-col w-full px-4 py-6">
      <div className="w-full max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-3">
            <HardDrive className="h-6 w-6" />
            Rosbag Library
          </h1>
          <p className="text-[13px] text-muted-foreground mt-1 max-w-2xl text-pretty">
            Store and manage your .mcap rosbag recordings. Upload limits depend
            on your plan.
          </p>
        </div>

        {/* Stats */}
        {fileData && (
          <StorageUsageBar
            used={fileData.used}
            limit={fileData.limit}
            plan={fileData.plan}
            fileCount={fileData.fileCount}
          />
        )}

        {/* Action Bar */}
        <div className="flex items-center justify-between">
          {/* Left side: Navigation */}
          <div className="flex items-center gap-2">
            {currentFolderId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToRoot}
                className="h-8"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                {currentFolder?.parentId ? "Back" : "All Files"}
              </Button>
            )}
            {currentFolderId && currentFolder && (
              <span className="text-sm font-medium text-foreground">
                {currentFolder.name}
              </span>
            )}
          </div>

          {/* Right side: Actions */}
          <div className="flex items-center gap-2">
            {!isFree && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mcap"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                  disabled={isUploading}
                />
                <CeramicButton
                  className="px-6"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  {isUploading ? "Uploading..." : "Upload Files"}
                </CeramicButton>
              </>
            )}
            <CreateFolderDialog parentId={currentFolderId} />
          </div>
        </div>

        {/* Upload Progress */}
        {queue.length > 0 && (
          <div className="space-y-2">
            {queue.map((item) => (
              <div
                key={item.id}
                className="bg-card border rounded-lg p-3 flex items-center gap-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate max-w-[200px]">
                      {item.file.name}
                    </span>
                    <span className="text-muted-foreground">
                      {item.status === "completed"
                        ? "Completed"
                        : item.status === "error"
                          ? "Failed"
                          : `${item.progress}%`}
                    </span>
                  </div>
                  <Progress value={item.progress} className="h-1.5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Folders */}
        {folders && folders.length > 0 && (
          <div>
            <h2 className="text-lg font-medium mb-4">Folders</h2>
            <FolderList
              folders={folders}
              isLoading={folders === undefined}
              onFolderClick={handleFolderClick}
            />
          </div>
        )}

        {/* Files */}
        <div>
          <h2 className="text-lg font-medium mb-4">Files</h2>
          <FileList
            files={files}
            isLoading={files === undefined}
            currentFolderId={currentFolderId}
          />
        </div>
      </div>
    </div>
  );
}
