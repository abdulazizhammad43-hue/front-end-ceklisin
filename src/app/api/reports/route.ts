import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Lightweight persistence for reports into a JSON file under public/uploads.
 *
 * GET  /api/reports          -> returns array of reports ([]) if none
 * POST /api/reports          -> appends one or many reports
 * PUT  /api/reports          -> replaces all rows with provided array { rows }
 */

export const runtime = 'nodejs';

const getFile = () => path.join(process.cwd(), 'public', 'uploads', 'reports.json');

type Report = Record<string, unknown>;

async function readAll(): Promise<Report[]> {
  const file = getFile();
  try {
    const raw = await fs.readFile(file, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? (data as Report[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(rows: Report[]) {
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  const file = getFile();
  await fs.writeFile(file, JSON.stringify(rows, null, 2), 'utf8');
}

export async function GET() {
  const rows = await readAll();
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let incoming: Report[] = [];
    if (Array.isArray(body)) incoming = body as Report[];
    else if (body?.reports && Array.isArray(body.reports)) incoming = body.reports as Report[];
    else if (body?.report) incoming = [body.report as Report];
    else if (body && typeof body === 'object') incoming = [body as Report];
    if (!incoming.length) return NextResponse.json({ ok: true, appended: 0 });
    const current = await readAll();
    const next = [...current, ...incoming];
    await writeAll(next);
    return NextResponse.json({ ok: true, appended: incoming.length });
  } catch {
    return NextResponse.json({ error: 'Bad payload' }, { status: 400 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const rows = Array.isArray(body) ? (body as Report[]) : Array.isArray(body?.rows) ? (body.rows as Report[]) : null;
    if (!rows) return NextResponse.json({ error: 'rows[] required' }, { status: 400 });
    await writeAll(rows);
    return NextResponse.json({ ok: true, count: rows.length });
  } catch {
    return NextResponse.json({ error: 'Bad payload' }, { status: 400 });
  }
}
