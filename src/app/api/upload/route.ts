import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * POST /api/upload
 * Accepts a JSON payload { dataUrl: string } where dataUrl is a data:image/*;base64,...
 * Saves the decoded bytes into public/uploads and returns { url } for immediate use.
 *
 * Notes:
 * - This implementation writes to the local filesystem. In serverless/read-only
 *   environments, replace with object storage (e.g., S3) and return a public URL.
 */

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const { dataUrl } = await req.json();
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: 'Unsupported data URL' }, { status: 400 });
    }
    const ext = match[1] === 'png' ? 'png' : 'jpg';
    const b64 = match[2];
    const buffer = Buffer.from(b64, 'base64');

    // Ensure uploads directory exists under Next.js public folder
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `photo_${Date.now()}.${ext}`;
    const filePath = path.join(uploadsDir, filename);
    await fs.writeFile(filePath, buffer);

    const url = `/uploads/${filename}`;
    return NextResponse.json({ url });
  } catch (e) {
    console.error('Upload error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
