---
name: add-endpoint
description: Add or change a backend API endpoint on the Common Event Framework (route in root.yaml, input parser, handler, service method, test). Use when a task needs a new route or a change to a route's input or output.
---

# Add an endpoint

Rules are in `backend/CLAUDE.md`. Work in `backend/`.

1. **Route.** In `src/root.yaml`: `x-handler: handlers/<file>#<name>`, `x-inputParser: handlers/<file>#parse<Name>`,
   a `summary`, the `parameters` or `requestBody`, and every error status the route can return.
   Path params are written `/:id` (CEF syntax). Public routes add `security: []`.
2. **Codegen.** `npm run codegen`.
3. **Input.** A zod schema in `src/http/schemas.ts`. The parser calls `authenticate(event)` first,
   then `readJson` or `readId`.
4. **Service.** The rule goes into a service method, checks in the order given in `backend/CLAUDE.md`.
   New data access: add the method to the repository interface next to the service, to `src/repositories/`
   and to the in-memory repository in `test/`.
5. **Handler.** Get the service with `await getServices()`, call it, map the result with a view from `src/http/views.ts`.
   Return `new Response(201, ...)` only when the status is not 200. If the field also appears in another view,
   decide on purpose where it shows and for which role.
6. **Test.** A business rule: one test in `test/vacation-service.test.ts`. A new HTTP or auth behavior: `test/http.test.ts`.
   No tests for plain reads.
7. **Frontend type.** Update `frontend/src/api/types.ts`. A field the backend always sends is required (`T | null`, not `T?`).
8. **Check.** `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`. The route shows at `http://localhost:8888/doc`.
