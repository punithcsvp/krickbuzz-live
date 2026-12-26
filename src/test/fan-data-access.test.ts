import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Exercise the deployed access rules with the public key, never an admin key.
const config = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').flatMap(line => {
  const match = line.match(/^(VITE_SUPABASE_URL|VITE_SUPABASE_PUBLISHABLE_KEY)=["']?([^"'\r]+)["']?$/);
  return match ? [[match[1], match[2]]] : [];
}));
async function publicRead(path: string, body?: object) {
  const response = await fetch(`${config['VITE_SUPABASE_URL']}/rest/v1/${path}`, {
    headers: { apikey: config['VITE_SUPABASE_PUBLISHABLE_KEY'] ?? '', 'Content-Type': 'application/json' },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
  });
  expect(response.ok).toBe(true);
  return response.json();
}

describe('Live fan data access', () => {
  it('does not expose the fan directory to signed-out callers', async () => {
    expect(await publicRead('profiles?select=*')).toEqual([]);
  });
  it('does not expose raw chat records to signed-out callers', async () => {
    expect(await publicRead('chat?select=*')).toEqual([]);
  });
  it('keeps public chat bounded and removes account identifiers', async () => {
    const messages = await publicRead('rpc/match_chat', { _match: 'demo' });
    expect(Array.isArray(messages)).toBe(true);
    expect(messages.length).toBeLessThanOrEqual(40);
    // The demo already contains fan messages; ensure the projection is exercised.
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(Object.keys(message).sort()).toEqual(['created_at', 'id', 'match_id', 'name', 'text']);
      expect(message.match_id).toBe('demo');
    }
  });
  it('does not return another match’s messages', async () => {
    expect(await publicRead('rpc/match_chat', { _match: 'nonexistent-security-test-match' })).toEqual([]);
  });
});