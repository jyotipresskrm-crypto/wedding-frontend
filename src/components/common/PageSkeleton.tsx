import { Skeleton } from "@/components/ui/skeleton";

export function AlbumsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-border bg-card"
        >
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-2/3" />
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const MASONRY_HEIGHTS = [
  "h-56",
  "h-72",
  "h-48",
  "h-64",
  "h-80",
  "h-52",
  "h-68",
  "h-60",
];

export function PhotoGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="columns-1 gap-4 sm:columns-2 md:columns-3 lg:columns-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="mb-4 break-inside-avoid">
          <Skeleton
            className={`w-full rounded-xl ${
              MASONRY_HEIGHTS[index % MASONRY_HEIGHTS.length] ?? "h-60"
            }`}
          />
        </div>
      ))}
    </div>
  );
}

export function AlbumDetailHeaderSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-28" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-44" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    </div>
  );
}
