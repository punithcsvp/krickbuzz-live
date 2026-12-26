# Krikbuzz Live

Mobile-first live cricket match centre built with React, TanStack Start, Tailwind, Lovable Cloud PostgreSQL/Auth/Realtime, and the Lovable AI Gateway. This source archive includes the complete web app, SQL schema/migrations, unit tests, a portable WebSocket contract gateway and a 50-client contract check. Dependencies and generated build output are intentionally not included.

## Start the web app

Install Bun, then run:

```sh
bun install
bun run dev --host 0.0.0.0 --port 8080
bun run test --maxWorkers=2
```

The included `.env` contains **public browser connection configuration only**. Hosting injects private server credentials. For independent deployment, provision your own PostgreSQL/Auth/Realtime-compatible service and supply server environment values through the deployment's secret manager, never through source. `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `LOVABLE_API_KEY` are required by the generated server clients and Gateway. Lovable Cloud's service key and database password are not downloadable; the project runs using its managed bindings. Gateway access outside Lovable must be authorized by the workspace. No private credentials are included in the ZIP.

## Database setup

The applied, ordered SQL is under `drizzle/migrations`. `db/schema.sql` is a readable initial schema source; **do not apply both it and migration 0000**. Migrations enforce RLS and grants, profile creation, separate fan/admin roles, unique predictions, per-over locking, scoring and chat limiting. The main project has a SQL-only `krikbuzz-demo-ball` job every **3 seconds** (28,800 executions/day). That schedule is live configuration, not an application page timer. For a separate deployment, enable pg_cron with migration 0001 and create the same schedule with `SELECT cron.schedule('krikbuzz-demo-ball','3 seconds', $$SELECT public.simulate_ball('demo');$$);`.

The simulator persists every ball before Realtime notification. Match-row locking serializes sequence allocation and prediction placement. Legal deliveries advance overs; wides do not. Runs, wickets, legal-ball count, prediction settlement and the delivery are committed atomically. The demo loops by increasing its innings ID; match ID stays `demo` and ball sequence never resets. India always bats in this synthetic fixture; it is not an authentic two-team contest.

## Accounts and roles

Email/password signup is enabled. Email confirmation stays on; signup returns `token: null` and `confirmationRequired: true` until confirmed. This is a deliberate security setting: the original immediate-token signup contract is **not** satisfied before email confirmation. Login returns a Bearer token and user. Names are public; email addresses and tokens are not exposed in match tables. The trigger creates a fan profile and a protected fan role. Admin assignment is a trusted data-owner operation in `user_roles`, never a signup metadata field. No seeded admin password exists.

## API contract

- `GET /api/health` → `{status: 'ok'}`
- `POST /api/auth/signup` `{email,password,name}` → `{token,user,confirmationRequired}`
- `POST /api/auth/login` `{email,password}` → `{token,user}`
- `GET /api/matches` → `{matches: [...]}`
- `GET /api/matches/demo` → match snapshot, recent balls, innings balls, chat and leaderboard
- `GET /api/matches/:id/balls?since=seq` → every subsequent ball, ordered; `over` aliases `over_no`
- `POST /api/matches/:id/predictions` `{innings,over,bucket}` (zero-based over; bucket `0-5`, `6-10`, `11+`)
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{text}`
- `POST /api/matches/:id/ask` `{question}` → `{answer}`
- `POST /api/matches/:id/simulate` (admin only)

All writes validate Bearer users on the server. Predictions target the next unstarted over and lock on its first delivery, including a wide. Unique constraints prohibit double picks. Correct bucket = 10 points; adjacent = 3; opposite ends = 0. Leaderboard sums persisted settlements. Chat runs AI moderation before insertion, returns 422 on blocked content, limits text to 300 characters, and transactionally limits five messages per ten seconds per fan across matches.

## Realtime and exact `/ws`

The hosted UI uses **Lovable Cloud Realtime**, not a raw `/ws` endpoint. It refreshes the current score, commentary, chat and leaderboard after events and reconnects; a three-second polling fallback is also present. It displays 80 recent balls and the current innings, not an unbounded history. The HTTP replay endpoint returns every missed ball in order.

For the evaluator's exact native WebSocket protocol, run the separate persistent Node companion:

```sh
APP_ORIGIN=http://localhost:8080 PORT=9090 node realtime/server.mjs
CONTRACT_ORIGIN=http://localhost:9090 node scripts/contract-check.mjs
```

Point contract tests at the companion origin. It proxies `/api` and handles `/ws?matchId=demo&since=N`. In production it needs a separate host and a TLS reverse proxy, and `/ws` must be routed there. **The Lovable preview alone does not satisfy the exact `/ws` contract.** See `realtime/README.md` for replay ordering, fan-out, scale and known limitations. There is no Redis two-instance implementation or 100,000-fan capacity claim.

## AI and truthfulness

Ask the match uses an LLM only to select a fact key. The answer is rendered from stored current-innings facts; the model cannot write the final numeric answer. Unknown questions receive a fixed refusal. Every delivery immediately has deterministic, factual commentary, so AI never delays scores. Moderation uses the same server-only Gateway model (`openai/gpt-6.1-sol`).

**Continuous AI commentary is disabled by default**, because the endless match could generate 28,800 requests/day. A bounded persistent commentary queue is included. Only an admin may enable it via `POST /api/matches/demo/commentary-settings` `{enabled:true}`. The optional worker runs one item per invocation, holds a database lease, skips completed items, and pauses durably after any provider failure (including credit/policy refusals). Run `APP_ORIGIN=... ADMIN_ACCESS_TOKEN=... node realtime/commentary-worker.mjs` on a persistent external host. Use a verified admin's short-lived token from a secure environment; do not embed it. Enabling the setting does not host the worker automatically. `/commentary` is admin-only and never invoked by a public page view. No automatic resume or hidden retry storm.

## Verification and remaining gaps

Unit tests cover legal-ball overs/run rate, bucket boundaries, scoring and ordered deduplication. Browser checks cover desktop/mobile layout, live score advancement, tabs, sign-in/signup screen, pause/reconnect, a stored fan prediction, AI-approved chat, grounded top scorer and refusal of unavailable facts. Contract checks exercise the separately running gateway; they do not prove public internet latency. Email delivery and confirmation-link completion require your real mailbox and were not end-to-end tested. Continuous commentary, Redis scaling, PWA offline caching, voice Q&A and innings highlights are not activated. Wicket notifications require browser permission and are browser-dependent.
