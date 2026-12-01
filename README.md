# website

Website and future members' portal for A Quadrada — Agremiação Copofónica e Desportiva.
Plan, roadmap and architecture: [docs/PROJECT.md](docs/PROJECT.md).
Decision records: [docs/decisions/](docs/decisions/).

## Stack

Next.js (App Router, TypeScript), CSS Modules, hosted on Vercel. Supabase (Auth + Postgres)
for the backoffice at `/backoffice`.

## Develop

Requires Node.js (version in `.nvmrc`).

```sh
npm install
npm run dev      # http://localhost:3000
npm run check    # formatting, lint, type check (same as CI)
npm test         # unit tests (Vitest)
npm run build    # production build
```

### Backoffice locally

Needs Docker. Runs a local Supabase with fictional sample data (`supabase/seed.sql`).

```sh
npx supabase start                 # first run downloads the images
cp .env.example .env.local         # then fill in from: npx supabase status -o env
npm run staff:add -- admin@quadrada.test admin
npm run dev                        # open /entrar
```

Login codes arrive in the local mail catcher at http://127.0.0.1:54324.

```sh
npm run test:db                    # access-rule tests (pgTAP) against the local database
npx supabase db reset              # rebuild the local database from migrations + seed
npm run db:types                   # regenerate src/lib/supabase/database.types.ts after a migration
```

Schema changes: `npx supabase migration new <name>`, write the SQL, `npx supabase migration up`.

Edit the site name and social links in `src/config/site.ts`.
