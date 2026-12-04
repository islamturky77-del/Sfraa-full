import { PHOTOS } from '@/lib/photoData';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

// GET /api/img/[name] — serve an experience cover photo as real image bytes.
// Photos are stored base64 in src/lib/photoData.ts (the GitHub connector
// cannot carry binary files), decoded here and cached immutably at the edge.
export async function GET(
  _req: Request,
  { params }: { params: { name: string } },
) {
  const b64 = PHOTOS[params.name];
  if (!b64) {
    return new Response('Not found', { status: 404 });
  }
  const buf = Buffer.from(b64, 'base64');
  const type = params.name.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  return new Response(buf as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': type,
      'Content-Length': String(buf.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
