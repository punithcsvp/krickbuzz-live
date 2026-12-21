# Krikbuzz Live

Initial application scaffold for the live cricket match centre.

## Stack
- Backend: Java 21, Spring Boot 3.5, Maven
- Frontend: React + Vite
- Database: PostgreSQL
- Planned realtime layer: Spring WebSocket + Redis Pub/Sub

## Prerequisites
- JDK 21
- Node.js 20+
- PostgreSQL 16+

## 1. Create the database

```sql
CREATE DATABASE krikbuzz;
```

## 2. Start the backend (Windows CMD)

```bat
cd backend
mvnw.cmd spring-boot:run
```

If the Maven wrapper is not present in your environment, use `mvn spring-boot:run` after installing Maven.

Backend: http://localhost:8080
Health check: http://localhost:8080/api/health

## 3. Start the frontend (new CMD window)

```bat
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Configuration
Set these environment variables before starting the backend, or edit
`backend/src/main/resources/application.yml` for local development:

- `DB_URL` (default `jdbc:postgresql://localhost:5432/krikbuzz`)
- `DB_USERNAME` (default `postgres`)
- `DB_PASSWORD` (default `postgres`)

## Current milestone
This scaffold establishes the backend/frontend boundary and a health endpoint.
Next milestone: PostgreSQL entities, secure signup/login with BCrypt + JWT, and server-enforced FAN/ADMIN roles.
