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
