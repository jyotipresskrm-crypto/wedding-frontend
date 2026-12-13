"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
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
import { useCreateAlbum, useUpdateAlbum } from "@/hooks/useAlbums";
import { getErrorMessage } from "@/lib/api-client";
import {
  createAlbumSchema,
  parseMaxSelectionLimit,
  type CreateAlbumFormValues,
} from "@/schemas/album.schema";
import type { AlbumResponseDTO } from "@/types/album.types";

interface CreateAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAlbum?: AlbumResponseDTO | null;
}

export function CreateAlbumDialog({
  open,
  onOpenChange,
  editingAlbum = null,
}: CreateAlbumDialogProps) {
  const isEditing = Boolean(editingAlbum);
  const createMutation = useCreateAlbum();
  const updateMutation = useUpdateAlbum(editingAlbum?.id ?? "");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAlbumFormValues>({
    resolver: zodResolver(createAlbumSchema),
    defaultValues: {
      title: editingAlbum?.title ?? "",
      maxSelectionLimit:
        editingAlbum?.maxSelectionLimit != null
          ? String(editingAlbum.maxSelectionLimit)
          : "",
    },
  });

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      reset({
        title: editingAlbum?.title ?? "",
        maxSelectionLimit:
          editingAlbum?.maxSelectionLimit != null
            ? String(editingAlbum.maxSelectionLimit)
            : "",
      });
    }
  }, [open, editingAlbum, reset]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: CreateAlbumFormValues) => {
    setSubmitError(null);
    const maxSelectionLimit = parseMaxSelectionLimit(values.maxSelectionLimit);
    try {
      if (isEditing && editingAlbum) {
        await updateMutation.mutateAsync({
          title: values.title,
          maxSelectionLimit,
        });
      } else {
        await createMutation.mutateAsync({
          title: values.title,
          maxSelectionLimit,
        });
      }
      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          isEditing ? "Failed to update album" : "Failed to create album"
        )
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-medium">
            {isEditing ? "Edit album" : "Create wedding album"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the display title and selection limit for this album."
              : "Give your wedding collection a memorable title. You can upload photos immediately after."}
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

 <div className="space-y-2">
            <Label htmlFor="client-title">Client Name</Label>
            <Input
              id="client-title"
              placeholder="Ex : Ajay Kumar"
              autoFocus
              disabled={isPending}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="album-title">Album title</Label>
            <Input
              id="album-title"
              placeholder="Ex : Aarav weds Meera"
              autoFocus
              disabled={isPending}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="album-max-selection">
              Max Photos Client Can Select
            </Label>
            <Input
              id="album-max-selection"
              type="number"
              min={1}
              step={1}
              placeholder="Leave blank for unlimited"
              disabled={isPending}
              {...register("maxSelectionLimit")}
            />
            <p className="text-[11px] text-muted-foreground">
              Leave blank for unlimited selections.
            </p>
            {errors.maxSelectionLimit ? (
              <p className="text-xs text-destructive">
                {errors.maxSelectionLimit.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEditing ? "Saving..." : "Creating..."}
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Create album"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
