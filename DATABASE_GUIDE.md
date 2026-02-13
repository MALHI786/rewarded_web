# Database Setup & Access Guide

This document explains how to set up a local PostgreSQL instance for development, run Prisma migrations and seeds, plus recommended production considerations.

**Quick summary:** local dev uses Docker Compose defined in [docker-compose.yml](docker-compose.yml). The app reads the connection from `backend/.env` (`DATABASE_URL`).

**Default local connection (from `backend/.env.example`):**

```
DATABASE_URL="postgresql://postgres:password@localhost:5432/rewards_platform?schema=public"
```

## 1) Local development (recommended)

- 1. Copy example env into backend:

   ```bash
   cd backend
   cp .env.example .env
   # Edit backend/.env if you need different credentials
   ```

- 2. Start local services (Postgres + Redis):

   ```bash
   # from repository root
   docker-compose up -d
   ```

- 3. Install backend dependencies and generate Prisma client:

   ```bash
   cd backend
   npm install
   npx prisma generate
   ```

- 4. Apply migrations and seed test data (development):

   ```bash
   # applies migrations and updates local database
   npx prisma migrate dev

   # run seed script(s) if you want sample data (example in prisma/seed-ad-networks.ts)
   npx ts-node prisma/seed-ad-networks.ts
   ```

   Notes:
   - Use `npx prisma migrate dev` when developing locally (it will create migration history and update your DB).
   - For CI or production, prefer `npx prisma migrate deploy` instead.

- 5. Open Prisma Studio (visual DB browser):

   ```bash
   npx prisma studio
   # opens at http://localhost:5555
   ```

## 2) Accessing DB with tools

- psql (CLI):

```bash
psql -h localhost -p 5432 -U postgres -d rewards_platform
```

- GUI: use DBeaver or pgAdmin with the same connection details in `backend/.env`.

## 3) Production checklist / notes

- Use a managed Postgres (e.g., RDS, Cloud SQL, Supabase, Neon) or a production-ready instance. Do NOT reuse local `password` credentials.

- Set `DATABASE_URL` to a secure connection string (store in secret manager or environment variables, not git).

Example production connection string (Postgres without forcing schema):

```
DATABASE_URL="postgresql://<db_user>:<strong_password>@<db_host>:5432/<db_name>?schema=public&sslmode=require"
```

- Apply migrations in production with:

```bash
cd backend
npx prisma migrate deploy
```

- Recommended production settings:
   - Use connection pooling (PgBouncer or the database provider's pooling).
   - Set a small `POOL_MAX` and tune depending on your environment.
   - Use SSL/TLS for connections when supported (`sslmode=require`).
   - Rotate DB credentials and store secrets in a vault.

## 4) Running seeds

- Seed scripts are in `backend/prisma` (e.g., `seed-ad-networks.ts`). Run them with `npx ts-node prisma/seed-ad-networks.ts` after `prisma generate`.

## 5) Troubleshooting

- If Prisma cannot connect:
   - Confirm the DB container is running: `docker ps` and check `rewards_platform_db`.
   - Confirm `backend/.env` contains the correct `DATABASE_URL`.
   - Check logs: `docker logs rewards_platform_db` and `npx prisma migrate status`.

- Table not found / missing migrations:
   - Run `npx prisma migrate dev` to apply migrations in development or `npx prisma migrate deploy` for production.

## 6) Recommended quick commands

From repository root (one-liners):

```bash
# start local DB services
docker-compose up -d

# install and prepare backend
cd backend && npm install && npx prisma generate

# apply migrations (dev)
npx prisma migrate dev

# seed example data
npx ts-node prisma/seed-ad-networks.ts

# open the visual DB browser
npx prisma studio
```

## 7) Where to edit credentials

- Edit `backend/.env` (copy from `backend/.env.example`) for local development.
- The repository `.gitignore` excludes `.env` to avoid leaking secrets.

---

If you want, I can now:
- add a short example `backend/README.md` snippet with these commands, and
- commit & push the repo to the GitHub repository you provided.

