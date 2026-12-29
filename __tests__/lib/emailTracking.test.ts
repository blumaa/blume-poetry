/**
 * @jest-environment node
 *
 * Gmail SMTP sends no events, so the site counts opens and clicks itself:
 * a pixel per mail, and every body link sent through a signed redirect.
 */
import { clickUrl, pixelUrl, trackedHtml, verifyClick } from '@/lib/emailTracking';

const SEND = '11111111-1111-4111-8111-111111111111';
const SITE = 'https://www.blumenouspoetry.com';

beforeEach(() => {
  process.env.UNSUBSCRIBE_SECRET = 'test-secret';
  process.env.NEXT_PUBLIC_SITE_URL = SITE;
});

function hrefs(html: string): string[] {
  return [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
}

describe('clickUrl / verifyClick', () => {
  it('round-trips a destination for its own send', () => {
    const url = new URL(clickUrl(SEND, 'https://example.com/a?b=1&c=2'));
    expect(url.origin + url.pathname).toBe(`${SITE}/api/email/click/${SEND}`);
    expect(verifyClick(SEND, url.searchParams.get('u')!, url.searchParams.get('s')!)).toBe(true);
    expect(url.searchParams.get('u')).toBe('https://example.com/a?b=1&c=2');
  });

  it('refuses a swapped destination, so the route is no open redirect', () => {
    const url = new URL(clickUrl(SEND, 'https://example.com/'));
    expect(verifyClick(SEND, 'https://evil.example/', url.searchParams.get('s')!)).toBe(false);
  });

  it('refuses the signature of another send', () => {
    const url = new URL(clickUrl(SEND, 'https://example.com/'));
    const other = '22222222-2222-4222-8222-222222222222';
    expect(verifyClick(other, 'https://example.com/', url.searchParams.get('s')!)).toBe(false);
  });

  it('refuses a malformed signature', () => {
    expect(verifyClick(SEND, 'https://example.com/', 'nope')).toBe(false);
  });
});

describe('pixelUrl', () => {
  it('points at the open route for the send', () => {
    expect(pixelUrl(SEND)).toBe(`${SITE}/api/email/open/${SEND}`);
  });
});

describe('trackedHtml', () => {
  const html = `<html><body>
<a href="${SITE}/poems/gaps?x=1&amp;y=2">Read</a>
<a href="https://example.com/">Elsewhere</a>
<a href="mailto:me@example.com">Mail</a>
<a href="${SITE}/api/unsubscribe?token=abc">Unsubscribe</a>
<a href="${SITE}/notifications?token=abc&amp;action=off">Off</a>
</body></html>`;

  it('sends web links through the click route, keeping the real destination', () => {
    const [read, elsewhere] = hrefs(trackedHtml(html, SEND));
    const r = new URL(read);
    expect(r.pathname).toBe(`/api/email/click/${SEND}`);
    expect(r.searchParams.get('u')).toBe(`${SITE}/poems/gaps?x=1&y=2`);
    expect(new URL(elsewhere).searchParams.get('u')).toBe('https://example.com/');
  });

  it('escapes the ampersands it writes into the attribute', () => {
    const out = trackedHtml(html, SEND);
    expect(out).not.toMatch(/href="[^"]*&(?!amp;)[^"]*"/);
  });

  it('leaves mailto, unsubscribe and settings links direct', () => {
    const out = hrefs(trackedHtml(html, SEND));
    expect(out).toContain('mailto:me@example.com');
    expect(out).toContain(`${SITE}/api/unsubscribe?token=abc`);
    expect(out).toContain(`${SITE}/notifications?token=abc&action=off`);
  });

  it('leaves a stylesheet link direct: loading a font is not a click', () => {
    const font = '<link href="https://fonts.googleapis.com/css2?family=X&display=swap" rel="stylesheet">';
    expect(trackedHtml(font + html, SEND)).toContain(font);
  });

  it('tracks a link whose href is not its first attribute', () => {
    const [url] = hrefs(trackedHtml('<a target="_blank" href="https://example.com/">x</a>', SEND));
    expect(new URL(url).searchParams.get('u')).toBe('https://example.com/');
  });

  it('adds one pixel just before the body closes', () => {
    const out = trackedHtml(html, SEND);
    expect(out.match(/<img /g)).toHaveLength(1);
    expect(out).toMatch(new RegExp(`<img src="${pixelUrl(SEND)}"[^>]*>\\s*</body>`));
  });
});
