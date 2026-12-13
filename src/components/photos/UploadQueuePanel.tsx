"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/utils";
import type { UploadItemStatus, UploadQueueItem } from "@/types/photo.types";

interface UploadQueuePanelProps {
  queue: UploadQueueItem[];
  isUploading: boolean;
  stats: {
    total: number;
    completed: number;
    failed: number;
    active: number;
    overallProgress: number;
  };
  onRetryItem: (localId: string) => void;
  onRetryAllFailed: () => void;
  onClearCompleted: () => void;
  onClearQueue: () => void;
}

const STATUS_LABEL: Record<UploadItemStatus, string> = {
  queued: "Queued",
  processing: "Optimizing",
  presigning: "Preparing",
  uploading: "Uploading",
  confirming: "Confirming",
  completed: "Uploaded",
  failed: "Failed",
};

export function UploadQueuePanel({
  queue,
  isUploading,
  stats,
  onRetryItem,
  onRetryAllFailed,
  onClearCompleted,
  onClearQueue,
}: UploadQueuePanelProps) {
  const [expanded, setExpanded] = useState(true);

  if (queue.length === 0) return null;

  return (
    <section
      aria-label="Upload progress queue"
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-medium text-foreground">
              {isUploading
                ? `Uploading ${stats.completed} of ${stats.total} photos`
                : stats.failed > 0
                  ? `Upload finished with ${stats.failed} failed`
                  : `Uploaded ${stats.completed} ${stats.completed === 1 ? "photo" : "photos"}`}
            </h4>
            <Badge variant="secondary">{stats.overallProgress}%</Badge>
            {stats.failed > 0 ? (
              <Badge variant="destructive">{stats.failed} failed</Badge>
            ) : null}
          </div>

          <Progress value={stats.overallProgress} className="h-1.5" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stats.failed > 0 ? (
            <Button
              size="sm"
              variant="outline"
              disabled={isUploading}
              onClick={onRetryAllFailed}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry failed ({stats.failed})
            </Button>
          ) : null}

          {stats.completed > 0 && !isUploading ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={stats.failed === 0 ? onClearQueue : onClearCompleted}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          ) : null}

          <Button
            size="icon"
            variant="ghost"
            aria-label={expanded ? "Collapse upload list" : "Expand upload list"}
            onClick={() => setExpanded((prev) => !prev)}
            className="h-8 w-8"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {expanded ? (
        <div className="max-h-72 divide-y divide-border overflow-y-auto border-t border-border">
          {queue.map((item) => (
            <div
              key={item.localId}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {item.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : item.status === "failed" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                ) : (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {item.originalFileName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.error
                      ? item.error
                      : item.processedSize
                        ? `${formatBytes(item.fileSize)} → ${formatBytes(item.processedSize)} optimized`
                        : formatBytes(item.fileSize)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {item.status === "uploading"
                    ? `${item.progress}%`
                    : STATUS_LABEL[item.status]}
                </span>

                {item.status === "failed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isUploading}
                    onClick={() => onRetryItem(item.localId)}
                    className="h-7 px-2 text-xs"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
