# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Replit Auth (OpenID Connect with PKCE), sessions in PostgreSQL

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture

### Artifacts
- `artifacts/api-server` — Express 5 API server, serves at `/api`
- `artifacts/calorie-tracker` — React + Vite frontend, served at `/`

### Shared Libraries
- `lib/db` — Drizzle schema + DB client
- `lib/api-spec` — OpenAPI spec (source of truth for all API contracts)
- `lib/api-zod` — Generated Zod schemas (server-side validation)
- `lib/api-client-react` — Generated React Query hooks (client-side)
- `lib/replit-auth-web` — Browser auth hook (`useAuth`) for Replit Auth
- `lib/integrations-openai-ai-server` — OpenAI SDK client (server-side)
- `lib/integrations-openai-ai-react` — OpenAI React hooks (client-side)

### Database Tables
- `calorie_entries` — logged meals with name, calories, meal type, date, optional image URL
- `calorie_goals` — single-row daily calorie goal (defaults to 2000)
- `users`, `sessions` — Replit Auth user/session tables

### Auth Flow
- Web: `/api/login` → Replit OIDC → `/api/callback` → session cookie → redirect to app
- Frontend: `useAuth()` from `@workspace/replit-auth-web`
- `authMiddleware` runs on every request, populates `req.user` and `req.isAuthenticated()`

### AI Meal Analysis
- `POST /api/ai/analyze-meal` accepts a base64 image + MIME type
- Uses GPT-4 vision to identify food items and estimate calories
- Returns structured JSON: meal name, total calories, confidence, item-level breakdown

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
