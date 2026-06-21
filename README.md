# ControlQ

ControlQ is a standalone internal admin backend for managing multiple company SaaS apps, starting with CricketQ and AthletiQ.

It is built with Next.js App Router, TypeScript, Tailwind CSS, Supabase auth/database, server-side admin checks, Zod validated write routes, and audit logging.

## What Is Included

- Protected admin dashboard with sidebar navigation
- Admin-only login through Supabase auth
- Server-side ControlQ admin role validation
- Apps management for CricketQ and AthletiQ
- App detail tabs for overview, variables, prompts, and settings
- Secret variable masking with explicit reveal confirmation
- Prompt create, edit, duplicate, archive, active-state, version placeholders, and test placeholder panel
- User and access management with filters, profile editing, plan changes, reset/disable/re-enable actions
- App and access audit log tables
- Supabase migration and seed SQL
- Stripe-ready fields without payment implementation
- Future connector placeholders for CricketQ, AthletiQ, Stripe, and OpenAI

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENAI_REPORT_MODEL=gpt-5
```

If the Supabase environment variables are not set, ControlQ runs in demo mode with local sample data. Demo writes update client state but do not persist.

`SUPABASE_SERVICE_ROLE_KEY` is used only on the server after admin validation. Never expose it to the browser or prefix it with `NEXT_PUBLIC_`.

## Supabase Setup

1. Create a Supabase project for ControlQ.
2. Run `supabase/migrations/20260621160000_controlq.sql`.
3. Run `supabase/seed.sql`.
4. Create an auth user for each ControlQ admin.
5. Insert that user into `controlq_admins`.

Example owner bootstrap:

```sql
insert into public.controlq_admins (id, email, role)
values ('AUTH_USER_ID_HERE', 'owner@company.com', 'owner');
```

RLS policies are enabled on all ControlQ tables. The API and admin pages never rely on client-side role checks alone.

With the Supabase CLI, the remote setup flow is:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
npm run supabase:seed
npm run supabase:bootstrap-admin -- owner@company.com owner
npm run supabase:check
```

For this app, `npm run supabase:seed` uses `SUPABASE_SERVICE_ROLE_KEY` from `.env.local` to seed the two managed apps and CricketQ settings after the migration exists.
`npm run supabase:bootstrap-admin -- email@example.com owner` promotes an existing Supabase Auth user into `controlq_admins`.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run supabase:check
npm run supabase:seed
npm run supabase:bootstrap-admin -- owner@company.com owner
```

## Notes

ControlQ manages its own database first. It does not mutate CricketQ or AthletiQ production tables. Future sync jobs/connectors should be added behind dedicated service modules for each external system.
