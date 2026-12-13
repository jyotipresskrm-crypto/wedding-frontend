# AGENTS.md — Wedding Album SaaS (Next.js Frontend)

## 1. Project Context & v1 Scope
- **Product:** Multi-tenant Wedding Album selection & delivery SaaS for photographers and their clients.
- **Stack:** Next.js (Frontend) + Spring Boot 3 / PostgreSQL / Cloudflare R2 or S3 Presigned URLs (Backend).
- **Strict v1 Scope:**
  - **NO payment gateway** (no Razorpay, Stripe, PhonePe, checkout, or billing UI). Access and plan limits are managed manually via `/admin`.
  - **NO charts, analytics libraries, or heavy animation frameworks** (no GSAP, Recharts, Chart.js).
  - **NO backend changes:** The Spring Boot backend is frozen and E2E-tested (46/46 passing). The frontend MUST conform to the exact backend contracts below.

---

## 2. Anti-Hallucination & Code Safety Rules
1. **Inspect Before Editing:** Always read existing files, API clients, and types in the repo before modifying anything. Never assume file paths or invent helper functions that do not exist.
2. **Never "Fix" Backend Endpoint Names:** Keep exact backend routes even if spelling looks unconventional (e.g., `DELETE /api/v1/album/deleted/{id}` and `GET /api/v1/album/getAllAlbum`).
3. **Never Mock or Fake Data:** Never replace live API calls with hardcoded arrays or `setTimeout` fakes.
4. **Minimal Diffs:** Only modify files directly required by the user's current request. Do not refactor unrelated working components.
5. **Mandatory Verification:** After every change, run TypeScript type-checking (`npx tsc --noEmit`) and/or `npm run build` and fix all errors before finishing.

---

## 3. Locked Backend API Contract (DO NOT ALTER)

### Global Error Format
All errors return JSON: `{ status: number, errorCode: string, message: string, timestamp: string, requestId: string }`.
Always surface `message` cleanly to users. Handle these `errorCode` values explicitly:
- `ACCOUNT_INACTIVE` (403): Show activation/suspension notice; redirect authenticated users to login.
- `PLAN_EXPIRED`, `ALBUM_LIMIT_REACHED`, `STORAGE_LIMIT_REACHED` (403): Show backend `message` in toast/banner.
- `SELECTION_LIMIT_REACHED` (400) & `SELECTION_LOCKED` (403): Revert optimistic UI state and show clear feedback.

### Auth (`/api/v1/auth`)
- `POST /api/v1/auth/signup`
  - Body: `{ name, email, password }` (password: 6-20 chars, 1 uppercase, 1 digit, 1 special `@$!%*?&`).
  - Note: New signups start with `active = false` (pending admin approval). Never send a `role` field.
- `POST /api/v1/auth/login`
  - Body: `{ email, password }` -> Returns `{ email, name, role, token }` and sets `HttpOnly` cookie `token`.
  - Use `credentials: "include"` / `withCredentials: true` (and/or `Authorization: Bearer <token>` if already configured).
- `POST /api/v1/auth/logout` -> `POST` (clears cookie).

### Albums (`/api/v1/album`) — Authenticated
- `POST /api/v1/album/create` -> Body: `{ title, maxSelectionLimit? }`
- `GET /api/v1/album/getAllAlbum` -> `AlbumResponseDTO[]`
- `GET /api/v1/album/get/{id}` -> `AlbumResponseDTO`
- `PATCH /api/v1/album/update/{id}` -> Body: `{ title, maxSelectionLimit? }`
- `DELETE /api/v1/album/deleted/{id}` -> Soft deletes album.
- **`AlbumResponseDTO`:** `{ id, title, shareEnabled, shareToken, viewCount, createdAt, maxSelectionLimit, selectionSubmitted, submittedAt, totalPhotos, selectedCount }`

### Photos (`/api/v1/photos`) — Authenticated
- `POST /api/v1/photos/presign-batch`
  - Body: `{ albumId, files: [{ originalFileName, relativePath, mimeType, fileSize, width, height }] }`
  - Limits: Max `100` files/batch, max `5 MB` per file, allowed MIME types ONLY: `image/jpeg`, `image/jpg`, `image/webp`, `image/png`.
  - Returns: `{ albumId, items: [{ photoId, originalFileName, thumbnailKey, uploadUrl }] }`
- **Direct Storage Upload:** `PUT <uploadUrl>` with ONLY `Content-Type: <mimeType>` header. **NEVER send `Authorization` header or credentials to R2/S3 presigned URLs.**
- `POST /api/v1/photos/confirm-batch` -> Body: `{ albumId, uploadedPhotoIds: UUID[], failedPhotoIds: UUID[] }`
- `GET /api/v1/photos/album/{albumId}?page=0&size=50&selectionState=` -> Spring `Page<ClientPhotoResponseDTO>` (`size` clamped 1..100).
- `PATCH /api/v1/photos/{photoId}/status` -> **JSON Body (NOT query params):** `{ status: "PENDING" | "SELECT" | "APPROVED" | "REJECTED", comment?: string (max 300) }`
- `GET /api/v1/photos/album/{albumId}/selected-export` -> `SelectedPhotoExportDTO[]`: `{ photoId, originalFileName, baseName, relativePath, clientComment }`
- `DELETE /api/v1/photos/{photoId}`
- `POST /api/v1/photos/delete-batch` -> Body: `{ albumId, photoIds: UUID[] }`

