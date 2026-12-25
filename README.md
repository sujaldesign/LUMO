# LUMO — Moments worth keeping.

A private, memories-first social platform for conversations, shared experiences, creative expression, and preserving meaningful moments.

## Current frontend preview
- Next.js App Router + React + TypeScript
- Cinematic dark visual system with responsive layouts
- Floating glass navigation dock: Home, Chats, Capture, Memories and Profile
- Collapsible desktop navigation and mobile drawer with backdrop
- Home dashboard with seeded example moments
- Search across moment titles, places and notes
- Like and save interactions persisted in browser local storage
- Capture modal with phone-camera file input and gallery fallback
- Photo/video preview and in-session moment creation
- Keyboard Escape handling and scroll locking for the capture modal

## Important implementation boundaries
This is still a frontend preview, not a production social network:
- User accounts, authentication, friend relationships and permissions are not implemented.
- Chats and other secondary destinations are not yet backed by functional product flows.
- Newly captured media and created moments exist only in the current browser session.
- Media is not uploaded to durable object storage.
- The capture controls use browser file inputs; there is no custom live camera viewfinder or in-app video recording interface.
- Browser local storage is used only for like/save preferences. It is not a secure database or account sync mechanism.

See [the QA issue register](docs/QA-ISSUES.md) for known gaps and verification status.

## Run locally
```bash
npm install
npm run dev
```
Visit http://localhost:3000.

Available checks:
```bash
npm run typecheck
npm run build
```

## Brand system
- Obsidian `#111214`
- Graphite `#1B1C20`
- Champagne `#E8D7BC`
- Bronze `#B98663`
- Ivory `#F4F0EA`
- Cormorant Garamond + Manrope

## Development
See [the development roadmap](docs/DEVELOPMENT-ROADMAP.md).
