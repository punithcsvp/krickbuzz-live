
const SPORT_SCORE_API = 'https://sportscore.com/api/v1';

export async function getLiveCricketMatches() {
  const response = await fetch(
    `${SPORT_SCORE_API}/cricket/live/`,
    {
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    },
  );

  if (!response.ok) {
    throw new Error(`SportScore API error: ${response.status}`);
  }

  const result = await response.json();

  return result;
}

export async function getCricketMatchDetails(slug: string) {
  const response = await fetch(
    `${SPORT_SCORE_API}/match/?sport=cricket&slug=${encodeURIComponent(slug)}`,
    {
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    },
  );

  if (!response.ok) {
    throw new Error(`SportScore match details error: ${response.status}`);
  }

  const result = await response.json();

  // Temporary diagnostic log to inspect the real match data.
  console.log(
    'SPORTSCORE MATCH DETAILS:',
    JSON.stringify(result, null, 2),
  );

  return result;
}
