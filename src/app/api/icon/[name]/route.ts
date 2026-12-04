import { ICONS } from '@/lib/iconData';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

// GET /api/icon/[name] — serve a sfraa app icon as real PNG bytes.
// Icons are stored base64 in src/lib/iconData.ts (the GitHub connector
// cannot carry binary files). Names: 192, 512, maskable, apple.
export async function GET(
  _req: Request,
  { params }: { params: { name: string } },
) {
  const b64 = ICONS[params.name];
  if (!b64) {
    return new Response('Not found', { status: 404 });
  }
  const buf = Buffer.from(b64, 'base64');
  return new Response(buf as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(buf.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
