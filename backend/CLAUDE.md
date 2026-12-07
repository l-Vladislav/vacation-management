# Backend rules

## Request flow

`src/root.yaml` route → `x-inputParser` (session and zod parsing) → `x-handler` → service → repository (TypeORM).

- Handlers get services from `getServices()` in `src/app.ts`: CEF resolves handlers by name, so it cannot inject them.
  A handler only calls services and maps the result to a view (`src/http/views.ts`). No business logic in handlers.
- In an input parser, `authenticate(event)` comes before parsing the body, so 401 wins over 400.
- `authenticate()` checks the session with `getTokens()` from `src/app.ts`, which does not open the database.
- The JWT holds only the user id and role. Anything else about the user is loaded from the database.
- After editing `root.yaml`, run `npm run codegen`. Never edit `src/generated/`.
- `src/index.ts` is ours (from the CEF template): awaits the parser, hides CEF built-in routes except `/doc`,
  maps errors to `{ "error": string }`.
- Scheduled work is a route called by a Lambda direct invoke (`{ path, body }`, CEF maps it to `PUT path`).
  Its parser accepts only `event.version === 'invokeEvent'`, so HTTP gets 404. Locally `index.ts --local` sends
  the event on start and every minute in place of the EventBridge schedule.
- Emails belong to the notifications feature: `VacationService` calls `NotificationService`, which sends through a
  `Mailer`. Validators hear about new requests, requesters about decisions (manual or automatic).
  Locally `consoleMailer` prints the mails to the backend console. A failed notification (the validator lookup or a mail) is logged, never thrown: the action is already saved.
- CEF quirks: the body is a raw string (`readJson`), query values are not URL-decoded, the port is `process.argv[3]` (default 8888).

## Services and errors

- Services get repositories and the clock (`today`) through the constructor. `src/app.ts` is the only place that builds them.
- Repository interfaces are small and live next to the service that uses them. Tests use in-memory repositories (`test/`).
- Order of checks in a service method: role (403), input (400), existence (404), ownership (403), state (409).
- Public service methods that can throw are `async`, so errors arrive as rejected promises.
- Code throws `ValidationError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409
  from `src/errors.ts`. `src/http/error-response.ts` turns them into responses. Never build error responses elsewhere.

## Database (PostgreSQL + TypeORM)

- Schema changes only through migrations (`/add-migration`). Never `synchronize: true`.
- Explicit column types in decorators (`@Column('varchar')`, `@Column('date')`), snake_case column names via `name:`.
- Dates are `YYYY-MM-DD` strings everywhere; the `pg` DATE parser is disabled in `src/db/data-source.ts` so no timezone shifts a day.
  "Today" comes from the injected clock, `today()` in `src/services/dates.ts` (`Asia/Jerusalem`).
  The frontend has no clock or working-day rules: `/auth/me` gives it `today` and `earliestStart`.
- Timestamps (`created_at`, `decided_at`) are `timestamptz`.
- Rule 2 is also a database constraint: `vacation_requests_no_overlap` (exclusion on `user_id` and `daterange`, needs `btree_gist`).
  The repository maps its violation to `ConflictError`, because two requests sent at once can both pass the service check.
- Every limit the code checks is also in the database when SQL can express it: CHECK constraints for rules 1 and 5,
  lowercase emails, `varchar(500)` for `reason` and `comment`.
- Roles, statuses and departments are tables referenced by foreign keys. Role and status ids are fixed
  (`roles` in `src/entities/role.ts`, `statuses` in `src/entities/status.ts`) and inserted by the initial migration.
- Deleting a user with requests, decisions or substitutions is refused (`RESTRICT`): the vacation history stays.
- Constraint names follow PostgreSQL: `<table>_pkey`, `<table>_<column>_key`, `<table>_<column>_fkey`, and
  `<table>_<rule>` for CHECK and EXCLUDE. Set them in the entity (`primaryKeyConstraintName`, `@Unique`,
  `foreignKeyConstraintName`), never leave TypeORM's hashed names.
- A decision sets `decided_by_id` (null for the automatic rejection) and `decided_at`;
  `vacation_requests_decision_recorded` checks them against the status.
- A pending request changes only through `updatePending()`: `UPDATE ... WHERE status_id = pending`. Zero rows updated
  means someone else changed it first, and the service answers 409.
- `npm run test:db` runs `test/db/` on the dev database: own users, dates in 2099, cleaned up afterwards.
- `npm run db:seed` truncates with `RESTART IDENTITY` so demo user ids stay stable.
