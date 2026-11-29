import { NextRequest } from 'next/server';
import { parseSendId, recordEmailEvent } from '@/lib/emailEvents';

// Transparent 1x1 GIF.
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

// Every open must reach the server: no browser or proxy cache.
const NO_CACHE = 'no-store, no-cache, must-revalidate, private';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sendId: string }> }
) {
  const sendId = parseSendId((await params).sendId);
  if (sendId) recordEmailEvent(sendId, 'open', null, request.headers.get('user-agent'));

  return new Response(PIXEL, {
    headers: { 'Content-Type': 'image/gif', 'Cache-Control': NO_CACHE },
  });
}
