import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * POST /api/attach
 * Appends a JSON record describing an attachment action to public/uploads/attachments.json
 * Schema: { itemId, as: 'before'|'after', url, withTimestamp, tsFormat, tsPosition, atISO }
 *
 * This is a lightweight audit trail for demo/local dev. For production, replace with
 * a proper database table (e.g., attachments) keyed by itemId and type (before/after).
 */

export const runtime = 'nodejs';

type Payload = {
  itemId: string;
  as: 'before' | 'after';
  url: string;
  withTimestamp: boolean;
  tsFormat: string;
  tsPosition: string;
  atISO: string;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Payload;
    if (!body || !body.itemId || !body.url || (body.as !== 'before' && body.as !== 'after')) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Reuse uploads folder as a simple location for the JSON log
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const metaFile = path.join(uploadsDir, 'attachments.json');
    let data: Payload[] = [];
    try {
      const raw = await fs.readFile(metaFile, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      data = Array.isArray(parsed) ? (parsed as Payload[]) : [];
    } catch {
      data = [];
    }
    data.push(body);
    await fs.writeFile(metaFile, JSON.stringify(data, null, 2), 'utf8');
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('Attach metadata error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
