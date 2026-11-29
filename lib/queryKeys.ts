import type { PoemCollection } from './supabase/types';
import type { InvalidateQueryFilters, QueryClient, QueryKey } from '@tanstack/react-query';

/* Every React Query key, declared once. Readers and invalidators import from
   here; an inline key array is a second declaration of the same fact. */
export const queryKeys = {
  admin: {
    activity: () => ['admin', 'activity'] as const,
    inboxMarks: () => ['admin', 'inbox-marks'] as const,
    comments: () => ['admin', 'comments'] as const,
    /** No filter: the prefix, which invalidates every filtered list. */
    poems: (filter?: { collection: PoemCollection; status: string | null }) =>
      filter === undefined
        ? (['admin', 'poems'] as const)
        : (['admin', 'poems', filter.collection, filter.status] as const),
    poem: (id: string) => ['admin', 'poems', 'byId', id] as const,
    publications: () => ['admin', 'publications'] as const,
    /** No filter: the prefix, which invalidates every filtered list. */
    subscribers: (filter?: string) =>
      filter === undefined
        ? (['admin', 'subscribers'] as const)
        : (['admin', 'subscribers', filter] as const),
    sendData: () => ['admin', 'send-data'] as const,
    emails: () => ['admin', 'emails'] as const,
    email: (id: string) => ['admin', 'emails', id] as const,
    stats: () => ['admin', 'stats'] as const,
  },
  poem: {
    like: (slug: string) => ['poems', slug, 'like'] as const,
    comments: (slug: string) => ['poems', slug, 'comments'] as const,
    reactions: (slug: string) => ['poems', slug, 'reactions'] as const,
    search: (collection: PoemCollection, query: string) => ['poems', 'search', collection, query] as const,
  },
  subscriber: {
    /** Keyed by the emailed token: it is the only identity the page has. */
    preference: (token: string) => ['subscriber', 'preference', token] as const,
  },
  emoji: {
    catalogue: () => ['emoji', 'catalogue'] as const,
  },
  push: {
    subscription: () => ['push', 'subscription'] as const,
  },
} as const;

/* The admin reads each kind of write makes stale, declared once. Views
   overlap (the dashboard counts what the lists show), so a new view that
   shows poems, subscribers or comments is added here, not at each call site. */
export const staleAfterWrite = {
  poems: () => [
    queryKeys.admin.poems(),
    queryKeys.admin.stats(),
    queryKeys.admin.sendData(),
    // The inbox shows poem titles.
    queryKeys.admin.activity(),
  ],
  subscribers: () => [
    queryKeys.admin.subscribers(),
    queryKeys.admin.stats(),
    queryKeys.admin.sendData(),
  ],
  publications: () => [queryKeys.admin.publications()],
  comments: () => [
    queryKeys.admin.comments(),
    queryKeys.admin.stats(),
    queryKeys.admin.activity(),
  ],
};

/** Marks every key stale; mounted queries refetch unless `refetchType` says otherwise. */
export function invalidateKeys(
  queryClient: QueryClient,
  keys: readonly QueryKey[],
  filters: Omit<InvalidateQueryFilters, 'queryKey'> = {}
) {
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ ...filters, queryKey })));
}
