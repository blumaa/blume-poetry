import { SITE_NAME } from '@/lib/brand';
import nodemailer from 'nodemailer';
import { escapeHtml, sanitizeNewsletterHtml } from './sanitize';
import {
  POEM_EMAIL_MEASURE_PX,
  POEM_FONT_STACK,
  renderPoemHtmlForEmail,
  renderPoemTextForEmail,
  truncatePoemForEmail,
} from './poemHtml';
import { getSiteUrl } from './config';
import { poemHref } from './collections';
import { createUnsubscribeToken } from './unsubscribeToken';
import { createEmailToken } from './emailToken';
import { trackedHtml } from './emailTracking';
import { dropEmailSend, startEmailSend } from './emailLog';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

/**
 * Build a signed, one-click unsubscribe URL. Carries a tamper-proof token
 * rather than the raw email so the link can't be used to unsubscribe others.
 */
function buildUnsubscribeUrl(email: string): string {
  return `${getSiteUrl()}/api/unsubscribe?token=${createUnsubscribeToken(email)}`;
}

/**
 * An emailed poem is an excerpt: half its lines, then a link to the rest.
 *
 * The excerpt is sized against the whole poem so the lines it does show break
 * where the site breaks them, and the link names the site as well as the
 * action, so the reader knows where "the rest" lives. A poem short enough to
 * survive the cut whole is offered plainly instead of teased.
 */
function poemExcerpt(content: string) {
  const { content: excerpt, truncated } = truncatePoemForEmail(content);

  return {
    html: renderPoemHtmlForEmail(excerpt, { fitTo: content }),
    text: renderPoemTextForEmail(excerpt),
    linkLabel: truncated
      ? `Read the rest of this poem on ${new URL(getSiteUrl()).host.replace(/^www\./, '')}`
      : `Read on ${SITE_NAME}`,
  };
}

/**
 * Build a link to the new-poem notification settings.
 *
 * Points at a page rather than an API route, and names an absolute action
 * instead of a toggle: mail scanners follow links in delivered email, and a
 * toggling GET would flip the reader's setting without them ever clicking.
 */
function buildNotificationsUrl(email: string, action?: 'on' | 'off'): string {
  const token = createEmailToken(email, 'notifications');
  const query = action ? `?token=${token}&action=${action}` : `?token=${token}`;
  return `${getSiteUrl()}/notifications${query}`;
}

/**
 * Footer link for the new-poem notification setting.
 *
 * A poem notification offers the way out directly ("off"); every other email
 * links to the settings page with no action, where the reader can switch it
 * either way.
 */
function notificationsFooter(email: string, kind: 'poem-notification' | 'general') {
  return kind === 'poem-notification'
    ? { url: buildNotificationsUrl(email, 'off'), label: 'Turn off new-poem emails' }
    : { url: buildNotificationsUrl(email), label: 'Turn new-poem emails on or off' };
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;

    if (!user || !pass) {
      throw new Error('GMAIL_USER and GMAIL_APP_PASSWORD environment variables must be set');
    }

    // Pooled: whole-list sends share a few SMTP connections. One connection
    // per recipient makes Gmail refuse the burst with `421 4.3.0`.
    transporter = nodemailer.createTransport({
      service: 'gmail',
      pool: true,
      auth: {
        user,
        pass,
      },
    });
  }
  return transporter;
}

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  headers?: Record<string, string>;
}

const MAX_SEND_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;

/** SMTP 4xx means "try again later"; 5xx is final. */
function isTemporarySmtpError(err: unknown): boolean {
  const code = (err as { responseCode?: number } | null)?.responseCode;
  return typeof code === 'number' && code >= 400 && code < 500;
}

