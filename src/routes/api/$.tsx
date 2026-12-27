import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/$')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        console.log('[API ROUTE HIT]', request.method, request.url);

        const { api } = await import('../../lib/match.server');

        console.log('[API IMPORT SUCCESS]');

        return api(request);
      },

      POST: async ({ request }) => {
  const { api } = await import('../../lib/match.server');

  const response = await api(request);

  console.log(
    '[COMMENTARY API RESPONSE]',
    response.status,
    await response.clone().text(),
  );

  return response;
},
    },
  },
});