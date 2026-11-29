'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchEmailReport, type EmailClick, type EmailSendStats } from '@/features/emails';
import { DataTable } from '@/components/mds';
import { formatDateTime } from '@/lib/date';
import { queryKeys } from '@/lib/queryKeys';
import { KIND_LABELS } from '../kindLabels';
import styles from './page.module.css';

interface EmailReportPageProps {
  params: Promise<{ id: string }>;
}

const when = (at: string | null) => (at ? formatDateTime(at) : 'Never');

export default function EmailReportPage({ params }: EmailReportPageProps) {
  const { id } = use(params);

  const { data: report, isPending, error } = useQuery({
    queryKey: queryKeys.admin.email(id),
    queryFn: () => fetchEmailReport(id),
  });

  if (isPending) return <div className={styles.stateMessage}>Loading email...</div>;
  if (error) return <div className={styles.errorText}>Error: {error.message}</div>;
  if (!report.log) return <div className={styles.stateMessage}>Email not found</div>;

  const { log, recipients, clicks } = report;

  return (
    <div>
      <h1 className={styles.title}>{log.subject}</h1>
      <p className={styles.meta}>
        {log.kind && KIND_LABELS[log.kind]} · {log.sent_at && formatDateTime(log.sent_at)} ·{' '}
        {log.opened} of {log.recipients} opened · {log.clicked} clicked
      </p>

      <h2 className={styles.heading}>Recipients</h2>
      <DataTable
        label="Recipients"
        columns={[
          { key: 'recipient', header: 'Email', cell: (send: EmailSendStats) => send.recipient },
          { key: 'opens', header: 'Opens', cell: (send: EmailSendStats) => send.opens },
          { key: 'first', header: 'First opened', cell: (send: EmailSendStats) => when(send.first_opened_at) },
          { key: 'last', header: 'Last opened', cell: (send: EmailSendStats) => when(send.last_opened_at) },
          { key: 'clicks', header: 'Clicks', cell: (send: EmailSendStats) => send.clicks },
        ]}
        rows={recipients}
        rowKey={(send) => send.id ?? ''}
        rowLabel={(send) => send.recipient ?? ''}
      />

      <h2 className={styles.heading}>Clicks</h2>
      {clicks.length === 0 ? (
        <p className={styles.stateMessage}>No clicks yet.</p>
      ) : (
        <DataTable
          label="Clicks"
          columns={[
            { key: 'recipient', header: 'Email', cell: (click: EmailClick) => click.recipient },
            { key: 'url', header: 'Link', cell: (click: EmailClick) => <span className={styles.url}>{click.url}</span> },
            { key: 'at', header: 'When', cell: (click: EmailClick) => formatDateTime(click.created_at) },
          ]}
          rows={clicks}
          rowKey={(click) => String(click.id)}
          rowLabel={(click) => `${click.recipient} ${click.url}`}
        />
      )}
    </div>
  );
}
