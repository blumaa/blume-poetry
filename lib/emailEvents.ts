import { after } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from './supabase/server';
import type { Database } from './supabase/types';

type EmailEventType = Database['public']['Enums']['email_event_type'];

const sendIdSchema = z.uuid();

/** Send id from a tracking URL, or null when malformed. */
export function parseSendId(sendId: string): string | null {
  return sendIdSchema.safeParse(sendId).success ? sendId : null;
}

/** Records an open or click after the response, so the pixel or redirect never waits on the database. */
export function recordEmailEvent(
  sendId: string,
  type: EmailEventType,
  url: string | null,
  userAgent: string | null
) {
  after(async () => {
    await createAdminClient()
      .rpc('record_email_event', {
        p_send_id: sendId,
        p_type: type,
        p_url: url ?? undefined,
        p_user_agent: userAgent ?? undefined,
      })
      .throwOnError();
  });
}
