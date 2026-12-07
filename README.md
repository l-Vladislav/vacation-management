# Vacation Management App

A web app to manage vacation requests. Requesters submit requests and follow their status.
Validators approve or reject them. Both roles see a team vacation calendar.

## Requirements

- Node.js 22.18+ or 24.12+
- PostgreSQL 14 or newer, running locally (no Docker)

## Run it

Create the database:

```sh
createdb -U postgres vacations_dev   # asks for the postgres user's password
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

## My 5 features

### 1. Substitute

**What.** A requester can name a colleague from the same department who covers for them.
The backend refuses a substitute from another department, or one who has a pending or approved vacation on the same dates.
**Why.** A validator approves more easily when they know who covers the work.
**Try it.** Log in as alice@example.com. Ask for a vacation 6 to 7 days from today and choose Eli Katz as substitute:
the form answers "Eli Katz is on vacation on these dates" (Ben Levi is away then too).
Move the dates to 10 to 11 days from today and the request with Eli Katz is saved.

### 2. Department coverage risk

**What.** For each pending request the validator sees "Department: 2 of 3 off". The request is marked "at risk"
when more than half of the department is off on the busiest day, or the substitute is off.
The requester sees the same note in the form before submitting.
**Why.** The real question behind an approval is whether the team can still work.
**Try it.** Log in as victor@example.com. On the review page, Ben's request is at risk because Eli is off on two of the same days.
Dana's request is not.

### 3. Calendar department filter

**What.** A department selector on the team calendar. It also filters the "Out today" and "Coming up" cards.
**Why.** With more than a few people, the calendar becomes hard to read. A manager mostly cares about their own team.
**Try it.** Open the calendar and choose Support.

### 4. Out today and next

**What.** Two cards on top of the calendar. "Out today" lists who is away now, with "day 3 of 5" and a progress bar.
"Coming up" lists the next 3 approved vacations with "starts in N days".
**Why.** It answers the daily question "who is missing today" without reading the grid.
**Try it.** Open the calendar. Alice is out today, Eli and Noa are next.

### 5. Notifications

**What.** Validators see the number of pending requests as a badge in the navigation.
When a request is submitted, every validator gets an email. When it is approved or rejected, by hand or automatically,
the requester gets an email. Emails are written to the backend console (see Known limitations).
A failed email never fails the action itself.
**Why.** Requests should not wait because nobody noticed them.
**Try it.** Log in as victor@example.com: the badge shows 2. Submit a request as alice@example.com
and watch the backend console for "Mail to victor@example.com". Approve it as Victor: a mail to Alice appears and the badge goes down.

## Assumptions

- A request starts at least 3 working days after today. The weekend is Friday and Saturday.
  This leaves the validator time to decide and the team time to plan.
- A request still pending on its start date cannot be approved anymore. A scheduled job rejects it with the comment
  "No decision before the start date". Omer's seeded request shows the result.
  Without it, a request nobody answered would stay pending forever and keep the requester's dates blocked.
- "Today" is the date in the company time zone, Asia/Jerusalem, so the server and the browser agree on it.
- Cancelling keeps the request with the status Cancelled instead of deleting it. Cancelled and rejected requests do not count as overlaps.
- Validators decide; they do not submit requests of their own.

## Technical decisions

- **Common Event Framework.** One Lambda-style handler in `backend/src/index.ts`. Routes are declared in `root.yaml`.
  Each route has an input parser (authentication and input validation) and a handler.
  `npm run dev` runs the same handler on a local dev server. Swagger is served at `/doc`.
- **Layers.** Handlers stay thin. Business rules live in services (`VacationService`, `CoverageService`, `NotificationService`).
  Services get their repositories, mailer and clock through the constructor. So the unit tests use in-memory repositories
  and a fixed date, with no database. Plain classes with methods, no Command pattern.
- **Rules also in the database.** The migration adds a constraint for each rule the data can express:
  an exclusion constraint against overlapping active requests, end date on or after start date,
  a comment on every rejection, and a substitute other than the requester. `npm run test:db` checks them.
- **Auth.** `POST /auth/login` puts the JWT in an `HttpOnly; SameSite=Strict` cookie, so page scripts cannot read it.
  The frontend restores the user with `GET /auth/me`. The router guard sends everyone without a session to `/login`.
  Role checks are done in the services too, not only in the UI.
- **One error format.** Every error is `{ "error": "message" }` with a matching status (400, 401, 403, 404, 409).
  Unexpected errors become a 500 without details.
- **Calendar.** `GET /calendar?from=&to=` returns pending and approved requests that overlap the range, at most 62 days.
  The month and week grids are built by hand with Tailwind. No calendar library.
- **Dates.** Vacation dates are PostgreSQL `date` columns, handled as `YYYY-MM-DD` strings, so time zones cannot shift a day.
- **Coverage risk is computed on read**, so the validator also sees absences booked after the request.
- **Scheduled job.** `/jobs/reject-unanswered` only accepts a Lambda invoke, not an HTTP call.
  In AWS a schedule would invoke it. Locally, `npm run dev` runs it at start and then every minute.
- **Framework findings.** The CEF template calls the input parser without `await`, so an async parser silently returned 500.
  The entry point awaits it. `ts-node` from the template fails on TypeScript 7, so TypeScript 5 is pinned.

## Known limitations

- Emails are printed to the backend console. A real mail service would plug in through the `Mailer` interface.
- No registration, password reset or user management. Users come from the seed.
- Public holidays are not counted, only the Friday-Saturday weekend.
- One company time zone for everyone.

## Git history

Each step was built in its own pull request (#1 to #8), then squash-merged into `main`.
The small commits inside each step are kept in the pull requests.

## How AI was used

The project was built with Claude Code. Its rules live in `CLAUDE.md` (root and per folder), and `.claude/`
holds the hooks (format and lint each edited file, run tests and type checks before a turn ends)
and the reviewer agent that runs before each commit.

**Where I corrected the AI.**

- **Database structure.** The first schema stored the role, status and department as text columns with CHECK lists,
  and saved a JSON snapshot of the coverage risk on each request. I changed it to `roles`, `statuses` and `departments`
  tables with foreign keys, and the risk is now computed on read. Names live in one place, and the risk never goes stale
  when someone else books the same days.
- **Event-driven structure.** The AI treated the Common Event Framework as a plain HTTP server. But CEF is a Lambda layer:
  every input is an event that goes through one handler. I had it build the backend that way. The auto-reject job is
  a Lambda invoke event that a schedule would send, not an HTTP route anyone can call. Locally, `npm run dev`
  sends the same event on a timer.

## Time spent

About 4 hours 40 minutes in total, on 2026-12-07. Times are taken from the commit and pull request history.

| Step | When | Time |
|---|---|---|
| Setup: project rules, tooling, backend scaffold on CEF, CI | 14:10 - 14:35 | 25 min |
| Database schema, migration and demo seed (#1) | 14:35 - 15:31 | 55 min |
| Authentication: JWT cookie, login page, route guard (#2) | 15:31 - 16:35 | 65 min |
| Requester: form and my requests (#3) | 16:35 - 17:01 | 25 min |
| Validator: review, filters, pagination, decisions (#4) | 17:01 - 17:19 | 20 min |
| Team calendar, month and week views (#5) | 17:19 - 17:37 | 20 min |
| Features 1 and 2: substitute, coverage risk (#6) | 17:37 - 17:53 | 15 min |
| Features 3 and 4: department filter, out today and next (#7) | 17:53 - 18:05 | 10 min |
| Feature 5 and the auto-reject rule (#8) | 18:05 - 18:22 | 15 min |
| README, clean clone check, review against the brief | 18:22 - 18:50 | 30 min |

Authentication took the longest because every other part depends on it. No page works without a session,
the token must stay out of reach of page scripts (HttpOnly cookie), and roles are checked in the backend services,
not only in the UI. I wanted this part right before building on it.

Before the start I read the Common Event Framework documentation. That time is not counted here.
