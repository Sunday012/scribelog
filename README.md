# Scribe Log

A responsive church administration workspace built with TanStack Start, TypeScript, Tailwind CSS, Zustand and shadcn-style Radix primitives.

## Run locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5174`.

## Architecture

The NestJS invitation service and backend setup instructions live in the [Scribe Log backend repository](https://github.com/Sunday012/scribelog-backend).

The UI is intentionally database-agnostic. Local interaction state lives in Zustand; domain data is currently supplied from `src/lib/data.ts`. A repository layer can later map the same models to Supabase (recommended when integrated auth, storage and realtime matter) or Neon (recommended for a Postgres-first backend).

The main workspace defines its own tier names. Edit them in **Organisation → Manage structure**. In **Settings**, create a child workspace at a configured tier below the current unit, then open that workspace to manage the next level. Local congregations can create Individual workspaces. Older Organisation entries remain records and are not automatically provisioned as sign-in workspaces.

## Workspace invitations

Apply the Supabase migrations in order, including `202612190002_invitation_codes.sql`. Workspace owners can issue invitations from **Settings** for the exact workspace they select. Email invitations use the recipient’s verified address and can grant Admin or Member access. Code-only invitations can be copied immediately, grant view-only Member access, and work with a verified phone number or email account. Both expire after seven days and are single use. The invitation history shows status and lets owners revoke unused invitations.

Enable Supabase email confirmation for email registration and allow the app’s `/returning` URL for confirmation. To let recipients join without email, enable Supabase Phone Auth and configure an SMS provider. Recipients enter the invitation at `/invite`, then join with their verified account. Church activation is not required for invitees.
