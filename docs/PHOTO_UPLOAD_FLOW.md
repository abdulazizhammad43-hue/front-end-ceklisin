Photo Upload, Timestamp, and Attach — Tech Notes

Overview
- Two sources: Camera and Device picker. Both go through the same processing flow.
- Client adds an optional timestamp to the image and compresses it via Canvas.
- Image is uploaded to a Next.js API that writes to `public/uploads` and returns a URL.
- The URL can be attached as Before/After to any defect item and is shown immediately.

UI Entry Points
- Sidebar “Report defect” block:
  - Buttons: “Ambil dari Kamera”, “Pilih dari Perangkat”, and “Save to Server”.
  - Options: Timestamp ON/OFF, Format, Position.
  - After saving, choose item and attach as Before/After.
- Detail dialog (when you click a table row):
  - Per-photo actions: “Kamera” or “Perangkat” under Before and After.
  - Uses auto‑flow: process → upload → attach → show.

Key Files
- src/app/data-table/page.tsx
  - Handles UI, image processing (timestamp + compression), upload, and attach.
- src/app/api/upload/route.ts
  - Accepts `{ dataUrl }`, writes to `public/uploads`, returns `{ url }`.
- src/app/api/attach/route.ts
  - Appends a metadata record of attachments to `public/uploads/attachments.json`.

Processing Flow (Client)
1) Source selection
   - Camera: hidden `<input type="file" accept="image/*" capture="environment">`
   - Device: hidden `<input type="file" accept="image/*">`
2) Canvas pipeline
   - Resize to max dimension 1600 px to reduce size.
   - Optional timestamp overlay:
     - Toggle: ON/OFF
     - Formats: `YYYY-MM-DD HH:mm:ss`, `DD/MM/YYYY HH:mm`, `ddd, DD MMM YYYY HH:mm`
     - Positions: top-left, top-right, bottom-left, bottom-right
   - Export as JPEG data URL (quality ~0.85).
3) Preview shown immediately in the UI.
4) Save to server
   - Sidebar: click “Save to Server”.
   - Dialog: auto-upload after selection.
5) Attach
   - Sidebar: choose item + Before/After, click “Attach”.
   - Dialog: auto-attached to currently viewed item as Before/After.

API Contracts
- POST /api/upload
  - Request: `{ dataUrl: string }` (`data:image/*;base64,...`)
  - Response: `{ url: string }` e.g. `/uploads/photo_1699999999999.jpg`
  - Storage: file written under `public/uploads`.
- POST /api/attach
  - Request: `{ itemId, as: 'before'|'after', url, withTimestamp, tsFormat, tsPosition, atISO }`
  - Response: `{ ok: true }`
  - Storage: appends JSON record to `public/uploads/attachments.json`.

Local Development Notes
- Artifacts:
  - Images: `public/uploads/*`
  - Metadata log: `public/uploads/attachments.json`
- Cleanup: you can safely delete files in `public/uploads` during development.
- Progress column: intentionally removed from the table per request.

Deployment Considerations
- Serverless / read‑only filesystems cannot write to `public/uploads`.
  - Replace upload handler with an object storage (e.g., AWS S3) client.
  - Return a public/bucket URL; store metadata in a database table instead of a JSON file.
- Security & limits:
  - Consider server‑side validation of image size/type.
  - Enforce max payload size; base64 data URLs can be large.

Possible Extensions
- EXIF orientation correction for some mobile photos.
- Replace JSON metadata with DB (item attachments table).
- Add remove/replace buttons for attachments with confirmation.
- Presigned uploads to S3 for better scalability and performance.

