import { QueryClient, dehydrateQuery, hydrate } from '@tanstack/query-core';
import { QueryClient as ReactQueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

describe('TanStack Query compatibility', () => {
  it('uses the same QueryClient in React Query and Query Core', () => {
    expect(ReactQueryClient).toBe(QueryClient);
  });

  it('supports the per-query dehydration used by the router SSR integration', async () => {
    const server = new QueryClient();
    const browser = new QueryClient();
    const queryKey = ['compatibility-check'];
    try {
      await server.fetchQuery({ queryKey, queryFn: async () => ({ score: 42 }) });
      const query = server.getQueryCache().find({ queryKey });
      expect(query).toBeDefined();
      if (!query) throw new Error('Expected the server query to be cached');
      hydrate(browser, { queries: [dehydrateQuery(query)] });
      expect(browser.getQueryData(queryKey)).toEqual({ score: 42 });
    } finally {
      server.clear();
      browser.clear();
    }
  });
});