/**
 * @jest-environment node
 *
 * /api/email/open/[sendId] and /api/email/click/[sendId]
 * - open answers a 1x1 gif, never cached, and records the open after the response
 * - click with a valid signature redirects to the link and records the click
 * - click with a bad signature or missing link redirects home, records nothing
 * - a malformed send id records nothing; the pixel still answers
 */
import { NextRequest } from 'next/server';
import { GET as open } from '@/app/api/email/open/[sendId]/route';
import { GET as click } from '@/app/api/email/click/[sendId]/route';
import { clientMock, queryMock } from '@/__tests__/supabaseMock';
import { clickUrl } from '@/lib/emailTracking';

const SEND_ID = '11111111-1111-4111-8111-111111111111';
const UA = 'Mozilla/5.0 test';

let adminClient: ReturnType<typeof clientMock>;
jest.mock('@/lib/supabase/server', () => ({
  createAdminClient: () => adminClient,
}));

jest.mock('@/lib/config', () => ({
  getSiteUrl: () => 'https://site.test',
}));

let afterCallbacks: Array<() => unknown> = [];
jest.mock('next/server', () => ({
  ...jest.requireActual('next/server'),
  after: (callback: () => unknown) => afterCallbacks.push(callback),
}));

async function runAfter() {
  await Promise.all(afterCallbacks.map((callback) => callback()));
}

const paramsFor = (sendId: string) => ({ params: Promise.resolve({ sendId }) });

function request(url: string) {
  return new NextRequest(url, { headers: { 'user-agent': UA } });
}

beforeEach(() => {
  process.env.UNSUBSCRIBE_SECRET = 'test-secret';
  afterCallbacks = [];
  adminClient = clientMock({ record_email_event: [queryMock()] });
});

describe('open pixel', () => {
  it('answers an uncached gif and records the open', async () => {
    const res = await open(request(`https://site.test/api/email/open/${SEND_ID}`), paramsFor(SEND_ID));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/gif');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(0);

    await runAfter();
    expect(adminClient.rpc).toHaveBeenCalledWith('record_email_event', {
      p_send_id: SEND_ID,
      p_type: 'open',
      p_url: undefined,
      p_user_agent: UA,
    });
  });

  it('records nothing for a malformed id, still answers the gif', async () => {
    const res = await open(request('https://site.test/api/email/open/nope'), paramsFor('nope'));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/gif');
    expect(afterCallbacks).toHaveLength(0);
  });
});

describe('click redirect', () => {
  const target = 'https://site.test/poems/autumn-rain?x=1&y=2';

  it('redirects to a signed link and records the click', async () => {
    const res = await click(request(clickUrl(SEND_ID, target)), paramsFor(SEND_ID));

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(target);

    await runAfter();
    expect(adminClient.rpc).toHaveBeenCalledWith('record_email_event', {
      p_send_id: SEND_ID,
      p_type: 'click',
      p_url: target,
      p_user_agent: UA,
    });
  });

  it('serves the font link in mail already sent, but records no click', async () => {
    const font = 'https://fonts.googleapis.com/css2?family=X&display=swap';
    const res = await click(request(clickUrl(SEND_ID, font)), paramsFor(SEND_ID));

    expect(res.headers.get('location')).toBe(font);
    expect(afterCallbacks).toHaveLength(0);
  });

  it('sends a swapped link home and records nothing', async () => {
    const signed = new URL(clickUrl(SEND_ID, target));
    signed.searchParams.set('u', 'https://evil.test/');
    const res = await click(request(signed.toString()), paramsFor(SEND_ID));

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://site.test/');
    expect(afterCallbacks).toHaveLength(0);
  });

  it('sends a missing link home', async () => {
    const res = await click(request(`https://site.test/api/email/click/${SEND_ID}`), paramsFor(SEND_ID));

    expect(res.headers.get('location')).toBe('https://site.test/');
    expect(afterCallbacks).toHaveLength(0);
  });

  it('sends a malformed id home', async () => {
    const res = await click(request(clickUrl('nope', target)), paramsFor('nope'));

    expect(res.headers.get('location')).toBe('https://site.test/');
    expect(afterCallbacks).toHaveLength(0);
  });
});
