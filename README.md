# Vacation Management App

A web app to manage vacation requests. Requesters submit requests and follow their status.
Validators approve or reject them. Both roles see a team vacation calendar.

## Requirements

- Node.js 22.18+ or 24.12+
- PostgreSQL 14 or newer, running locally (no Docker)

## Run it

Create the database:

```sh
createdb -U postgres vacations_dev
```

Backend:

```sh
cd backend
npm ci
cp .env.example .env      # adjust DATABASE_URL; set JWT_SECRET, for example: openssl rand -hex 32
npm run db:migrate
npm run db:seed           # resets the demo users and requests
npm run dev               # http://localhost:8888, API docs at http://localhost:8888/doc
```

Frontend, in a second terminal:

```sh
cd frontend
npm ci
npm run dev               # http://localhost:5173, proxies /api to the backend
```

## Demo users

Password for all: `password`.

| Email | Role | Department |
|---|---|---|
| alice@example.com, ben@example.com, eli@example.com | Requester | Development |
| dana@example.com, noa@example.com, omer@example.com | Requester | Support |
| victor@example.com | Validator | Management |

## Tests

```sh
cd backend
npm test
cd ../frontend
npm run test:unit -- --run
```

`npm test` needs no database. `npm run test:db` (in `backend/`) checks what the in-memory tests cannot,
the overlap constraint and the fixed role and status rows, on the migrated dev database.
It uses its own data dated in 2099 and deletes it afterwards.

## How AI was used

The project was built with Claude Code. Its rules live in `CLAUDE.md` (root and per folder), and `.claude/`
holds the hooks (format and lint each edited file, run tests and type checks before a turn ends)
and the reviewer agent that runs before each commit.
