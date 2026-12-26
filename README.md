# LUMO — Moments worth keeping.

A private, memories-first social platform for conversations, shared experiences, creative expression, and preserving meaningful moments.

## Application

- Next.js App Router + React + TypeScript
- Cinematic dark visual system with responsive layouts
- Floating glass navigation dock: Home, Chats, Capture, Memories and Profile
- Home dashboard with seeded example moments
- Editable member profile with display name, username, bio, location and profile image URL
- Private, database-backed personal memories timeline with GPS/map pins, optional public map sharing, date, place, custom feelings and notes
- Search across moment titles, places and notes
- Like and save interactions persisted in browser local storage
- Capture modal with phone-camera file input and gallery fallback
- Photo/video preview and in-session moment creation

## Backend foundation — Chats

The `backend/chats-foundation` branch introduces:
- PostgreSQL + Prisma data model for profiles, private memories, conversations, memberships, messages and group invitations
- Better Auth email/password registration and secure sessions
- Authenticated API routes for user search, direct chats, groups and messages
- Secure group invite links with hashed tokens, expiry and usage limits
- Membership and group-role checks on protected API operations
- Responsive Chats UI connected to the API, with message refresh polling

**Backend activation still requires a PostgreSQL connection.** See [Chats backend setup](docs/CHAT-BACKEND.md) for environment variables, migrations, API routes and remaining release gates.

## Important implementation boundaries

This is an actively developed product, not yet a production social network:
- Profile and memories APIs require the new Prisma migration to be applied to the branch-scoped development database before they can persist data.
- Email verification and password-reset email delivery are not configured.
- Message updates currently use polling; persistent WebSocket delivery is a later step.
- Home moments are still demo/in-session data and do not yet use durable media uploads.
- The capture controls use browser file inputs; there is no custom live camera viewfinder or in-app recorder.
- Automated browser-level testing and mobile device QA are still required.

See [the QA issue register](docs/QA-ISSUES.md) for verification status and known gaps.

## Run locally

```bash
npm install
cp .env.example .env
# Set DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL in .env
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Visit http://localhost:3000.

Available checks:
```bash
npm run typecheck
npm run build
npx prisma validate
```

## Brand system

- Obsidian `#111214`
- Graphite `#1B1C20`
- Champagne `#E8D7BC`
- Bronze `#B98663`
- Ivory `#F4F0EA`
- Cormorant Garamond + Manrope

## Development

See the [development roadmap](docs/DEVELOPMENT-ROADMAP.md).


### Global place discovery (Memories)

Memory place search and nearby discovery use the Google Places API (New). Configure `GOOGLE_MAPS_API_KEY` as a server-only environment variable in the LUMO Preview/Development deployment. Enable Places API (New) and restrict the key to the Places API; do not expose it with a `NEXT_PUBLIC_` prefix. The feature provides worldwide place autocomplete, selected-place coordinates/types, and nearby category search around a GPS or manually selected pin. Without the key, place search returns a configuration message while manual map pinning remains available.

Place discovery categories currently include cafes, restaurants, malls, parks/gardens, attractions, museums, galleries, libraries, cinemas, hotels, shops, transit hubs and more. Provider coverage and category availability vary by country.
