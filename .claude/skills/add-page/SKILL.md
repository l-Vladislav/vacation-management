---
name: add-page
description: Add or change a frontend page, dialog or component that loads or sends data (route, useLoader, states, actions). Use when a task adds a view, a data block on a page, a dialog with an action, or a new API call in the UI.
---

# Add a page or data component

Rules are in `frontend/CLAUDE.md`. Work in `frontend/`.

1. **Route.** A page goes to `src/router/index.ts` with `meta.role` or `meta.public`. Add the link in `App.vue` if it needs one.
2. **Types.** Response types in `src/api/types.ts`, field by field as the backend view sends them.
3. **Load.** `useLoader(async (signal) => (await api.get<T>(url, { signal })).data)`.
4. **States.** Loading, error and empty for every block that loads data, components included.
5. **Actions.** A button that sends a request is disabled while it runs. On success, reload what changed.
6. **Check.** `npm run test:unit -- --run`, `npm run type-check`, `npm run lint`, `npm run format:check`.
   Open the page: no console warnings.
