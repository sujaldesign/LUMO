# LUMO backend — Chats foundation

## Status

This branch introduces the first persistent backend foundation for LUMO Chats. The current Preview deployment reaches PostgreSQL, but signup logs show Prisma `P2021`: the active database is missing `public.user`. The migration must be applied to a branch-scoped development database before chat/auth flows can be considered operational.

## Architecture

- Next.js App Router route handlers run the API in the existing LUMO project.
- PostgreSQL is the source of truth.
- Prisma manages schema and migrations.
- Better Auth handles email/password registration, password hashing, and secure sessions.
- Conversation membership is checked server-side before reading or writing messages.
- Group invitation tokens are generated with cryptographically secure randomness. Only SHA-256 token hashes are stored.
- Group invitations expire after 7 days and allow up to 25 joins by default.
- The client refreshes the selected conversation every 3.5 seconds for near-real-time updates. A persistent WebSocket transport is a later infrastructure step.

## Data model

- `User`, `Session`, `Account`, `Verification`: Better Auth identity and session records, with optional profile bio and location.
- `Memory`: private, user-owned memory entries with a title, note, mood, location and date; deleting a user cascades to their memories.
- `Conversation`: direct or group conversation metadata.
- `ConversationMember`: membership and role (owner/admin/member).
- `Message`: durable message content, sender and timestamps.
- `GroupInvite`: hashed invite token, expiry, use limit and revocation state.

Direct conversations use a stable, sorted user-pair key to prevent duplicate one-to-one threads.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Database connectivity check |
| GET/PATCH | `/api/profile` | Read and update the signed-in user's profile |
| GET/POST | `/api/memories` | List and create private memories |
| DELETE | `/api/memories/:id` | Delete an owned memory |
| GET | `/api/users/search?q=` | Search registered LUMO members |
| GET | `/api/conversations` | List the signed-in user's conversations |
| POST | `/api/conversations` | Create/open a direct chat or create a group |
| GET | `/api/conversations/:id/messages` | Read messages for a member |
| POST | `/api/conversations/:id/messages` | Send a message as the signed-in user |
| POST | `/api/groups/:id/invites` | Create a secure group invitation |
| DELETE | `/api/groups/:id/invites` | Revoke a group invitation as an owner/admin |
| GET | `/api/invites/:token` | Read valid invitation details |
| POST | `/api/invites/:token` | Join a group using an invitation |
| GET/POST | `/api/auth/*` | Better Auth handlers |

All conversation and message APIs require an authenticated session. Message and invite access is restricted by server-side membership/role checks.

## Environment

Create local `.env` from `.env.example` and configure:

- `DATABASE_URL`: PostgreSQL connection string. Use the provider's pooled URL for serverless runtime. For this branch's Vercel Preview, use a Preview environment variable scoped specifically to Git branch `backend/chats-foundation`, pointing to Neon branch `lumo-development`. Do not migrate against the integration-managed Preview/Production connection.
- `BETTER_AUTH_SECRET`: a unique, private random secret of at least 32 bytes.
- `BETTER_AUTH_URL`: local origin for development; canonical LUMO production URL in production. Preview deployments derive their origin from Vercel's `VERCEL_URL`.

A Neon PostgreSQL database can be provisioned from the Vercel Marketplace and connected to the LUMO project. Keep the existing integration-managed Preview/Production variables unchanged. The current `DATABASE_URL` integration record is shared with Preview and Production; create a separate branch-scoped Preview `DATABASE_URL` for `backend/chats-foundation` using the existing `lumo-development` connection, plus the branch-scoped migration opt-in flag. This branch-only override takes precedence for the feature preview. Keep the Production database untouched. Never commit real credentials.

## Local setup

```bash
npm install
cp .env.example .env
# Set DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL in .env
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run dev
```

For creating a new local migration after editing the schema, use `npm run db:migrate`.

## Current limitations / next steps

1. Add branch-scoped Preview variables `DATABASE_URL` (the existing Neon `lumo-development` connection) and `LUMO_ALLOW_PREVIEW_MIGRATIONS=true` for Git branch `backend/chats-foundation`; preserve the integration-managed Preview/Production variables.
2. Apply the checked-in migrations (including `20261226190000_profile_memories`) and verify `GET /api/health`.
3. Verify profile GET/PATCH and private memory GET/POST/DELETE against two separate user accounts.
3. Complete CI/build and browser-level verification.
4. Add email verification and password reset delivery before public launch.
5. Add invitation revocation controls, member management, read receipts, pagination and moderation.
6. Upgrade 3.5-second message polling to a persistent realtime transport once the deployment runtime is configured and verified for it.
7. Add automated API integration tests and end-to-end tests for signup, sign-in, direct chat, group creation, invitations and membership enforcement.
