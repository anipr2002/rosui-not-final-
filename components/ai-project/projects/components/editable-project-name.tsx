"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { useRenameProject } from "@/components/ai-project/projects/hooks/use-projects";
import { Id } from "@/convex/_generated/dataModel";

interface EditableProjectNameProps {
  projectId: Id<"projects">;
  name: string;
  className?: string;
}

export const EditableProjectName = ({
  projectId,
  name,
  className,
}: EditableProjectNameProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const renameProject = useRenameProject(projectId);

  // Update local state when name prop changes
  useEffect(() => {
    setEditedName(name);
  }, [name]);

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleClick = () => {
    setIsEditing(true);
  };

  const handleBlur = () => {
    handleSave();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setEditedName(name);
      setIsEditing(false);
    }
  };

  const handleSave = () => {
    const trimmedName = editedName.trim();
    if (trimmedName && trimmedName !== name) {
      renameProject({
        projectId,
        name: trimmedName,
      });
    } else if (!trimmedName) {
      setEditedName(name);
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        value={editedName}
        onChange={(e) => setEditedName(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={className}
        onClick={(e) => e.stopPropagation()}
      />
    );
  }

  return (
    <span
      onClick={handleClick}
      className={`cursor-pointer hover:underline ${className || ""}`}
    >
      {name}
    </span>
  );
};
