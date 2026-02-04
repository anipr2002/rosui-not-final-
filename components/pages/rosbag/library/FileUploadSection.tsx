"use client";

import { useRef, useState } from "react";
import { useUploadFile } from "@convex-dev/r2/react";
import { useConvex, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Upload,
  CloudUpload,
  Lock,
  Loader2,
  X,
  Check,
  AlertCircle,
  File as FileIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface FileUploadSectionProps {
  plan: string;
}

interface UploadQueueItem {
  id: string;
  file: File;
  status: "pending" | "uploading" | "completed" | "error";
  progress: number;
  error?: string;
}

export function FileUploadSection({ plan }: FileUploadSectionProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useUploadFile(api.rosbagLibrary);
  const convex = useConvex();
  const renameFile = useMutation(api.rosbagLibrary.renameFile);
  const isFree = plan === "free";

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isFree) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (isFree) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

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

    // Clear input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Process uploads simultaneously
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
      // Simulate progress since useUploadFile doesn't support it yet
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

      // Upload file
      const result = await uploadFile(item.file);

      clearInterval(progressInterval);
      updateItemStatus(item.id, { progress: 100 });

      // If we got a key back (assuming string), rename the file
      if (typeof result === "string") {
        const key = result;
        // Small delay to ensure DB consistency
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Find the file by key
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
    } catch (error: any) {
      console.error("Upload failed:", error);
      updateItemStatus(item.id, {
        status: "error",
        error: error.message || "Upload failed",
      });
      toast.error(`Failed to upload ${item.file.name}`);
    }
  };

  const removeCompleted = () => {
    setQueue((prev) => prev.filter((item) => item.status !== "completed"));
  };

  if (isFree) {
    return (
      <div className="border border-dashed border-border rounded-xl p-8 bg-muted/30 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
          <Lock className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-foreground">
            Uploads Locked
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Upgrade to Plus or Pro plan to unlock cloud storage and start
            uploading your .mcap files.
          </p>
        </div>
        <Button variant="outline" disabled>
          Upgrade Plan
        </Button>
      </div>
    );
  }

  const isUploading = queue.some((item) => item.status === "uploading");

  return (
    <div className="space-y-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative group cursor-pointer",
          "border-2 border-dashed rounded-xl transition-all duration-200",
          isDragOver
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
          isUploading && "pointer-events-none opacity-50"
        )}
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mcap"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          disabled={isUploading}
        />

        <div className="flex flex-col items-center justify-center gap-4 py-8">
          <div
            className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
              isDragOver
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
            )}
          >
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <CloudUpload className="h-6 w-6" />
            )}
          </div>

          <div className="text-center space-y-1">
            <h3 className="text-sm font-medium text-foreground">
              {isUploading
                ? "Uploading files..."
                : "Click to upload or drag and drop"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Multiple .mcap files allowed
            </p>
          </div>
        </div>
      </div>

      {/* Upload Queue */}
      {queue.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Uploads</h4>
            {queue.some((i) => i.status === "completed") && (
              <Button
                variant="ghost"
                size="sm"
                className="h-auto py-0 text-xs"
                onClick={removeCompleted}
              >
                Clear completed
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {queue.map((item) => (
              <div
                key={item.id}
                className="bg-card border rounded-lg p-3 flex items-center gap-3"
              >
                <div className="p-2 bg-muted rounded shrink-0">
                  <FileIcon className="h-4 w-4 text-muted-foreground" />
                </div>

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

                <div className="shrink-0">
                  {item.status === "completed" ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : item.status === "error" ? (
                    <AlertCircle className="h-4 w-4 text-destructive" />
                  ) : (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
