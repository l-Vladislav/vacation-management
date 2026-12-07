# CLAUDE.md

TravelFactory take-home: Vacation Management App. Two independent folders, each with its own `package.json`:
`backend/` (Node.js on the Common Event Framework, TypeORM, PostgreSQL) and `frontend/` (Vue 3, Vue Router, Pinia, Axios, shadcn-vue, Tailwind).
Folder rules: `backend/CLAUDE.md`, `frontend/CLAUDE.md`. Procedures: `/add-endpoint`, `/add-migration`, `/add-page`.

## Main rule

Everything super simple. The plainest code that meets the brief. No extra layers, patterns, abstractions or features.
If something is not in the brief or in the 5 chosen features, ask first.

## Hard constraints from the brief

- Stack is fixed: Vue 3 + Vue Router + Pinia + Axios, shadcn-vue + Tailwind, Node.js on the Common Event Framework, PostgreSQL + TypeORM.
- Never use Express, Docker or the Command pattern (no commands, buses, handlers-as-objects or CQRS).
- `/backend` and `/frontend` each have their own `package.json` and start on their own.
- No page except `/login` is reachable without a session. JWT login, roles Requester and Validator.
- Business rules, enforced in the backend: 1. end on or after start; 2. no overlap for the same user; 3. not in the past;
  4. only Pending requests are edited or cancelled, by their owner; 5. a rejection needs a comment; 6. only validators approve or reject.
  Own rules: a request starts at least 3 working days after today (the weekend is Friday and Saturday);
  a request still pending on its start date is rejected automatically with a comment.
- Exactly 5 own features: substitute, coverage risk, calendar department filter, out today and next,
  notifications (the pending count badge and emails on new requests and decisions).
- Calendar data comes from one endpoint filtered by date range. Rejected requests are never shown.

## Commands

| | backend | frontend |
|---|---|---|
| Run | `npm run dev` (:8888, Swagger at `/doc`) | `npm run dev` (:5173, proxies `/api` to :8888) |
| Test | `npm test`, `npm run test:db` (dev database) | `npm run test:unit -- --run` |
| Types | `npm run typecheck` | `npm run type-check` |
| Lint/format | `npm run lint`, `npm run format:check` | `npm run lint`, `npm run format:check` |
| DB | `npm run db:migrate`, `npm run db:seed` | |

Run tests, types and lint in the touched folder before every commit.
Hooks do part of it: `.claude/hooks/after-edit.sh` formats and lints each edited file, `.claude/hooks/before-stop.sh` runs tests and
type checks in touched folders before a turn ends. Before a commit, run the `reviewer` agent (`.claude/agents/reviewer.md`).

## Auth

- `POST /auth/login` sets the JWT in an `HttpOnly; SameSite=Strict` cookie (`Secure` in production). `POST /auth/logout` clears it.
- The frontend never sees the token. It restores the user with `GET /auth/me` on start.

## Tests

Only the necessary ones: one test per business rule, a few HTTP checks (401, 404), the router guard. No tests for trivial code.

## Code style

- Prettier: 2 spaces, no semicolons, single quotes, width 100. Clear names over comments; a comment only for a non-obvious *why*, one line.
- A class only when there is state or a contract (services, repositories). Otherwise plain functions.
- Class state in `#private` fields, `readonly` when it never changes.
- No unused code, no debug logs, no commented-out code.

## Git

- Commit, push, create repos or open PRs only when the owner approves. Approval for one commit doesn't cover the next.
- Never force-push, never merge a PR.
- Messages: `<prefix>: <summary>`, prefix `feat`, `fix`, `chore`, `docs` or `test`. Lowercase imperative, no period,
  72 characters at most. `feat` and `fix` add a body after a blank line: why the change was made, in 1-3 lines.
  `.githooks/commit-msg` checks this. Enable it once per clone: `git config core.hooksPath .githooks`.
- Never commit secrets or `.env` files. Ask before adding a dependency.
