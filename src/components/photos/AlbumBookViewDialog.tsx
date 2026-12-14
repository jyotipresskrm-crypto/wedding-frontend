"use client";

import { motion } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ClientPhotoResponseDTO } from "@/types/photo.types";

interface AlbumBookViewDialogProps {
  albumTitle: string;
  photos: ClientPhotoResponseDTO[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type BookSpread = [ClientPhotoResponseDTO, ClientPhotoResponseDTO | null];

interface BookPageContentProps {
  photo: ClientPhotoResponseDTO | null;
  pageNumber: number;
  albumTitle: string;
}

function BookPageContent({ photo, pageNumber, albumTitle }: BookPageContentProps) {
  if (!photo) {
    return (
      <div className="flex h-full flex-col justify-between p-3 sm:p-4">
        <div className="flex h-[32vh] flex-col items-center justify-center rounded-lg border border-dashed border-stone-200 bg-rose-50/40 p-6 text-center sm:h-[52vh] dark:border-stone-800 dark:bg-rose-950/10">
          <Heart className="h-8 w-8 fill-rose-400 text-rose-400" />
          <p className="mt-3 font-sans text-base font-semibold text-foreground">
            {albumTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            End of Wedding Album
          </p>
        </div>
        <div className="mt-2.5 flex shrink-0 items-center justify-end text-xs text-muted-foreground">
          <span className="font-medium">Page {pageNumber}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between p-3 sm:p-4">
      <div className="relative flex h-[32vh] items-center justify-center overflow-hidden rounded-lg bg-stone-100 shadow-xs sm:h-[52vh] dark:bg-zinc-950">
        {photo.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.thumbnailUrl}
            alt={photo.originalFileName}
            className="h-full w-full object-contain"
          />
        ) : null}
      </div>
      <div className="mt-2.5 flex shrink-0 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{photo.originalFileName}</span>
        <span className="shrink-0 font-semibold text-foreground">
          Page {pageNumber}
        </span>
      </div>
    </div>
  );
}

export function AlbumBookViewDialog({
  albumTitle,
  photos,
  open,
  onOpenChange,
}: AlbumBookViewDialogProps) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [prevSpreadIndex, setPrevSpreadIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [flipKey, setFlipKey] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  // Prefer selected/approved photos for the printed album preview; fallback to all photos
  const bookPhotos = useMemo(() => {
    const selected = photos.filter(
      (p) => p.selectionState === "SELECT" || p.selectionState === "APPROVED"
    );
    return selected.length > 0 ? selected : photos;
  }, [photos]);

  const spreads = useMemo(() => {
    const pairs: BookSpread[] = [];
    for (let i = 0; i < bookPhotos.length; i += 2) {
      const left = bookPhotos[i];
      if (!left) continue;
      pairs.push([left, bookPhotos[i + 1] ?? null]);
    }
    return pairs;
  }, [bookPhotos]);

  useEffect(() => {
    if (open) {
      setSpreadIndex(0);
      setPrevSpreadIndex(null);
      setDirection(1);
      setFlipKey(0);
      setIsFlipping(false);
    }
  }, [open]);

  const currentSpread = spreads[spreadIndex] ?? null;
  const previousSpread =
    prevSpreadIndex !== null ? spreads[prevSpreadIndex] ?? null : null;
  const totalSpreads = spreads.length;

  const triggerFlip = useCallback(
    (nextIndex: number, dir: 1 | -1) => {
      if (isFlipping) return;
      setPrevSpreadIndex(spreadIndex);
      setDirection(dir);
      setSpreadIndex(nextIndex);
      setFlipKey((k) => k + 1);
      setIsFlipping(true);
    },
    [isFlipping, spreadIndex]
  );

  const handlePrev = useCallback(() => {
    if (spreadIndex <= 0) return;
    triggerFlip(Math.max(0, spreadIndex - 1), -1);
  }, [spreadIndex, triggerFlip]);

  const handleNext = useCallback(() => {
    if (spreadIndex >= totalSpreads - 1) return;
    triggerFlip(Math.min(totalSpreads - 1, spreadIndex + 1), 1);
  }, [spreadIndex, totalSpreads, triggerFlip]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev, open]);

  // Base static pages visible underneath while the flipping leaf turns
  const baseLeftPhoto =
    isFlipping && direction > 0 && previousSpread
      ? previousSpread[0]
      : currentSpread?.[0] ?? null;
  const baseLeftPageNum =
    isFlipping && direction > 0 && prevSpreadIndex !== null
      ? prevSpreadIndex * 2 + 1
      : spreadIndex * 2 + 1;

  const baseRightPhoto =
    isFlipping && direction < 0 && previousSpread
      ? previousSpread[1]
      : currentSpread?.[1] ?? null;
  const baseRightPageNum =
    isFlipping && direction < 0 && prevSpreadIndex !== null
      ? prevSpreadIndex * 2 + 2
      : spreadIndex * 2 + 2;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex w-[95vw] max-w-[95vw] max-h-[94vh] flex-col overflow-y-auto p-4 sm:max-w-[92vw] sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-sans text-xl font-bold sm:text-2xl">
            <BookOpen className="h-5 w-5 text-rose-500" />
            Wedding Album Book View
          </DialogTitle>
          <DialogDescription>
            Real 2-page spread preview for{" "}
            <span className="font-medium text-foreground">{albumTitle}</span> (
            {bookPhotos.length}{" "}
            {bookPhotos.length === 1 ? "photo" : "photos"} in album layout).
          </DialogDescription>
        </DialogHeader>

        {!currentSpread ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <BookOpen className="h-9 w-9 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No photos available for Book View yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload photos to preview your 2-page wedding album spreads.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Open Book Container with 3D Perspective */}
            <div
              className="relative overflow-hidden rounded-2xl border border-stone-300/80 bg-gradient-to-b from-stone-200 via-stone-100 to-stone-200 p-2.5 shadow-inner sm:p-5 dark:border-stone-800 dark:from-stone-950 dark:via-stone-900 dark:to-stone-950"
              style={{ perspective: "2200px" }}
            >
              <div
                className="relative grid grid-cols-1 rounded-xl border border-stone-300 bg-[#fffdf9] shadow-2xl sm:grid-cols-2 dark:border-stone-800 dark:bg-zinc-900"
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* Center Book Spine Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-black/20 via-black/5 to-black/20 sm:block dark:from-black/50 dark:via-black/15 dark:to-black/50"
                />

                {/* Static Base Left Page */}
                <div className="border-b border-stone-200/80 sm:border-b-0 sm:border-r dark:border-stone-800">
                  <BookPageContent
                    photo={baseLeftPhoto}
                    pageNumber={baseLeftPageNum}
                    albumTitle={albumTitle}
                  />
                </div>

                {/* Static Base Right Page */}
                <div>
                  <BookPageContent
                    photo={baseRightPhoto}
                    pageNumber={baseRightPageNum}
                    albumTitle={albumTitle}
                  />
                </div>

                {/* Real Double-Sided Turning Photo Leaf */}
                {isFlipping && previousSpread ? (
                  <motion.div
                    key={flipKey}
                    initial={{ rotateY: 0, scale: 1 }}
                    animate={{
                      rotateY: direction > 0 ? -180 : 180,
                      scale: [1, 1.03, 1],
                    }}
                    transition={{
                      duration: 0.75,
                      ease: [0.32, 0.72, 0.25, 1],
                    }}
                    onAnimationComplete={() => {
                      setIsFlipping(false);
                      setPrevSpreadIndex(null);
                    }}
                    style={{
                      transformOrigin:
                        direction > 0 ? "left center" : "right center",
                      transformStyle: "preserve-3d",
                    }}
                    className={`pointer-events-none absolute inset-y-0 z-30 hidden w-1/2 shadow-2xl sm:block ${
                      direction > 0 ? "left-1/2" : "left-0"
                    }`}
                  >
                    {/* Front Side of Turning Page (Old Photo lifting up) */}
                    <div
                      style={{ backfaceVisibility: "hidden" }}
                      className="absolute inset-0 bg-[#fffdf9] dark:bg-zinc-900"
                    >
                      <BookPageContent
                        photo={
                          direction > 0 ? previousSpread[1] : previousSpread[0]
                        }
                        pageNumber={
                          (prevSpreadIndex ?? 0) * 2 + (direction > 0 ? 2 : 1)
                        }
                        albumTitle={albumTitle}
                      />
                    </div>

                    {/* Back Side of Turning Page (New Photo landing on opposite side) */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                      }}
                      className="absolute inset-0 bg-[#fffdf9] dark:bg-zinc-900"
                    >
                      <BookPageContent
                        photo={
                          direction > 0 ? currentSpread[0] : currentSpread[1]
                        }
                        pageNumber={
                          spreadIndex * 2 + (direction > 0 ? 1 : 2)
                        }
                        albumTitle={albumTitle}
                      />
                    </div>
                  </motion.div>
                ) : null}
              </div>
            </div>

            {/* Spread Navigation */}
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={spreadIndex <= 0 || isFlipping}
                onClick={handlePrev}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev Page
              </Button>
              <span className="text-xs font-medium text-muted-foreground">
                Spread {spreadIndex + 1} of {totalSpreads}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={spreadIndex >= totalSpreads - 1 || isFlipping}
                onClick={handleNext}
              >
                Next Page
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