export async function sendEmail({ to, subject, html, text, headers }: SendEmailOptions) {
  const transport = getTransporter();
  const fromName = process.env.EMAIL_FROM_NAME || SITE_NAME;
  const fromEmail = process.env.GMAIL_USER;
  const mail = {
    from: `${fromName} <${fromEmail}>`,
    to: Array.isArray(to) ? to.join(', ') : to,
    subject,
    html,
    text,
    headers,
  };

  for (let attempt = 1; ; attempt++) {
    try {
      const info = await transport.sendMail(mail);
      return { id: info.messageId };
    } catch (err) {
      if (attempt >= MAX_SEND_ATTEMPTS || !isTemporarySmtpError(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    }
  }
}

/**
 * One-click unsubscribe headers (RFC 8058). Gmail and Yahoo require them for
 * bulk mail and show their own unsubscribe button. The mail client POSTs to
 * the URL, so /api/unsubscribe must unsubscribe on POST.
 */
export function unsubscribeHeaders(email: string): Record<string, string> {
  return {
    'List-Unsubscribe': `<${buildUnsubscribeUrl(email)}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
}

/** Where a tracked mail's send row goes: the admin client and its email_logs row. */
export interface EmailTracking {
  client: SupabaseClient<Database>;
  logId: string;
}

/**
 * Sends one mail with a pixel and tracked links, under a new email_sends row.
 * A mail that fails to send loses its row, so it is never counted as sent.
 */
export async function sendTrackedEmail(
  { client, logId }: EmailTracking,
  mail: SendEmailOptions & { to: string }
) {
  const sendId = await startEmailSend(client, logId, mail.to);
  try {
    return await sendEmail({ ...mail, html: trackedHtml(mail.html, sendId) });
  } catch (err) {
    await dropEmailSend(client, sendId);
    throw err;
  }
}

type SubscriberMail = Pick<SendEmailOptions, 'subject' | 'html' | 'text'>;

/** Sends at once per batch; the pooled transport caps the open connections. */
const SEND_BATCH_SIZE = 50;

/**
 * Send each recipient their own mail, built by `build`. A failed recipient is
 * logged and counted; it never stops the rest, because mail already sent
 * cannot be recalled and a retry would send it twice.
 */
export async function sendToSubscribers(
  recipients: string[],
  build: (email: string) => SubscriberMail,
  tracking: EmailTracking
): Promise<{ sent: number; failed: string[] }> {
  let sent = 0;
  const failed: string[] = [];

  for (let i = 0; i < recipients.length; i += SEND_BATCH_SIZE) {
    await Promise.all(
      recipients.slice(i, i + SEND_BATCH_SIZE).map(async (email) => {
        try {
          await sendTrackedEmail(tracking, { to: email, ...build(email), headers: unsubscribeHeaders(email) });
          sent++;
        } catch (err) {
          failed.push(email);
          console.error(`Failed to send to ${email}:`, err);
        }
      })
    );
  }

  return { sent, failed };
}

interface PoemEmailData {
  title: string;
  content: string;
  slug: string;
  unsubscribeEmail: string;
  customMessage?: string;
}

interface NewsletterEmailData {
  subject: string;
  bodyHtml: string;
  bodyText: string;
  poem?: {
    title: string;
    content: string;
    slug: string;
  };
  unsubscribeEmail: string;
}

/** Padding the shell and the white card each take out of the text column. */
const SHELL_PADDING = 20;
const CARD_PADDING = 40;

/** Standard email width, for mail that is only prose. */
const SHELL_WIDTH = 600;

/**
 * Wide enough to lay out a poem at `POEM_EMAIL_MEASURE_PX` and no wider, so an
 * emailed poem breaks its lines exactly where the site does. A poem's line
 * breaks are the poet's, so the shell gives way to the poem, not the reverse.
 *
 * Counts only the card padding: email has no `box-sizing: border-box` reset, so
 * the shell's own padding sits outside this width.
 */
const POEM_SHELL_WIDTH = POEM_EMAIL_MEASURE_PX + 2 * CARD_PADDING;

/**
 * Shared doctype/head/font/card/footer wrapper for every outgoing email.
 * `headTitle` fills both the `<title>` tag and the `<h1>`; `bodyContent` is
 * the pre-rendered HTML that goes between the h1 and the footer.
 */
function renderEmailShell({
  headTitle,
  bodyContent,
  unsubscribeUrl,
  notifications,
  width = SHELL_WIDTH,
}: {
  headTitle: string;
  bodyContent: string;
  width?: number;
  unsubscribeUrl: string;
  /** The new-poem setting; left out of mail sent to non-subscribers. */
  notifications?: { url: string; label: string };
}): string {
  const fontStack = POEM_FONT_STACK;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${headTitle}</title>
  <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700&display=swap" rel="stylesheet">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700&display=swap');
  </style>
</head>
<body style="font-family: ${fontStack}; background-color: #f8f8f8; margin: 0; padding: 0;">
  <div style="max-width: ${width}px; margin: 0 auto; padding: 40px ${SHELL_PADDING}px;">
    <div style="background-color: #ffffff; padding: ${CARD_PADDING}px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);">
      <h1 style="color: #09090b; font-size: 24px; font-weight: normal; margin: 0 0 24px 0; border-bottom: 1px solid #e4e4e7; padding-bottom: 16px;">
        ${headTitle}
      </h1>

      ${bodyContent}
    </div>

    <div style="text-align: center; margin-top: 24px; color: #52525b; font-size: 12px;">
      <p style="margin: 0 0 8px 0;">
        ${SITE_NAME}
      </p>
      ${notifications ? `<p style="margin: 0 0 8px 0;">
        <a href="${notifications.url}" style="color: #52525b; text-decoration: underline;">
          ${notifications.label}
        </a>
      </p>` : ''}
      <p style="margin: 0;">
        <a href="${unsubscribeUrl}" style="color: #52525b; text-decoration: underline;">
          Unsubscribe from all emails
        </a>
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Shared heading/body/footer wrapper for the plain-text equivalents.
 * `heading` is the title/subject line; `body` is everything between it and
 * the final `---` / unsubscribe footer.
 */
function renderEmailTextShell(
  heading: string,
  body: string,
  unsubscribeUrl: string,
  notifications?: { url: string; label: string }
): string {
  const setting = notifications ? `${notifications.label}: ${notifications.url}\n\n` : '';
  return `
${heading}

${body}
---

${setting}Unsubscribe from all emails: ${unsubscribeUrl}
  `.trim();
}

export function generatePoemEmailHtml({ title, content, slug, unsubscribeEmail, customMessage }: PoemEmailData): string {
  const siteUrl = getSiteUrl();
  const poemUrl = `${siteUrl}${poemHref('main', slug)}`;
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeEmail);

  // Escape HTML entities to prevent injection
  const safeTitle = escapeHtml(title);

  const excerpt = poemExcerpt(content);

  const formattedMessage = customMessage
    ? customMessage
        .split('\n')
        .map((line) => (line.trim() === '' ? '<br>' : `<p style="margin: 0; line-height: 1.6;">${escapeHtml(line)}</p>`))
        .join('\n')
    : '';

  const bodyContent = `${formattedMessage ? `
      <div style="color: #09090b; font-size: 16px; line-height: 1.6; margin-bottom: 24px; padding-bottom: 24px; border-bottom: 1px solid #e4e4e7;">
        ${formattedMessage}
      </div>
      ` : ''}

      ${excerpt.html}

      <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e4e4e7;">
        <a href="${poemUrl}" style="color: #2563eb; text-decoration: none;">
          ${excerpt.linkLabel} &rarr;
        </a>
      </div>`;

  return renderEmailShell({
    headTitle: safeTitle,
    bodyContent,
    width: POEM_SHELL_WIDTH,
    unsubscribeUrl,
    notifications: notificationsFooter(unsubscribeEmail, 'poem-notification'),
  });
}

export function generatePoemEmailText({ title, content, slug, unsubscribeEmail, customMessage }: PoemEmailData): string {
  const siteUrl = getSiteUrl();
  const poemUrl = `${siteUrl}${poemHref('main', slug)}`;
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeEmail);

  const messageSection = customMessage ? `${customMessage}\n\n---\n\n` : '';

  const excerpt = poemExcerpt(content);

  const body = `${messageSection}${excerpt.text}

---

${excerpt.linkLabel}: ${poemUrl}
`;

  return renderEmailTextShell(
    title,
    body,
    unsubscribeUrl,
    notificationsFooter(unsubscribeEmail, 'poem-notification')
  );
}

export function generateNewsletterHtml({ subject, bodyHtml, poem, unsubscribeEmail }: NewsletterEmailData): string {
  const siteUrl = getSiteUrl();
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeEmail);

  // Escape subject and sanitize body HTML to prevent injection
  const safeSubject = escapeHtml(subject);
  const safeBodyHtml = sanitizeNewsletterHtml(bodyHtml);

  const excerpt = poem ? poemExcerpt(poem.content) : null;

  const poemSection = poem && excerpt ? `
      <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e4e4e7;">
        <h2 style="color: #09090b; font-size: 20px; font-weight: normal; margin: 0 0 16px 0;">
          ${escapeHtml(poem.title)}
        </h2>
        ${excerpt.html}
        <div style="margin-top: 24px;">
          <a href="${siteUrl}${poemHref('main', poem.slug)}" style="color: #2563eb; text-decoration: none;">
            ${excerpt.linkLabel} &rarr;
          </a>
        </div>
      </div>
    ` : '';

  const bodyContent = `<div style="color: #09090b; font-size: 16px; line-height: 1.6;">
        ${safeBodyHtml}
      </div>

      ${poemSection}`;

  return renderEmailShell({
    headTitle: safeSubject,
    bodyContent,
    width: poem ? POEM_SHELL_WIDTH : SHELL_WIDTH,
    unsubscribeUrl,
    notifications: notificationsFooter(unsubscribeEmail, 'general'),
  });
}

export function generateNewsletterText({ subject, bodyText, poem, unsubscribeEmail }: NewsletterEmailData): string {
  const siteUrl = getSiteUrl();
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeEmail);

  const excerpt = poem ? poemExcerpt(poem.content) : null;

  const poemSection = poem && excerpt ? `
---

${poem.title}

${excerpt.text}

${excerpt.linkLabel}: ${siteUrl}${poemHref('main', poem.slug)}
` : '';

  const body = `${bodyText}
${poemSection}`;

  return renderEmailTextShell(
    subject,
    body,
    unsubscribeUrl,
    notificationsFooter(unsubscribeEmail, 'general')
  );
}

interface CommentReplyEmailData {
  poemTitle: string;
  poemUrl: string;
  originalContent: string;
  replyAuthor: string;
  replyContent: string;
  unsubscribeEmail: string;
}

/** Visitor-written words, escaped, line breaks kept. */
function quotedHtml(words: string): string {
  return `<p style="white-space: pre-wrap; margin: 0;">${escapeHtml(words)}</p>`;
}

/**
 * Tells a commenter someone answered them. The commenter left an email only
 * for this, so the footer offers the way out and no new-poem setting.
 */
export function generateCommentReplyEmail({
  poemTitle,
  poemUrl,
  originalContent,
  replyAuthor,
  replyContent,
  unsubscribeEmail,
}: CommentReplyEmailData): { subject: string; html: string; text: string } {
  const subject = `${replyAuthor} replied to your comment on “${poemTitle}”`;
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeEmail);

  const bodyContent = `<div style="color: #52525b; font-size: 14px; line-height: 1.6; margin-bottom: 24px; padding-left: 16px; border-left: 2px solid #e4e4e7;">
        ${quotedHtml(originalContent)}
      </div>

      <p style="color: #09090b; font-size: 14px; font-weight: 600; margin: 0 0 8px 0;">${escapeHtml(replyAuthor)}</p>
      <div style="color: #09090b; font-size: 16px; line-height: 1.6;">
        ${quotedHtml(replyContent)}
      </div>

      <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e4e4e7;">
        <a href="${poemUrl}" style="color: #2563eb; text-decoration: none;">
          Read the conversation &rarr;
        </a>
      </div>`;

  const text = renderEmailTextShell(
    subject,
    `Your comment:\n${originalContent}\n\n${replyAuthor} replied:\n${replyContent}\n\nRead the conversation: ${poemUrl}\n`,
    unsubscribeUrl
  );

  return {
    subject,
    html: renderEmailShell({ headTitle: escapeHtml(subject), bodyContent, unsubscribeUrl }),
    text,
  };
}
