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

The main workspace defines its own tier names. Edit them in **Organisation → Manage structure**. In **Settings**, create a child workspace at a configured tier below the current unit, then open that workspace to manage the next level. Local congregations can create Individual workspaces. Older Organisation entries remain records and are not automatically provisioned as sign-in workspaces.

## Workspace invitations

Apply the repository's Supabase migrations in order, including `202612160002_workspace_invitations.sql` and `202612190001_tier_workspaces.sql`. The workspace owner can issue an invite from **Settings** for the current workspace or a child workspace they own. Copy the link or open an email draft. The app does not send invitation emails automatically. An invitation grants access only to its selected workspace, requires the recipient's verified email, expires after seven days, and leaves existing members' roles unchanged. **Member** is view-only.

For a new invitee, Supabase email signup and confirmation must be enabled, with the app's `/returning` URL allowed for confirmation. After verifying, the recipient reopens their invite or enters its code at `/invite` and signs in to join. Existing accounts can sign in and join directly. Church activation is not required for invitees.
