# Scribe Log

A responsive church administration workspace built with TanStack Start, TypeScript, Tailwind CSS, Zustand and shadcn-style Radix primitives.

## Run locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5174`.

## Architecture

The UI is intentionally database-agnostic. Local interaction state lives in Zustand; domain data is currently supplied from `src/lib/data.ts`. A repository layer can later map the same models to Supabase (recommended when integrated auth, storage and realtime matter) or Neon (recommended for a Postgres-first backend).

The product model supports separate Field, Area, District and Assembly workspaces connected through FAC codes, while keeping one reusable interface and component system.

## Workspace invitations

Apply `supabase/migrations/202612160002_workspace_invitations.sql` to the project's Supabase database to enable onboarding invites. The app creates shareable links; it does not deliver email. The invitation binds workspace access and role to the recipient's verified email, expires after seven days, and does not change existing members' roles. The **Member** option grants the existing view-only role. Only the workspace owner can issue links or grant the **Admin** role through this flow.

For a new invitee, Supabase email signup and confirmation must be enabled, with the app's `/returning` URL allowed for confirmation. After verifying, the recipient reopens their original invite link and signs in to join. Existing accounts can sign in and join directly. Church activation is not required for invitees.