### Sharing & Public Client Gallery (`/api/v1/album/share`)
- `POST /api/v1/album/share/{albumId}` (Auth) -> Body: `{ expiryDays?, allowDownload?, allowSelection?, maxSelectionLimit? }` -> `ShareResponse`
- `PATCH /api/v1/album/share/{albumId}/disable` (Auth)
- `PATCH /api/v1/album/share/{albumId}/regenerate` (Auth)
- `PATCH /api/v1/album/share/{albumId}/reopen` (Auth) -> Unlocks `selectionSubmitted`.
- `GET /api/v1/album/share/public/{token}` (Public, NO auth) -> `ShareResponse` (`id, title, shareToken, shareEnabled, expiryDays, allowDownload, allowSelection, viewCount, expiresAt, maxSelectionLimit, selectionSubmitted, submittedAt, totalPhotos, selectedCount`)
- `GET /api/v1/album/share/public/{token}/photos?page=0&size=50&selectionState=` (Public) -> `Page<ClientPhotoResponseDTO>`
- `PATCH /api/v1/album/share/public/{token}/photos/{photoId}/select` (Public)
  - **JSON Body (NOT query params):** `{ status: "SELECT" | "PENDING", comment?: string (max 300) }`
  - **CRITICAL:** Public clients can ONLY send `"SELECT"` or `"PENDING"`. Never send `"APPROVED"` or `"REJECTED"` from public routes.
- `POST /api/v1/album/share/public/{token}/submit` (Public) -> Permanently locks selection until photographer reopens.

### Super Admin (`/api/v1/admin`) — `role === "SUPERADMIN"` ONLY
- `GET /api/v1/admin/stats` -> `{ totalUsers, activeUsers, totalAlbums, totalStorageMb }`
- `GET /api/v1/admin/users?search=` -> `AdminUserResponseDTO[]` (`id, name, email, role, active, maxAlbums, maxStorageMb, planExpiresAt, adminNote, createdAt, albumCount, storageUsedMb`)
- `POST /api/v1/admin/users` -> Body: `{ name, email, password, maxAlbums?, maxStorageMb?, planExpiresAt?, adminNote? }`
- `PATCH /api/v1/admin/users/{userId}/status` -> Body: `{ active: boolean }` (Disable toggle on the logged-in superadmin's own row).
- `PATCH /api/v1/admin/users/{userId}/plan` -> Body: `{ maxAlbums, maxStorageMb, planExpiresAt?, adminNote? }`

---

## 4. Untouchable Core Frontend Workflows (DO NOT BREAK)

1. **Resilient Browser-Side Compression & Uploader:**
   - Compress images client-side before upload (target ~1400-1600px, <5MB, preserve EXIF orientation).
   - Always preserve the exact `originalFileName` and `relativePath` (sub-folder structure).
   - Upload in bounded parallel batches (4-5 concurrent PUTs), track live progress, send `confirm-batch` with both `uploadedPhotoIds` and `failedPhotoIds`, and keep "Retry Failed" working.
2. **Photographer Handoff Toolbar (All 3 powered by `/selected-export`):**
   - **Copy for Lightroom:** Join `baseName` (extension stripped) into ONE single line separated by `, ` with ZERO line breaks (e.g., `DSC_0142, DSC_0189, DSC_0210`).
   - **Auto-Copy on PC (`window.showDirectoryPicker`):**
     - Check `'showDirectoryPicker' in window`; show Chrome/Edge desktop notice if unsupported.
     - Recursive sub-folder scan, case-insensitive `baseName` match (extension stripped so RAW + JPEG match).
     - MUST use `file.stream().pipeTo(writable)` (NEVER `file.arrayBuffer()` — avoids OOM on 5GB+ copies).
     - Use bounded concurrency (4-6 parallel workers), show live progress, and warn on `beforeunload` while copying.
   - **Download CSV:** Columns `Original Filename,Folder Path,Client Comment` with proper RFC-4180 CSV escaping for commas, quotes, and newlines.
3. **Mobile-First Client Gallery & Lock:**
   - Must work smoothly on 375px mobile viewports (lazy-loaded grid, dark-mode swipeable lightbox, instant optimistic heart toggle with rollback on error, comment box <= 300 chars).
   - Sticky bar showing live `selectedCount / maxSelectionLimit` (or `totalPhotos`), filters (`All`, `Selected`, `Unselected`), and "Final Submit" with confirmation modal.
   - When `selectionSubmitted === true` or `allowSelection === false`, disable all selection/comment controls and show a clear locked banner.
4. **Role Protection:**
   - `/admin` must strictly guard for `role === "SUPERADMIN"` and redirect everyone else.

---

## 5. UI & Styling Guidelines
- **Aesthetic:** Warm editorial luxury (Pixieset / Pic-Time inspired). Warm alabaster background (`#FAF9F6` / `stone-50`), crisp white cards, hairline `stone-200` borders, deep charcoal (`stone-900`) primary CTAs, subtle rose/amber accents.
- **Typography:** Editorial Serif (`Cormorant Garamond` / `Playfair Display`) for album titles & gallery headers; clean Sans (`Plus Jakarta Sans` / `Inter`) for all UI controls.
- **Animations:** Pure Tailwind CSS / lightweight CSS transitions only (60fps mobile-safe). Never block interactions with slow transitions.