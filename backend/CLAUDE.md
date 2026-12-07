# Backend rules

## Request flow

`src/root.yaml` route → `x-inputParser` (parses and checks the input) → `x-handler`.

- After editing `root.yaml`, run `npm run codegen`. Never edit `src/generated/`.
- `src/index.ts` is ours (from the CEF template): awaits the parser, hides CEF built-in routes except `/doc`,
  maps errors to `{ "error": string }`.
- CEF quirks: the body is a raw string, query values are not URL-decoded, the port is `process.argv[3]` (default 8888).

## Errors

- Code throws `ValidationError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409
  from `src/errors.ts`. `src/http/error-response.ts` turns them into responses. Never build error responses elsewhere.

## Database (PostgreSQL + TypeORM)

- Schema changes only through migrations (`/add-migration`). Never `synchronize: true`.
- Explicit column types in decorators (`@Column('varchar')`, `@Column('date')`), snake_case column names via `name:`.
- Dates are `YYYY-MM-DD` strings everywhere; the `pg` DATE parser is disabled in `src/db/data-source.ts` so no timezone shifts a day.
- Timestamps (`created_at`, `decided_at`) are `timestamptz`.
- Rule 2 is also a database constraint: `vacation_requests_no_overlap` (exclusion on `user_id` and `daterange`, needs `btree_gist`).
- Every limit the code checks is also in the database when SQL can express it: CHECK constraints for rules 1 and 5,
  lowercase emails, `varchar(500)` for `reason` and `comment`.
- Roles, statuses and departments are tables referenced by foreign keys. Role and status ids are fixed
  (`roles` in `src/entities/role.ts`, `statuses` in `src/entities/status.ts`) and inserted by the initial migration.
- Deleting a user with requests or decisions is refused (`RESTRICT`): the vacation history stays.
- Constraint names follow PostgreSQL: `<table>_pkey`, `<table>_<column>_key`, `<table>_<column>_fkey`, and
  `<table>_<rule>` for CHECK and EXCLUDE. Set them in the entity (`primaryKeyConstraintName`, `@Unique`,
  `foreignKeyConstraintName`), never leave TypeORM's hashed names.
- A decision sets `decided_by_id` (null for the automatic rejection) and `decided_at`;
  `vacation_requests_decision_recorded` checks them against the status.
- `npm run db:seed` truncates with `RESTART IDENTITY` so demo user ids stay stable.
