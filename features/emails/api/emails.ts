import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/lib/supabase/types';

type Views = Database['public']['Views'];

/** One send-out: subject, kind, how many opened and clicked. */
export type EmailLogStats = Views['email_log_stats']['Row'];

/** One recipient of a send-out: opens and clicks. */
export type EmailSendStats = Views['email_send_stats']['Row'];

export interface EmailClick {
  id: number;
  url: string;
  created_at: string;
  recipient: string;
}

export interface EmailReport {
  log: EmailLogStats | null;
  recipients: EmailSendStats[];
  clicks: EmailClick[];
}

/** Every tracked send-out, newest first. */
export async function fetchEmailLogs(): Promise<EmailLogStats[]> {
  const { data } = await createClient()
    .from('email_log_stats')
    .select('*')
    .order('sent_at', { ascending: false })
    .throwOnError();
  return data;
}

/** One send-out: totals, each recipient, and every click, newest first. */
export async function fetchEmailReport(logId: string): Promise<EmailReport> {
  const supabase = createClient();

  const [{ data: log }, { data: recipients }, { data: clicks }] = await Promise.all([
    supabase.from('email_log_stats').select('*').eq('id', logId).maybeSingle().throwOnError(),
    supabase
      .from('email_send_stats')
      .select('*')
      .eq('email_log_id', logId)
      .order('recipient')
      .throwOnError(),
    supabase
      .from('email_events')
      .select('id, url, created_at, email_sends!inner(email_log_id, recipient)')
      .eq('type', 'click')
      .eq('email_sends.email_log_id', logId)
      .order('created_at', { ascending: false })
      .throwOnError(),
  ]);

  return {
    log,
    recipients,
    clicks: clicks.map((click) => ({
      id: click.id,
      // The check constraint makes url non-null on every click.
      url: click.url ?? '',
      created_at: click.created_at,
      recipient: click.email_sends.recipient,
    })),
  };
}
