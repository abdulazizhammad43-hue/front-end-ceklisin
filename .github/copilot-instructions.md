## Project overview — quick mental model

- This is a small Next.js (app router) demo app (Next 15.5.4, React 19) that implements a defect reporting UI and lightweight server-side persistence using the local filesystem under `public/uploads`.
- UI lives primarily in `src/app/data-table/page.tsx` (a client component) and uses MUI for controls. Server endpoints are under `src/app/api/*` and intentionally write/read JSON and image files inside `public/uploads` for local/demo use.

## Key files and what they do

- `src/app/data-table/page.tsx` — main client UI: listing, filters, dialog details, sidebar, image capture, timestamping (canvas), upload flow, and localStorage sync. Study this file for state patterns: `photoOverrides`, `pendingAttach`, `uploadedPhotoUrl`, `savedUrl`, and key localStorage key `reports.rows.v1`.
- `src/app/api/upload/route.ts` — POST { dataUrl } -> decodes base64 data URL, saves image file to `public/uploads`, returns `{ url }`.
- `src/app/api/attach/route.ts` — POST attachment metadata { itemId, as, url, withTimestamp, tsFormat, tsPosition, atISO } -> appends to `public/uploads/attachments.json`.
- `src/app/api/reports/route.ts` — GET/POST/PUT to read/append/replace `public/uploads/reports.json`.
- `public/uploads/` — runtime storage for images and JSON logs. Treat this folder as the single-source persistence for demo data.

## Important runtime & developer commands

- Run dev server (uses turbopack):
  - npm run dev
- Build (production):
  - npm run build
- Start production server:
  - npm run start
- Linting:
  - npm run lint

Note: API route handlers declare `export const runtime = 'nodejs'` and perform filesystem writes. In serverless or read-only deployments, replace these with object storage (S3) or a DB.

## API shapes / examples (copyable)

- Upload image (client sends a processed data URL):

- Request (POST /api/upload)
  { "dataUrl": "data:image/jpeg;base64,<BASE64>" }

- Response
  { "url": "/uploads/photo_163...jpg" }

- Attach metadata (POST /api/attach)
  { "itemId": "PRJ-1024", "as": "before", "url": "/uploads/photo_...jpg", "withTimestamp": true, "tsFormat": "YYYY-MM-DD HH:mm:ss", "tsPosition": "bottom-right", "atISO": "2025-10-21T...Z" }

- Reports (GET/POST/PUT /api/reports)
  - GET returns array of report objects (or []).
  - PUT expects { rows: [...] } or an array payload to replace persisted rows.

## Project-specific patterns and conventions

- Local FS persistence: the project uses JSON files in `public/uploads` for state. Avoid removing/renaming this folder. Tests and local data expect these files to be writable during dev.
- Client->server flow for images:
  1. Client captures image (camera or file), processes it with canvas (timestamp overlay) in `page.tsx` using `addTimestampToImage`.
  2. Client posts the data URL to `/api/upload` which writes the binary to `public/uploads` and returns a relative URL.
  3. Metadata is written via `/api/attach` and rows persisted via `/api/reports`.
- UI manages optimistic/derived state: `photoOverrides` holds immediate in-memory overrides to show uploaded images without mutating the seed `rows` array.
- Local persistence: `localStorage` key `reports.rows.v1` is the first-choice hydration source; code falls back to `/api/reports` when LS is empty.

## How to modify persistence safely

- If you switch to a DB or cloud storage, update these three API routes to return the same shapes and preserve the `public/uploads` semantics or adjust the client code in `page.tsx` accordingly.
- Keep `runtime = 'nodejs'` if you need filesystem access in Next's App Router API handlers.

## Debugging tips

- Dev server logs show console.error from API routes. Watch the terminal running `npm run dev` for upload/attach/read errors.
- Uploaded files are written to `public/uploads` — inspect this folder to confirm images and `reports.json`/`attachments.json` contents.
- For client-side flow, check browser console for errors, and inspect `localStorage['reports.rows.v1']` to verify hydration and updates.

## Quick pointers for code changes

- When touching `src/app/data-table/page.tsx` respect that it is a client component (`"use client"`) and uses browser-only APIs (FileReader, Canvas, localStorage). Server-side code must remain in `src/app/api/*`.
- Keep API payloads backward compatible: the client expects `{ url }` from `/api/upload` and the attach/report endpoints to accept/return the shapes described above.

If anything is unclear or you want this trimmed/expanded (for example: more examples from `page.tsx` or a migration checklist for S3/DB), tell me which parts to expand and I will iterate. 
