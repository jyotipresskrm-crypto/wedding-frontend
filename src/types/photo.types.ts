export type SelectionState = "PENDING" | "SELECT" | "APPROVED" | "REJECTED";

export type PhotoStatus = "UPLOADING" | "UPLOADED" | "PROCESSING" | "READY" | "FAILED";

export interface FileMetaDTO {
  originalFileName: string;
  relativePath?: string;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
}

export interface PresignBatchRequestDTO {
  albumId: string;
  files: FileMetaDTO[];
}

export interface PresignedFileItem {
  photoId: string;
  originalFileName: string;
  thumbnailKey: string;
  uploadUrl: string;
}

export interface PresignBatchResponseDTO {
  albumId: string;
  items: PresignedFileItem[];
}

export interface ConfirmBatchRequestDTO {
  albumId: string;
  uploadedPhotoIds: string[];
  failedPhotoIds: string[];
}

export interface DeleteBatchRequestDTO {
  albumId: string;
  photoIds: string[];
}

export interface DeleteBatchResponseDTO {
  message: string;
  deletedCount: number;
}

export interface ClientPhotoResponseDTO {
  id: string;
  thumbnailUrl: string | null;
  originalFileName: string;
  relativePath: string | null;
  selectionState: SelectionState;
  clientComment: string | null;
  width: number | null;
  height: number | null;
}

export interface SelectedPhotoExportDTO {
  photoId?: string;
  id?: string;
  baseName: string;
  originalFileName: string;
  relativePath?: string | null;
  folderPath?: string | null;
  clientComment?: string | null;
}

export type UploadItemStatus =
  | "queued"
  | "processing"
  | "presigning"
  | "uploading"
  | "confirming"
  | "completed"
  | "failed";

export interface UploadQueueItem {
  localId: string;
  file: File;
  originalFileName: string;
  relativePath?: string;
  fileSize: number;
  processedSize?: number;
  progress: number;
  status: UploadItemStatus;
  photoId?: string;
  error?: string;
}
