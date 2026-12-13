"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Loader2,
  MessageSquare,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn, triggerFileDownload } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface LightboxModalProps {
  photos: ClientPhotoResponseDTO[];
  activeIndex: number | null;
  onClose: () => void;
  onIndexChange: (nextIndex: number) => void;
  mode: "photographer" | "guest";
  allowSelection?: boolean;
  selectionLocked?: boolean;
  allowDownload?: boolean;
  isUpdatingStatus?: boolean;
  onUpdateStatus?: (
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ) => Promise<void>;
  onDeletePhoto?: (photo: ClientPhotoResponseDTO) => Promise<void>;
}

const SELECTION_OPTIONS: Array<{ value: SelectionState; label: string }> = [
  { value: "SELECT", label: "Selected" },
  { value: "APPROVED", label: "Approved" },
  { value: "PENDING", label: "Pending" },
  { value: "REJECTED", label: "Rejected" },
];

export function LightboxModal({
  photos,
  activeIndex,
  onClose,
  onIndexChange,
  mode,
  allowSelection = true,
  selectionLocked = false,
  allowDownload = true,
  isUpdatingStatus = false,
  onUpdateStatus,
  onDeletePhoto,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && photos[activeIndex] !== undefined;
  const currentPhoto =
    activeIndex !== null ? photos[activeIndex] ?? null : null;

  const [zoom, setZoom] = useState(1);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [draftComment, setDraftComment] = useState("");
  const [draftStatus, setDraftStatus] = useState<SelectionState>("PENDING");
  const [downloadingAll, setDownloadingAll] = useState(false);

  useEffect(() => {
    if (currentPhoto) {
      setZoom(1);
      setDraftComment(currentPhoto.clientComment ?? "");
      setDraftStatus(currentPhoto.selectionState);
    }
  }, [currentPhoto]);

  const handlePrev = useCallback(() => {
    if (activeIndex === null || photos.length === 0) return;
    onIndexChange((activeIndex - 1 + photos.length) % photos.length);
  }, [activeIndex, onIndexChange, photos.length]);

  const handleNext = useCallback(() => {
    if (activeIndex === null || photos.length === 0) return;
    onIndexChange((activeIndex + 1) % photos.length);
  }, [activeIndex, onIndexChange, photos.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "TEXTAREA" || target?.tagName === "INPUT";

      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (isTyping) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))));
      } else if (event.key === "-") {
        event.preventDefault();
        setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))));
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleNext, handlePrev, isOpen, onClose]);

  const handleSaveSelection = async (nextStatus: SelectionState) => {
    if (!currentPhoto || !onUpdateStatus || selectionLocked || !allowSelection) {
      return;
    }
    const previousStatus = currentPhoto.selectionState;
    setDraftStatus(nextStatus);
    try {
      const trimmed = draftComment.trim();
      await onUpdateStatus(currentPhoto.id, nextStatus, trimmed || null);
    } catch {
      setDraftStatus(previousStatus);
    }
  };

  const handleDownloadCurrent = async () => {
    if (!currentPhoto?.thumbnailUrl) return;
    await triggerFileDownload(
      currentPhoto.thumbnailUrl,
      currentPhoto.originalFileName
    );
  };

  const handleBulkDownload = async () => {
    const downloadable = photos.filter((p) => Boolean(p.thumbnailUrl));
    if (downloadable.length === 0) return;

    setDownloadingAll(true);
    toast.info(
      `Starting download of ${downloadable.length} ${downloadable.length === 1 ? "photo" : "photos"}...`
    );
    try {
      for (const photo of downloadable) {
        if (photo.thumbnailUrl) {
          await triggerFileDownload(photo.thumbnailUrl, photo.originalFileName);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && currentPhoto && activeIndex !== null ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.originalFileName}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-md"
        >
          {/* Top toolbar */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 text-xs font-medium text-white/60">
                {activeIndex + 1} / {photos.length}
              </span>
              <p className="truncate text-sm font-medium text-white">
                {currentPhoto.originalFileName}
              </p>
              {currentPhoto.width && currentPhoto.height ? (
                <span className="hidden text-xs text-white/50 sm:inline">
                  {currentPhoto.width} × {currentPhoto.height}
                </span>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                title="Zoom out (-)"
                disabled={zoom <= 1}
                onClick={() =>
                  setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))
                }
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="hidden w-11 text-center text-xs text-white/75 sm:inline-block">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                title="Zoom in (+)"
                disabled={zoom >= 3}
                onClick={() =>
                  setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))))
                }
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              {zoom > 1 ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Reset zoom"
                  onClick={() => setZoom(1)}
                  className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              ) : null}

              {(allowSelection && onUpdateStatus) ||
              (mode === "guest" &&
                (selectionLocked || Boolean(currentPhoto.clientComment))) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowInfoPanel((prev) => !prev)}
                  className={cn(
                    "h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white",
                    showInfoPanel && "bg-white/15"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Proofing</span>
                </Button>
              ) : null}

              {allowDownload && currentPhoto.thumbnailUrl ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDownloadCurrent()}
                    className="h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                  {photos.length > 1 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={downloadingAll}
                      onClick={() => void handleBulkDownload()}
                      className="hidden h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white md:inline-flex"
                    >
                      {downloadingAll ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      All ({photos.length})
                    </Button>
                  ) : null}
                </>
              ) : null}

              {mode === "photographer" && onDeletePhoto ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Delete photo"
                  onClick={() => void onDeletePhoto(currentPhoto)}
                  className="h-8 w-8 text-white/80 hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}

              <Button
                variant="ghost"
                size="icon"
                aria-label="Close lightbox"
                onClick={onClose}
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Main stage + optional proofing drawer */}
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            <div
              className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-10"
              onClick={onClose}
            >
              {photos.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Previous photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      handlePrev();
                    }}
                    className="fixed left-3 top-1/2 z-20 h-11 w-11 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/80 hover:text-white sm:left-6"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Next photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleNext();
                    }}
                    className={cn(
                      "fixed top-1/2 z-20 h-11 w-11 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-black/80 hover:text-white",
                      showInfoPanel ? "right-4 lg:right-[21.5rem]" : "right-3 sm:right-6"
                    )}
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                </>
              ) : null}

              <motion.div
                key={currentPhoto.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18 }}
                onClick={(event) => event.stopPropagation()}
                onDoubleClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
                className="flex items-center justify-center"
              >
                {currentPhoto.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentPhoto.thumbnailUrl}
                    alt={currentPhoto.originalFileName}
                    style={{ transform: `scale(${zoom})` }}
                    className="max-h-[82vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 ease-out select-none"
                  />
                ) : (
                  <div className="rounded-xl border border-white/15 px-8 py-12 text-sm text-white/60">
                    Image preview unavailable
                  </div>
                )}
              </motion.div>
            </div>

            {showInfoPanel &&
            ((allowSelection && onUpdateStatus) ||
              (mode === "guest" &&
                (selectionLocked || Boolean(currentPhoto.clientComment)))) ? (
              <aside className="flex w-full max-w-xs shrink-0 flex-col gap-5 border-l border-white/10 bg-zinc-950/95 p-5 sm:w-80">
                {selectionLocked || !allowSelection ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    Selection is locked. Comments and selection changes are disabled.
                  </div>
                ) : null}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-white">
                      Selection status
                    </h4>
                    <Badge variant="outline" className="border-white/20 text-white/80">
                      {currentPhoto.selectionState}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {SELECTION_OPTIONS.map((option) => {
                      const active = draftStatus === option.value;
                      return (
                        <Button
                          key={option.value}
                          type="button"
                          size="sm"
                          variant={active ? "default" : "outline"}
                          disabled={
                            isUpdatingStatus || selectionLocked || !allowSelection
                          }
                          onClick={() => void handleSaveSelection(option.value)}
                          className={cn(
                            "justify-start",
                            active
                              ? "bg-white text-black hover:bg-white/90"
                              : "border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
                          )}
                        >
                          {option.value === "SELECT" ? (
                            <Heart className="h-3.5 w-3.5" />
                          ) : option.value === "APPROVED" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : null}
                          {option.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="lightbox-comment"
                    className="text-xs font-medium text-white/80"
                  >
                    Client note / retouching comment
                  </label>
                  <Textarea
                    id="lightbox-comment"
                    value={draftComment}
                    disabled={
                      isUpdatingStatus || selectionLocked || !allowSelection
                    }
                    onChange={(event) => setDraftComment(event.target.value)}
                    placeholder="Add a note for this photo..."
                    className="border-white/15 bg-white/5 text-white placeholder:text-white/40 disabled:opacity-60"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      isUpdatingStatus || selectionLocked || !allowSelection
                    }
                    onClick={() => void handleSaveSelection(draftStatus)}
                    className="w-full bg-white text-black hover:bg-white/90"
                  >
                    {isUpdatingStatus ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save note"
                    )}
                  </Button>
                </div>
              </aside>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
