# Frontend rules

- `<script setup lang="ts">` and the Composition API only.
- Pinia setup stores (`defineStore('x', () => { ... })`). Only shared state goes to a store: the logged-in user (`auth`).
- All HTTP goes through the Axios instance in `src/api/client.ts`. The 401 interceptor is registered in `src/main.ts`,
  because it needs the router and the store and `client.ts` must not import them (import cycle).
- Show API errors with `errorMessage(error)` from `client.ts`; the backend always answers `{ "error": string }`.
- Routes declare `meta.role` or `meta.public`; one global guard in `src/router/index.ts` checks login and role.
- Buttons that send a request are disabled while it runs.
- shadcn-vue components in `src/components/ui/` stay as generated. Style with Tailwind classes; custom CSS only when classes can't do it.
