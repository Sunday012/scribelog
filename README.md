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
