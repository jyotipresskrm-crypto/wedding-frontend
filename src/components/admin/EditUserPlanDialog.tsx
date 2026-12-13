"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, X } from "lucide-react";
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
import { useUpdateUserPlan } from "@/hooks/useAdmin";
import { getErrorMessage } from "@/lib/api-client";
import {
  updateUserPlanSchema,
  type UpdateUserPlanFormValues,
} from "@/schemas/admin.schema";
import type { AdminUserDTO } from "@/types/admin.types";

interface EditUserPlanDialogProps {
  user: AdminUserDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function toDateInputValue(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const match = /^\d{4}-\d{2}-\d{2}/.exec(isoDate.trim());
  return match ? match[0] : "";
}

export function EditUserPlanDialog({
  user,
  open,
  onOpenChange,
}: EditUserPlanDialogProps) {
  const updatePlanMutation = useUpdateUserPlan();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateUserPlanFormValues>({
    resolver: zodResolver(updateUserPlanSchema),
    defaultValues: {
      maxAlbums: user?.maxAlbums ?? 5,
      maxStorageMb: user?.maxStorageMb ?? 2048,
      planExpiresAt: toDateInputValue(user?.planExpiresAt),
      adminNote: user?.adminNote ?? "",
    },
  });

  useEffect(() => {
    if (open && user) {
      setSubmitError(null);
      reset({
        maxAlbums: user.maxAlbums ?? 5,
        maxStorageMb: user.maxStorageMb ?? 2048,
        planExpiresAt: toDateInputValue(user.planExpiresAt),
        adminNote: user.adminNote ?? "",
      });
    }
  }, [open, user, reset]);

  if (!user) return null;

  const expiryValue = watch("planExpiresAt");

  const onSubmit = async (values: UpdateUserPlanFormValues) => {
    setSubmitError(null);
    try {
      await updatePlanMutation.mutateAsync({
        userId: user.id,
        payload: {
          maxAlbums: values.maxAlbums,
          maxStorageMb: values.maxStorageMb,
          planExpiresAt: values.planExpiresAt || null,
          adminNote: values.adminNote || null,
        },
      });
      onOpenChange(false);
    } catch (error) {
      setSubmitError(getErrorMessage(error, "Failed to update user plan"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-medium">
            Edit Plan &amp; Limits
          </DialogTitle>
          <DialogDescription>
            Update quota limits, expiry date, and payment notes for{" "}
            <span className="font-medium text-foreground">{user.name}</span> (
            {user.email}).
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
              <Label htmlFor="edit-plan-albums">Max albums</Label>
              <Input
                id="edit-plan-albums"
                type="number"
                min={0}
                step={1}
                disabled={updatePlanMutation.isPending}
                {...register("maxAlbums")}
              />
              {errors.maxAlbums ? (
                <p className="text-xs text-destructive">
                  {errors.maxAlbums.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-plan-storage">Max storage (MB)</Label>
              <Input
                id="edit-plan-storage"
                type="number"
                min={0}
                step={1}
                disabled={updatePlanMutation.isPending}
                {...register("maxStorageMb")}
              />
              {errors.maxStorageMb ? (
                <p className="text-xs text-destructive">
                  {errors.maxStorageMb.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-plan-expiry">Plan expiry (optional)</Label>
              {expiryValue ? (
                <button
                  type="button"
                  onClick={() => setValue("planExpiresAt", "")}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                  Clear expiry
                </button>
              ) : null}
            </div>
            <Input
              id="edit-plan-expiry"
              type="date"
              disabled={updatePlanMutation.isPending}
              {...register("planExpiresAt")}
            />
            <p className="text-[11px] text-muted-foreground">
              Leave blank for no expiry date.
            </p>
            {errors.planExpiresAt ? (
              <p className="text-xs text-destructive">
                {errors.planExpiresAt.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-plan-note">Admin note</Label>
            <Input
              id="edit-plan-note"
              placeholder="e.g., Annual Pro plan — Paid 2026-12"
              disabled={updatePlanMutation.isPending}
              {...register("adminNote")}
            />
            {errors.adminNote ? (
              <p className="text-xs text-destructive">
                {errors.adminNote.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updatePlanMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updatePlanMutation.isPending}>
              {updatePlanMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Plan"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
