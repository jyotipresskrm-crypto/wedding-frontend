# Lumière — Wedding Album & High-Volume Photo Sharing Frontend

Production-grade Next.js (App Router) + TypeScript (`strict: true`, zero `any`) frontend wired 100% to the Spring Boot Wedding Album backend.

## Quick Start

1. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
2. Ensure `NEXT_PUBLIC_API_BASE_URL` points to your running Spring Boot server (default `http://localhost:8080`) and that `app.cors.allowed-origins` in Spring Boot includes `http://localhost:3000`.
3. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Verify strict TypeScript types:
   ```bash
   npm run typecheck
   ```

## Backend Endpoints Wired

- **Auth (`/api/v1/auth`)**: `POST /signup`, `POST /login` (JWT Bearer + HttpOnly cookie), `POST /logout`
- **Albums (`/api/v1/album`)**: `POST /create`, `GET /getAllAlbum`, `GET /get/{id}`, `PATCH /update/{id}`, `DELETE /deleted/{id}`
- **Sharing (`/api/v1/album/share`)**: `POST /{albumId}`, `PATCH /{albumId}/disable`, `PATCH /{albumId}/regenerate`, `GET /public/{token}`, `GET /public/{token}/photos`, `PATCH /public/{token}/photos/{photoId}/select`
- **Photos (`/api/v1/photos`)**: `POST /presign-batch` (auto-chunked to ≤100 files with client-side WebP thumbnails ≤5MB), direct S3 `PUT`, `POST /confirm-batch`, `GET /album/{albumId}`, `PATCH /{photoId}/status`, `DELETE /{photoId}`, `POST /delete-batch`
