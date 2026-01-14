"use client";

import React, { useCallback, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import { useRecordingStore } from "@/lib/stores/recordingStore";
import {
  Download,
  Cloud,
  HardDrive,
  FileText,
  Check,
  Pencil,
} from "lucide-react";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function RecordingActions() {
  const status = useRecordingStore((s) => s.status);
  const recordedBlob = useRecordingStore((s) => s.recordedBlob);
  const filename = useRecordingStore((s) => s.filename);
  const setFilename = useRecordingStore((s) => s.setFilename);
  const stats = useRecordingStore((s) => s.stats);

  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState("");

  const isStopped = status === "stopped";
  const hasRecording = isStopped && recordedBlob !== null;

  // Initialize edited name when filename changes
  useEffect(() => {
    if (filename) {
      // Remove .mcap extension for editing
      setEditedName(filename.replace(/\.mcap$/, ""));
    }
  }, [filename]);

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (editedName.trim()) {
      // Ensure .mcap extension
      const newFilename = editedName.trim().endsWith(".mcap")
        ? editedName.trim()
        : `${editedName.trim()}.mcap`;
      setFilename(newFilename);
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditedName(filename.replace(/\.mcap$/, ""));
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveEdit();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  const handleDownload = useCallback(() => {
    if (!recordedBlob || !filename) return;

    const url = URL.createObjectURL(recordedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [recordedBlob, filename]);

  if (!hasRecording) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Download Section */}
      <SettingsSection
        title="Download Recording"
        description="Your recording is ready. Rename if needed and download the MCAP file."
      >
        {/* Filename editor */}
        <SettingsField
          label="Filename"
          description="Click to rename the recording file"
          alignment="center"
        >
          {isEditing ? (
            <div className="flex gap-2">
              <Input
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={handleSaveEdit}
                autoFocus
                className="h-9 font-mono text-sm"
                placeholder="recording_name"
              />
              <span className="flex items-center text-sm text-muted-foreground">
                .mcap
              </span>
            </div>
          ) : (
            <button
              onClick={handleStartEdit}
              className="flex items-center gap-2 px-3 py-2 w-full text-left rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="font-mono text-sm truncate flex-1">
                {filename}
              </span>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </button>
          )}
        </SettingsField>

        <div className="p-6 pt-0">
          {/* File info card */}
          <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner mb-4">
            <div className="bg-white dark:bg-background rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="h-4 w-4" />
                    {formatSize(recordedBlob?.size ?? 0)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-green-500" />
                    {stats.messageCount.toLocaleString()} messages
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    {stats.topicMessageCounts.size} topics
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Download button */}
          <Button onClick={handleDownload} size="lg" className="w-full gap-2">
            <Download className="h-5 w-5" />
            Download MCAP File
          </Button>
        </div>
      </SettingsSection>

      {/* Cloud Upload Placeholder */}
      <SettingsSection
        title="Cloud Storage"
        description="Upload your recording to cloud storage for easy access and sharing."
      >
        <div className="p-6">
          <div className="bg-muted/50 rounded-lg border-2 border-dashed border-muted-foreground/20 p-8 text-center">
            <Cloud className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
            <h4 className="text-sm font-medium text-muted-foreground mb-2">
              Cloud Upload Coming Soon
            </h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Upload your recordings to cloud storage for easy access from
              anywhere. This feature is currently under development.
            </p>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
