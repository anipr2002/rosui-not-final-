"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import { SettingsSection } from "./settings-section";
import { SettingsField, SettingsAvatarField } from "./settings-field";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Loader2, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

export function AccountSettings() {
  const { isLoaded, user } = useUser();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Original values for comparison
  const [originalName, setOriginalName] = useState("");
  const [originalUsername, setOriginalUsername] = useState("");

  // Initialize form with user data
  useEffect(() => {
    if (user) {
      const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      setName(fullName);
      setOriginalName(fullName);
      setUsername(user.username || "");
      setOriginalUsername(user.username || "");
    }
  }, [user]);

  // Check if there are unsaved changes
  const hasChanges = name !== originalName || username !== originalUsername;

  const handleReset = useCallback(() => {
    setName(originalName);
    setUsername(originalUsername);
  }, [originalName, originalUsername]);

  const handleSave = async () => {
    if (!user || !hasChanges) return;

    setIsSaving(true);
    try {
      const nameParts = name.trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      const updates: {
        firstName?: string;
        lastName?: string;
        username?: string;
      } = {};

      // Only include changed fields
      if (name !== originalName) {
        updates.firstName = firstName;
        updates.lastName = lastName;
      }

      if (username !== originalUsername) {
        updates.username = username;
      }

      await user.update(updates);

      // Update original values to match new values
      setOriginalName(name);
      setOriginalUsername(username);

      toast.success("Settings saved successfully");
    } catch (error: unknown) {
      console.error("Failed to save settings:", error);

      const errorMessage =
        error instanceof Error ? error.message : String(error);
      if (errorMessage.includes("verification")) {
        toast.error(
          "This change requires re-authentication. Please sign out and sign back in."
        );
      } else if (
        errorMessage.includes("taken") ||
        errorMessage.includes("unique")
      ) {
        toast.error("This username is already taken.");
      } else {
        toast.error("Failed to save settings.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setIsUploadingAvatar(true);
    try {
      await user.setProfileImage({ file });
      toast.success("Profile photo updated");
    } catch (error) {
      console.error("Failed to update avatar:", error);
      toast.error("Failed to update profile photo");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!user) return;

    setIsDeleting(true);
    try {
      await user.delete();
      toast.success("User deleted successfully");
      // User will be redirected by Clerk after deletion
    } catch (error) {
      console.error("Failed to delete user:", error);
      toast.error("Failed to delete user. Please try again.");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Please sign in to access settings.
      </div>
    );
  }

  const getInitials = () => {
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (
      (first + last).toUpperCase() || user.username?.[0]?.toUpperCase() || "U"
    );
  };

  return (
    <div className="space-y-4">
      <SettingsSection
        title="General"
        description="General settings related to your profile."
      >
        {/* Name Field */}
        <SettingsField
          label="Name"
          description="Your full name."
          htmlFor="name"
          isFirst
        >
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-8 text-sm bg-background"
          />
        </SettingsField>

        {/* Username Field */}
        <SettingsField
          label="Username"
          description="Your unique username."
          htmlFor="username"
        >
          <Input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="h-8 text-sm bg-background"
          />
        </SettingsField>

        {/* Email Field */}
        <SettingsField
          label="Email"
          description="The email address used for authentication and notifications."
          htmlFor="email"
        >
          <Input
            id="email"
            type="email"
            value={user.primaryEmailAddress?.emailAddress || ""}
            disabled
            className="h-8 text-sm bg-background cursor-not-allowed opacity-70"
          />
        </SettingsField>

        {/* Profile Photo Field */}
        <SettingsAvatarField
          label="Profile photo"
          description="Used for attribution on deployments and other events."
        >
          <div className="flex items-center gap-6">
            <Avatar className="size-20">
              <AvatarImage src={user.imageUrl} alt={user.fullName || "User"} />
              <AvatarFallback className="text-2xl font-medium bg-orange-100 text-orange-600">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <Button
              type="button"
              variant="outline"
              disabled={isUploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploadingAvatar && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Upload file
            </Button>
            <input
              ref={fileInputRef}
              id="avatar"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              type="file"
              onChange={handleAvatarUpload}
            />
          </div>
        </SettingsAvatarField>
      </SettingsSection>

      {/* Danger Section */}
      <SettingsSection
        title="Danger"
        description="Destructive settings that cannot be undone."
        className="bg-red-50/50 dark:bg-red-950/20 text-destructive"
      >
        <div className="flex items-center justify-between px-6 py-4">
          <div className="space-y-1">
            <p className="font-medium text-destructive">Delete user</p>
            <p className="text-[13px] text-muted-foreground">
              Deleting your user will permanently delete all user data. You
              should download any data that you wish to retain.
            </p>
          </div>
          <AlertDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
          >
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete user
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="max-w-sm p-0 gap-0 overflow-hidden">
              <AlertDialogHeader className="px-5 py-4 space-y-1">
                <AlertDialogTitle className="text-base font-semibold">
                  Delete development user
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-muted-foreground">
                  Are you sure you want to delete this user?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="flex items-start gap-1.5 px-5 py-3 border-t text-sm text-amber-600">
                <TriangleAlert className="size-4 shrink-0 mt-0.5" />
                <span>This action is permanent and cannot be undone.</span>
              </div>
              <AlertDialogFooter className="flex-row gap-3 p-4 border-t bg-muted/30">
                <AlertDialogCancel className="mt-0 flex-1">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteUser}
                  disabled={isDeleting}
                  className="flex-1 bg-destructive text-white hover:bg-destructive/90"
                >
                  {isDeleting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Delete user
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SettingsSection>

      {/* Unsaved Changes Bar */}
      <UnsavedChangesBar
        show={hasChanges}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={isSaving}
      />
    </div>
  );
}
