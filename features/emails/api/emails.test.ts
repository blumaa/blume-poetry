import { queryMock, type QueryMock, type QueryResult } from '@/__tests__/supabaseMock';
import { fetchEmailLogs, fetchEmailReport } from './emails';

let queries: Array<{ table: string; query: QueryMock }> = [];
const pending: QueryResult[] = [];

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (table: string) => {
      const query = queryMock(pending.shift() ?? {});
      queries.push({ table, query });
      return query;
    },
  }),
}));

beforeEach(() => {
  queries = [];
  pending.length = 0;
});

const dbError = { message: 'connection lost' };

describe('fetchEmailLogs', () => {
  it('reads the stats view, newest first', async () => {
    pending.push({ data: [{ id: 'log-1' }] });
    await expect(fetchEmailLogs()).resolves.toEqual([{ id: 'log-1' }]);
    expect(queries[0].table).toBe('email_log_stats');
    expect(queries[0].query.argsOf('order')).toEqual([['sent_at', { ascending: false }]]);
  });

  it('throws on a database error', async () => {
    pending.push({ error: dbError });
    await expect(fetchEmailLogs()).rejects.toThrow('connection lost');
  });
});

describe('fetchEmailReport', () => {
  it('returns the log, its recipients, and its clicks with recipient', async () => {
    pending.push(
      { data: { id: 'log-1', subject: 'Hi' } },
      { data: [{ id: 'send-1', recipient: 'a@x.com', opens: 2 }] },
      {
        data: [
          {
            id: 7,
            url: 'https://site.test/p',
            created_at: '2026-11-29T10:00:00Z',
            email_sends: { email_log_id: 'log-1', recipient: 'a@x.com' },
          },
        ],
      }
    );

    await expect(fetchEmailReport('log-1')).resolves.toEqual({
      log: { id: 'log-1', subject: 'Hi' },
      recipients: [{ id: 'send-1', recipient: 'a@x.com', opens: 2 }],
      clicks: [{ id: 7, url: 'https://site.test/p', created_at: '2026-11-29T10:00:00Z', recipient: 'a@x.com' }],
    });
    expect(queries.map((q) => q.table)).toEqual(['email_log_stats', 'email_send_stats', 'email_events']);
    expect(queries[1].query.argsOf('eq')).toEqual([['email_log_id', 'log-1']]);
    expect(queries[2].query.argsOf('eq')).toEqual([
      ['type', 'click'],
      ['email_sends.email_log_id', 'log-1'],
    ]);
  });

  it('throws on a database error', async () => {
    pending.push({ error: dbError }, { data: [] }, { data: [] });
    await expect(fetchEmailReport('log-1')).rejects.toThrow('connection lost');
  });
});
