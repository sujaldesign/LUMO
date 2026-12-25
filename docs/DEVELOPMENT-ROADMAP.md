# LUMO Development Roadmap

Every phase must include implementation, verification, issue resolution, and documentation updates.

| Phase | Scope | Status |
|---|---|---|
| 01 | Product planning, MVP requirements, user journeys | In progress |
| 02 | Brand identity, design tokens, reusable UI | In progress |
| 03 | Architecture, repository and infrastructure | In progress |
| 04 | Database, authentication, backend APIs | In progress — schema, auth and API foundation committed; PostgreSQL provisioning/migration pending |
| 05 | Frontend foundation and responsive shell | In progress |
| 06 | Profiles, connections, feed and reactions | Not started |
| 07 | Direct messages, groups and communities | In progress — direct/group APIs, secure invitations and API-backed UI; realtime transport and QA pending |
| 08 | Camera, gallery, uploads and sharing | Not started |
| 09 | Calendar archive, albums, search, On This Day | Not started |
| 10 | LUMO Studio, filters and presets | Not started |
| 11 | Integration, QA, security and performance | Not started |
| 12 | Production deployment and mobile release | Not started |

## Phase 05 — Initial frontend checklist
- [x] Next.js App Router + TypeScript setup
- [x] LUMO visual foundation
- [x] Responsive desktop and mobile navigation\n- [x] Floating glass bottom navigation dock\n- [x] Collapsible sidebar and mobile drawer backdrop\n- [x] Capture modal keyboard close and scroll lock\n- [x] Browser-local persistence for likes and saves
- [x] Home dashboard and moment cards
- [x] Search, like, save and create-preview interactions
- [ ] Persist moments and media in a backend
- [ ] Add route-level pages for all destinations
- [ ] Add automated tests and accessibility review

## Phase 04 / 07 — Backend foundation checklist
- [x] PostgreSQL + Prisma schema for accounts, conversations, memberships, messages and invitations
- [x] Initial PostgreSQL migration
- [x] Better Auth email/password and session integration
- [x] Authenticated API routes for user search, conversations and messages
- [x] Secure hashed group invitations with expiry and usage limits
- [x] Chats UI wired to backend APIs
- [x] API-backed invitation landing page
- [ ] Provision PostgreSQL and configure DATABASE_URL in Vercel/local environments
- [ ] Apply migration and verify database health endpoint
- [ ] Pass CI TypeScript/build checks and browser QA
- [ ] Add email verification, password reset, read receipts and invite revocation
- [ ] Upgrade polling to verified realtime transport

## Next engineering milestone
Connect the PostgreSQL provider, apply the migration, and complete CI plus end-to-end tests before merging the backend branch into production. Then continue with persistent media storage and the remaining social features.
