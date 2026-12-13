import type { UserRole } from "@/types/auth.types";

export interface AdminStatsDTO {
  totalUsers: number;
  activeUsers: number;
  totalAlbums: number;
  totalStorageMb: number;
}

export interface AdminUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole | string;
  active: boolean;
  albumCount: number;
  maxAlbums: number;
  storageUsedMb: number;
  maxStorageMb: number;
  planExpiresAt: string | null;
  adminNote: string | null;
  createdAt?: string | null;
}

export interface CreateAdminUserRequestDTO {
  name: string;
  email: string;
  password: string;
  maxAlbums: number;
  maxStorageMb: number;
  planExpiresAt: string | null;
  adminNote: string | null;
}

export interface UpdateUserStatusRequestDTO {
  active: boolean;
}

export interface UpdateUserPlanRequestDTO {
  maxAlbums: number;
  maxStorageMb: number;
  planExpiresAt: string | null;
  adminNote: string | null;
}
