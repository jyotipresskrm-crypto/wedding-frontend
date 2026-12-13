export interface ErrorResponse {
  status: number;
  errorCode: string;
  message: string;
  timestamp: string;
  requestId: string | null;
}

export interface MessageResponse {
  message: string;
  success?: boolean;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly errorCode: string;
  public readonly timestamp: string;
  public readonly requestId: string | null;

  constructor(payload: ErrorResponse) {
    super(payload.message);
    this.name = "ApiError";
    this.status = payload.status;
    this.errorCode = payload.errorCode;
    this.timestamp = payload.timestamp;
    this.requestId = payload.requestId;
  }
}
