"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateAdminUser } from "@/hooks/useAdmin";
import { getErrorMessage } from "@/lib/api-client";
import {
  createAdminUserSchema,
  type CreateAdminUserFormValues,
} from "@/schemas/admin.schema";

interface AddPhotographerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddPhotographerDialog({
  open,
  onOpenChange,
}: AddPhotographerDialogProps) {
  const createMutation = useCreateAdminUser();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAdminUserFormValues>({
    resolver: zodResolver(createAdminUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      maxAlbums: 5,
      maxStorageMb: 2048,
      planExpiresAt: "",
      adminNote: "",
    },
  });

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      reset({
        name: "",
        email: "",
        password: "",
        maxAlbums: 5,
        maxStorageMb: 2048,
        planExpiresAt: "",
        adminNote: "",
      });
    }
  }, [open, reset]);

  const onSubmit = async (values: CreateAdminUserFormValues) => {
    setSubmitError(null);
    try {
      await createMutation.mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
        maxAlbums: values.maxAlbums,
        maxStorageMb: values.maxStorageMb,
        planExpiresAt: values.planExpiresAt || null,
        adminNote: values.adminNote || null,
      });
      onOpenChange(false);
    } catch (error) {
      setSubmitError(getErrorMessage(error, "Failed to create photographer"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-medium">
            Add Photographer
          </DialogTitle>
          <DialogDescription>
            Create a new photographer studio account with album, storage, and plan
            expiry settings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-user-name">Full name</Label>
              <Input
                id="add-user-name"
                placeholder="Rohan Kapoor"
                autoFocus
                disabled={createMutation.isPending}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-user-email">Email</Label>
              <Input
                id="add-user-email"
                type="email"
                placeholder="studio@example.com"
                disabled={createMutation.isPending}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="add-user-password">Temporary password</Label>
            <Input
              id="add-user-password"
              type="password"
              placeholder="Minimum 6 characters"
              disabled={createMutation.isPending}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-user-max-albums">Max albums</Label>
              <Input
                id="add-user-max-albums"
                type="number"
                min={0}
                step={1}
                disabled={createMutation.isPending}
                {...register("maxAlbums")}
              />
              {errors.maxAlbums ? (
                <p className="text-xs text-destructive">
                  {errors.maxAlbums.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-user-max-storage">Max storage (MB)</Label>
              <Input
                id="add-user-max-storage"
                type="number"
                min={0}
                step={1}
                disabled={createMutation.isPending}
                {...register("maxStorageMb")}
              />
              <p className="text-[11px] text-muted-foreground">
                Default: 2048 MB (2 GB)
              </p>
              {errors.maxStorageMb ? (
                <p className="text-xs text-destructive">
                  {errors.maxStorageMb.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-user-expiry">Plan expiry (optional)</Label>
              <Input
                id="add-user-expiry"
                type="date"
                disabled={createMutation.isPending}
                {...register("planExpiresAt")}
              />
              {errors.planExpiresAt ? (
                <p className="text-xs text-destructive">
                  {errors.planExpiresAt.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-user-note">Admin note (optional)</Label>
              <Input
                id="add-user-note"
                placeholder="e.g., Paid via UPI #1234"
                disabled={createMutation.isPending}
                {...register("adminNote")}
              />
              {errors.adminNote ? (
                <p className="text-xs text-destructive">
                  {errors.adminNote.message}
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Photographer
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
