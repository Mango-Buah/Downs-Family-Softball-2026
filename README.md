# BracketPool

A full-stack 64-team tournament bracket pool built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Features

- Email sign up and login through Supabase Auth
- Create private bracket pools with invite codes and optional passwords
- Admin entry for 64 teams across 16 four-team groups and a pick lock deadline
- Group-to-knockout bracket builder with 8 groups on the left side and 8 groups on the right side
- Draft saving, final submission, locked read-only state after deadline
- Pool leaderboard with participant score, champion pick, and bracket status
- Admin panel for teams, lock deadline, official winners, and submitted bracket review
- Centralized scoring rules in `lib/bracket.ts`

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create a Supabase project, then run the migration in:

```text
supabase/migrations/001_initial_schema.sql
```

You can paste it into the Supabase SQL editor or apply it with the Supabase CLI.
If you already ran the earlier 16-team schema, also run:

```text
supabase/migrations/002_expand_to_64_team_groups.sql
```

If you already used the earlier five-round 64-team version, also run:

```text
supabase/migrations/003_custom_four_stage_bracket.sql
```

To add optional team logo URLs for Side Final and Championship display, run:

```text
supabase/migrations/004_team_logo_urls.sql
```

3. Copy environment variables:

```bash
cp .env.example .env.local
```

Fill in:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

4. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Seed Data

After creating one authenticated user, copy that user's UUID from Supabase Auth, replace the placeholder UUID in:

```text
supabase/seed/sample_64_team_pool.sql
```

Then run the seed SQL in Supabase. It creates a sample pool with invite code `SAMPLE`.

## Scoring

Scoring lives in `lib/bracket.ts`:

```ts
export const ROUND_POINTS = {
  1: 1,
  2: 2,
  3: 4,
  4: 8
};
```

The leaderboard calls `scoreBracket()`, which compares each participant pick against `actual_results`. Change `ROUND_POINTS` or replace that function to support different scoring rules.

## Supabase Tables

- `profiles`
- `pools`
- `pool_members`
- `teams`
- `brackets`
- `bracket_picks`
- `actual_results`

The migration includes row-level security policies for authenticated access, admin-only pool management, and locked-pool pick protection.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import it in Vercel as a Next.js project.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel project settings.
4. Deploy.

Make sure the Supabase production project has the migration applied before sending users to the Vercel URL.
