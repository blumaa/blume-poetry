import { NextRequest, NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/config';
import { parseSendId, recordEmailEvent } from '@/lib/emailEvents';
import { isFontStylesheet, verifyClick } from '@/lib/emailTracking';

// Only links the site signed redirect: never an open redirect.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sendId: string }> }
) {
  const sendId = parseSendId((await params).sendId);
  const url = request.nextUrl.searchParams.get('u');
  const signature = request.nextUrl.searchParams.get('s') ?? '';

  if (!sendId || !url || !verifyClick(sendId, url, signature)) {
    return NextResponse.redirect(`${getSiteUrl()}/`, 302);
  }

  if (!isFontStylesheet(url)) {
    recordEmailEvent(sendId, 'click', url, request.headers.get('user-agent'));
  }
  return NextResponse.redirect(url, 302);
}
