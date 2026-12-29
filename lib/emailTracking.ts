import { getSiteUrl } from './config';
import { sign, signaturesMatch } from './emailToken';

/**
 * Opens and clicks, counted by the site itself: Gmail SMTP sends no events.
 *
 * Every mail gets a send id. Its pixel loads /api/email/open/{id}; its web
 * links go through /api/email/click/{id}, signed per destination so the route
 * cannot be used as an open redirect.
 *
 * Unsubscribe and settings links stay direct: mail scanners follow links, and
 * those must keep working without the redirect.
 */

const clickPayload = (sendId: string, url: string) => `click:${sendId}:${url}`;

export function clickUrl(sendId: string, url: string): string {
  const query = new URLSearchParams({ u: url, s: sign(clickPayload(sendId, url)) });
  return `${getSiteUrl()}/api/email/click/${sendId}?${query}`;
}

export function verifyClick(sendId: string, url: string, signature: string): boolean {
  return signaturesMatch(signature, sign(clickPayload(sendId, url)));
}

export function pixelUrl(sendId: string): string {
  return `${getSiteUrl()}/api/email/open/${sendId}`;
}

function isDirect(url: string): boolean {
  const site = getSiteUrl();
  return url.startsWith(`${site}/api/unsubscribe`) || url.startsWith(`${site}/notifications`);
}

/** Font stylesheet. Mail sent before 2026-12-29 routes it through the click URL; loading it is no click. */
export function isFontStylesheet(url: string): boolean {
  return url.startsWith('https://fonts.googleapis.com/');
}

/** `<a>` only: mail apps load `<link>` themselves, no reader involved. */
const TRACKABLE_LINK = /(<a\s(?:[^>]*?\s)?)href="(https?:\/\/[^"]+)"/gi;

const unescapeAttr = (value: string) => value.replace(/&amp;/g, '&');
const escapeAttr = (value: string) => value.replace(/&/g, '&amp;');

/** The mail's HTML with tracked links and a pixel. Plain-text parts stay untracked. */
export function trackedHtml(html: string, sendId: string): string {
  const linked = html.replace(TRACKABLE_LINK, (whole, before: string, raw: string) => {
    const url = unescapeAttr(raw);
    return isDirect(url) ? whole : `${before}href="${escapeAttr(clickUrl(sendId, url))}"`;
  });
  const pixel = `<img src="${pixelUrl(sendId)}" width="1" height="1" alt="" style="display:block;border:0;width:1px;height:1px;">`;
  return linked.includes('</body>') ? linked.replace('</body>', `${pixel}\n</body>`) : linked + pixel;
}
