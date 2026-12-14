"use client";

import { Columns2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface ComparePhotosDialogProps {
  photos: ClientPhotoResponseDTO[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allowSelection?: boolean;
  selectionLocked?: boolean;
  onToggleSelectPhoto?: (
    photo: ClientPhotoResponseDTO,
    next: SelectionState
  ) => void;
}

export function ComparePhotosDialog({
  photos,
  open,
  onOpenChange,
  allowSelection = true,
  selectionLocked = false,
  onToggleSelectPhoto,
}: ComparePhotosDialogProps) {
  const pair = photos.slice(0, 2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-sans text-xl font-bold sm:text-2xl">
            <Columns2 className="h-5 w-5 text-rose-500" />
            Compare Photos Side-by-Side
          </DialogTitle>
          <DialogDescription>
            View both shots side-by-side and tap Select on the photo you want to
            keep.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          {pair.map((photo, idx) => {
            const isSelected =
              photo.selectionState === "SELECT" ||
              photo.selectionState === "APPROVED";

            return (
              <div
                key={photo.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-2xl border bg-card transition-all",
                  isSelected
                    ? "border-rose-400 ring-2 ring-rose-300/60"
                    : "border-border"
                )}
              >
                <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-zinc-950">
                  {photo.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.thumbnailUrl}
                      alt={photo.originalFileName}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-white/60">
                      Preview unavailable
                    </span>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                    Photo {idx + 1}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <p className="min-w-0 truncate text-xs font-medium text-foreground">
                    {photo.originalFileName}
                  </p>

                  {allowSelection && onToggleSelectPhoto ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={selectionLocked}
                      variant={isSelected ? "default" : "outline"}
                      onClick={() =>
                        onToggleSelectPhoto(
                          photo,
                          isSelected ? "PENDING" : "SELECT"
                        )
                      }
                      className={cn(
                        "shrink-0 rounded-full",
                        isSelected &&
                          "bg-rose-500 text-white hover:bg-rose-600"
                      )}
                    >
                      <Heart
                        className={cn(
                          "h-3.5 w-3.5",
                          isSelected && "fill-current"
                        )}
                      />
                      {isSelected ? "Selected" : "Select"}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
