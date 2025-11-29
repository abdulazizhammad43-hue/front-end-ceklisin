import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // Accept any credentials for testing purposes
  const formData = await req.formData().catch(() => null);
  const email = (formData?.get('email') || '').toString();
  const password = (formData?.get('password') || '').toString();

  // Create a trivial session token. In real apps, verify and sign properly.
  const token = Buffer.from(`${email}:${Date.now()}`).toString('base64');

  const res = NextResponse.redirect(new URL('/', req.url));
  // Set a simple cookie so UI can read it (not secure; for demo only)
  res.cookies.set('demo_session', token, {
    path: '/',
    httpOnly: false, // so client can read for UI state; avoid in real apps
    sameSite: 'lax',
  });
  return res;
}
