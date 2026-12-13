export interface ProcessedImageResult {
  blob: Blob;
  mimeType: "image/webp" | "image/jpeg" | "image/png";
  fileSize: number;
  width: number;
  height: number;
}

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // Matches backend @Max(5 * 1024 * 1024)
const DEFAULT_MAX_DIMENSION = 1600;
const INITIAL_QUALITY = 0.84;

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadImageDimensionsAndDrawable(
  file: File
): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, targetW: number, targetH: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, targetW, targetH) => {
          ctx.drawImage(bitmap, 0, 0, targetW, targetH);
        },
        cleanup: () => {
          bitmap.close();
        },
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error(`Unable to decode image: ${file.name}`));
      element.src = objectUrl;
    });

    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, targetW, targetH) => {
        ctx.drawImage(img, 0, 0, targetW, targetH);
      },
      cleanup: () => {
        URL.revokeObjectURL(objectUrl);
      },
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

export async function generateWebPThumbnail(
  file: File,
  maxDimension = DEFAULT_MAX_DIMENSION
): Promise<ProcessedImageResult> {
  const source = await loadImageDimensionsAndDrawable(file);

  try {
    const scale = Math.min(1, maxDimension / Math.max(source.width, source.height, 1));
    const targetWidth = Math.max(1, Math.round(source.width * scale));
    const targetHeight = Math.max(1, Math.round(source.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable in this browser.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    source.draw(ctx, targetWidth, targetHeight);

    // Prefer WebP; fall back to JPEG if browser cannot encode WebP
    let targetMime: "image/webp" | "image/jpeg" = "image/webp";
    let quality = INITIAL_QUALITY;
    let blob = await canvasToBlob(canvas, targetMime, quality);

    if (!blob || blob.type !== "image/webp") {
      targetMime = "image/jpeg";
      blob = await canvasToBlob(canvas, targetMime, quality);
    }

    // Iteratively compress if generated thumbnail exceeds backend 5MB limit
    while (blob && blob.size > MAX_THUMBNAIL_BYTES && quality > 0.35) {
      quality = Number((quality - 0.12).toFixed(2));
      blob = await canvasToBlob(canvas, targetMime, quality);
    }

    if (!blob) {
      throw new Error(`Failed to compress thumbnail for ${file.name}`);
    }

    if (blob.size > MAX_THUMBNAIL_BYTES) {
      throw new Error(`${file.name} exceeds the 5MB thumbnail limit even after compression.`);
    }

    return {
      blob,
      mimeType: targetMime,
      fileSize: blob.size,
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    source.cleanup();
  }
}
