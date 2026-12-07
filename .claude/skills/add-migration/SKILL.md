---
name: add-migration
description: Change the PostgreSQL schema through a TypeORM migration (entity change, generate, review SQL, run, update seed). Use whenever an entity in backend/src/entities changes or a table, column, index or constraint is added or removed.
---

# Add a migration

Read the database section of `backend/CLAUDE.md` first. Work in `backend/`. PostgreSQL must be running and `.env` must have `DATABASE_URL`.

1. **Entity.** Change the class in `src/entities/`. Explicit column type in every decorator, snake_case `name:` for
   multi-word columns, `nullable: true` and a `| null` type for optional columns, `date` columns typed as `string`.
   A limit the code checks goes into the database too when SQL can express it (`@Check`, `@Exclusion`).
2. **Make sure the database is current:** `npm run db:migrate`.
3. **Generate:** `npm run db:migration:generate -- src/db/migrations/<PascalCaseName>`,
   for example `AddDepartmentToUsers`. Never write `synchronize: true`.
   The file name must sort after every existing migration; rename the timestamp if it does not.
4. **Review the SQL** in the new file. It must contain only the intended change. A rename shows as drop + add and loses data:
   rewrite it as `ALTER TABLE ... RENAME COLUMN`. A new NOT NULL column on a table with rows needs a `DEFAULT`.
   `down()` must undo `up()` exactly.
5. **Run:** `npm run db:migrate`. Check `down()` once: `npx typeorm-ts-node-commonjs migration:revert -d src/db/cli.ts`,
   then `npm run db:migrate` again. Generating once more must report no changes.
6. **Seed.** Update `src/db/seed.ts` if the new column needs demo values, then `npm run db:seed`.
7. **Docs.** Update the database section of `backend/CLAUDE.md` if a rule changed.
8. **Check.** `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`.
