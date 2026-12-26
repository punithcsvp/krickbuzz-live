# Portable /ws contract gateway

The hosted match centre uses Lovable Cloud Realtime, with a refetch on reconnection. A standard `/ws` URL with application ball messages is a different protocol. Run this persistent Node companion to satisfy that exact endpoint contract; it proxies the web app's `/api` paths too.

```sh
bun install
APP_ORIGIN=http://localhost:8080 PORT=9090 node realtime/server.mjs
```

Connect to `ws://localhost:9090/ws?matchId=demo&since=0`. Put a TLS reverse proxy in front for production; route `/ws` upgrades and `/api` requests to this companion. Match IDs are explicit and balls are public, so a connection needs no private token. REST writes still enforce their own Bearer authentication.

Each match has one shared poller, not one per fan. The replay client is registered and buffered before history is read. Historical rows are sorted by sequence, buffered live rows are drained next, and duplicates are discarded by sequence. A reconnect asks for every persisted row after its last sequence. No dropped-ball approximation or timer-generated client balls.

This is **single-instance**. It does not provide Redis pub/sub or a two-instance shared fan-out. At 100,000 clients the first bottlenecks are socket resources, JSON serialization and public API polling/replay volume. Production needs partitioned match hubs, shared pub/sub, dedicated read replicas, replay pagination, backpressure/disconnect handling and measured fan-out latency. The included 50-client local check is not an internet latency SLA.
