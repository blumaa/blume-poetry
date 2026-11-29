'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchEmailLogs, type EmailLogStats } from '@/features/emails';
import { Badge, ButtonLink, DataTable } from '@/components/mds';
import { formatDateTime } from '@/lib/date';
import { queryKeys } from '@/lib/queryKeys';
import { KIND_LABELS } from './kindLabels';
import styles from './page.module.css';

export default function AdminEmailsPage() {
  const { data: logs = [], isPending, isError } = useQuery({
    queryKey: queryKeys.admin.emails(),
    queryFn: fetchEmailLogs,
  });

  return (
    <div>
      <h1 className={styles.title}>Emails</h1>

      {isPending ? (
        <div className={styles.stateMessage}>Loading emails...</div>
      ) : isError ? (
        <div className={styles.emptyState}>Failed to load emails</div>
      ) : logs.length === 0 ? (
        <div className={styles.emptyState}>No tracked emails yet.</div>
      ) : (
        <>
          <DataTable
            label="Emails"
            columns={[
              {
                key: 'subject',
                header: 'Subject',
                cell: (log: EmailLogStats) => <span className={styles.subject}>{log.subject}</span>,
              },
              {
                key: 'kind',
                header: 'Kind',
                cell: (log: EmailLogStats) => log.kind && <Badge tone="neutral">{KIND_LABELS[log.kind]}</Badge>,
              },
              {
                key: 'sent',
                header: 'Sent',
                cell: (log: EmailLogStats) => log.sent_at && formatDateTime(log.sent_at),
              },
              { key: 'recipients', header: 'Recipients', cell: (log: EmailLogStats) => log.recipients },
              {
                key: 'opened',
                header: 'Opened',
                cell: (log: EmailLogStats) => `${log.opened} (${log.opens} opens)`,
              },
              {
                key: 'clicked',
                header: 'Clicked',
                cell: (log: EmailLogStats) => `${log.clicked} (${log.clicks} clicks)`,
              },
            ]}
            rows={logs}
            rowKey={(log) => log.id ?? ''}
            rowLabel={(log) => log.subject ?? ''}
            actionsHeader="Details"
            rowActions={(log) => (
              <ButtonLink href={`/admin/emails/${log.id}`} size="sm" variant="secondary">
                View
              </ButtonLink>
            )}
          />
          <p className={styles.note}>
            Opens are approximate: Apple Mail loads images for privacy, which counts as an open;
            Gmail caches images, which hides repeat opens. Link scanners can count as clicks.
          </p>
        </>
      )}
    </div>
  );
}
