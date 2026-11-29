import type { Database } from '@/lib/supabase/types';

type EmailKind = Database['public']['Enums']['email_kind'];

export const KIND_LABELS: Record<EmailKind, string> = {
  poem: 'New poem',
  newsletter: 'Newsletter',
  comment_reply: 'Comment reply',
};
