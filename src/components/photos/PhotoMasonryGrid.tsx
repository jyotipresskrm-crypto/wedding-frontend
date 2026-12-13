"use client";

import { motion } from "framer-motion";
import {
  Check,
  Download,
  Heart,
  MessageSquare,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, triggerFileDownload } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface PhotoMasonryGridProps {
  photos: ClientPhotoResponseDTO[];
  mode: "photographer" | "guest";
  selectedIds?: Set<string>;
  onToggleSelect?: (photoId: string) => void;
  onOpenLightbox: (index: number) => void;
  onQuickStatusChange?: (photo: ClientPhotoResponseDTO, next: SelectionState) => void;
  onDeletePhoto?: (photo: ClientPhotoResponseDTO) => void;
  allowSelection?: boolean;
  selectionDisabled?: boolean;
  allowDownload?: boolean;
  getPhotoFolder?: (photo: ClientPhotoResponseDTO) => string | null;
}

const SELECTION_BADGE: Record<
  SelectionState,
  { label: string; variant: "secondary" | "success" | "warning" | "destructive" }
> = {
  PENDING: { label: "Non Selected", variant: "secondary" },
  SELECT: { label: "Selected", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Non Selected", variant: "secondary" },
};

export function PhotoMasonryGrid({
  photos,
  mode,
  selectedIds,
  onToggleSelect,
  onOpenLightbox,
  onQuickStatusChange,
  onDeletePhoto,
  allowSelection = true,
  selectionDisabled = false,
  allowDownload = true,
  getPhotoFolder,
}: PhotoMasonryGridProps) {
  return (
    <div className="columns-1 gap-4 sm:columns-2 md:columns-3 lg:columns-4">
      {photos.map((photo, index) => {
        const isChecked = selectedIds?.has(photo.id) ?? false;
        const isFavorited =
          photo.selectionState === "SELECT" ||
          photo.selectionState === "APPROVED";
        const badge = SELECTION_BADGE[photo.selectionState];
        const folderName = getPhotoFolder ? getPhotoFolder(photo) : null;
        const aspectRatio =
          photo.width && photo.height
            ? `${photo.width} / ${photo.height}`
            : undefined;

        return (
          <motion.figure
            key={photo.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.2) }}
            className={cn(
              "group relative mb-4 break-inside-avoid overflow-hidden rounded-xl border bg-muted transition-all duration-200",
              isChecked
                ? "border-primary ring-2 ring-primary/30"
                : "border-border hover:border-foreground/25"
            )}
          >
            <button
              type="button"
              onClick={() => onOpenLightbox(index)}
              className="block w-full cursor-zoom-in text-left focus-visible:outline-none"
              style={aspectRatio ? { aspectRatio } : undefined}
            >
              {photo.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.thumbnailUrl}
                  alt={photo.originalFileName}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-secondary text-xs text-muted-foreground">
                  Preview unavailable
                </div>
              )}
            </button>

            {/* Subtle gradient overlay on hover */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

            {/* Top-left selection checkbox (photographer batch select or guest bulk download) */}
            {onToggleSelect ? (
              <div
                className={cn(
                  "absolute left-2.5 top-2.5 z-10 transition-opacity duration-150",
                  isChecked
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                )}
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => onToggleSelect(photo.id)}
                  aria-label={`Select ${photo.originalFileName}`}
                  className="h-5 w-5 border-white/80 bg-black/40 data-[state=checked]:border-white data-[state=checked]:bg-white data-[state=checked]:text-black"
                />
              </div>
            ) : null}

            {/* Top-right status & folder badges */}
            {photo.selectionState === "SELECT" ||
            photo.selectionState === "APPROVED" ||
            folderName ? (
              <div className="absolute right-2.5 top-2.5 z-10 flex flex-wrap items-center justify-end gap-1">
                {folderName ? (
                  <Badge
                    variant="outline"
                    className="bg-background/90 text-[10px] backdrop-blur-sm"
                  >
                    {folderName}
                  </Badge>
                ) : null}
                {photo.selectionState === "SELECT" ||
                photo.selectionState === "APPROVED" ? (
                  <Badge
                    variant={badge.variant}
                    className="bg-background/90 backdrop-blur-sm"
                  >
                    {photo.selectionState === "APPROVED" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Heart className="h-3 w-3 fill-current" />
                    )}
                    {badge.label}
                  </Badge>
                ) : null}
              </div>
            ) : null}

            {/* Bottom bar with filename, comment indicator, and quick actions */}
            <figcaption className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 px-3 py-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
              <div className="flex min-w-0 items-center gap-1.5 text-white">
                <span className="truncate text-xs font-medium drop-shadow-xs">
                  {photo.originalFileName}
                </span>
                {photo.clientComment ? (
                  <MessageSquare
                    className="h-3.5 w-3.5 shrink-0 text-white/90"
                    aria-label="Has comment"
                  />
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {allowSelection && onQuickStatusChange ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={selectionDisabled}
                    title={
                      selectionDisabled
                        ? "Selection is locked"
                        : isFavorited
                          ? "Remove selection"
                          : "Select photo"
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      if (selectionDisabled) return;
                      onQuickStatusChange(
                        photo,
                        isFavorited ? "PENDING" : "SELECT"
                      );
                    }}
                    className="h-7 w-7 rounded-full bg-black/45 text-white hover:bg-black/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Heart
                      className={cn(
                        "h-3.5 w-3.5",
                        isFavorited && "fill-rose-500 text-rose-500"
                      )}
                    />
                  </Button>
                ) : null}

                {allowDownload && photo.thumbnailUrl ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title="Download photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (photo.thumbnailUrl) {
                        void triggerFileDownload(
                          photo.thumbnailUrl,
                          photo.originalFileName
                        );
                      }
                    }}
                    className="h-7 w-7 rounded-full bg-black/45 text-white hover:bg-black/70 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                ) : null}

                {mode === "photographer" && onDeletePhoto ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title="Delete photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeletePhoto(photo);
                    }}
                    className="h-7 w-7 rounded-full bg-black/45 text-white hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            </figcaption>
          </motion.figure>
        );
      })}
    </div>
  );
}
