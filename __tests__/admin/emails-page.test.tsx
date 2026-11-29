import { act, screen } from '@testing-library/react';
import { renderWithProviders } from '../test-utils';
import AdminEmailsPage from '@/app/admin/emails/page';
import EmailReportPage from '@/app/admin/emails/[id]/page';

const fetchEmailLogs = jest.fn();
const fetchEmailReport = jest.fn();
jest.mock('@/features/emails', () => ({
  fetchEmailLogs: () => fetchEmailLogs(),
  fetchEmailReport: (id: string) => fetchEmailReport(id),
}));

const log = {
  id: 'log-1',
  subject: 'Autumn Rain',
  kind: 'poem',
  sent_at: '2026-11-29T10:00:00Z',
  status: 'sent',
  recipients: 3,
  opened: 2,
  opens: 5,
  clicked: 1,
  clicks: 1,
};

beforeEach(() => {
  fetchEmailLogs.mockReset();
  fetchEmailReport.mockReset();
});

describe('AdminEmailsPage', () => {
  it('lists send-outs with opens and clicks, linking to each report', async () => {
    fetchEmailLogs.mockResolvedValue([log]);
    renderWithProviders(<AdminEmailsPage />);

    expect(await screen.findByText('Autumn Rain')).toBeInTheDocument();
    expect(screen.getByText('New poem')).toBeInTheDocument();
    expect(screen.getByText('2 (5 opens)')).toBeInTheDocument();
    expect(screen.getByText('1 (1 clicks)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/admin/emails/log-1');
  });

  it('says so when emails fail to load', async () => {
    fetchEmailLogs.mockRejectedValue(new Error('connection lost'));
    renderWithProviders(<AdminEmailsPage />);
    expect(await screen.findByText('Failed to load emails')).toBeInTheDocument();
  });

  it('says so when nothing is tracked yet', async () => {
    fetchEmailLogs.mockResolvedValue([]);
    renderWithProviders(<AdminEmailsPage />);
    expect(await screen.findByText('No tracked emails yet.')).toBeInTheDocument();
  });
});

describe('EmailReportPage', () => {
  async function renderReport() {
    await act(async () => {
      renderWithProviders(<EmailReportPage params={Promise.resolve({ id: 'log-1' })} />);
    });
  }

  it('shows each recipient and every click', async () => {
    fetchEmailReport.mockResolvedValue({
      log,
      recipients: [
        {
          id: 's1',
          recipient: 'a@x.com',
          opens: 4,
          first_opened_at: '2026-11-29T11:00:00Z',
          last_opened_at: '2026-11-29T12:00:00Z',
          clicks: 1,
        },
        { id: 's2', recipient: 'b@x.com', opens: 0, first_opened_at: null, last_opened_at: null, clicks: 0 },
      ],
      clicks: [{ id: 7, url: 'https://site.test/p', created_at: '2026-11-29T11:30:00Z', recipient: 'a@x.com' }],
    });
    await renderReport();

    expect(await screen.findByRole('heading', { name: 'Autumn Rain' })).toBeInTheDocument();
    expect(fetchEmailReport).toHaveBeenCalledWith('log-1');
    expect(screen.getByText('b@x.com')).toBeInTheDocument();
    expect(screen.getAllByText('Never')).toHaveLength(2);
    expect(screen.getByText('https://site.test/p')).toBeInTheDocument();
  });

  it('says so when the email is missing', async () => {
    fetchEmailReport.mockResolvedValue({ log: null, recipients: [], clicks: [] });
    await renderReport();
    expect(await screen.findByText('Email not found')).toBeInTheDocument();
  });
});
