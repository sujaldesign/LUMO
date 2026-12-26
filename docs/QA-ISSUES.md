# LUMO QA issue register

Last reviewed: 2026-12-26

This register distinguishes confirmed implementation gaps from issues verified as fixed. A successful Vercel build confirms compilation and deployment only; it does not prove every interaction has passed browser-level testing.

## Fixed in the current frontend pass
- [x] Capture from the desktop sidebar no longer changes the selected page to a non-existent Create destination.
- [x] Capture actions from the dashboard and bottom dock open the modal without changing the current destination.
- [x] Mobile navigation has a backdrop and an explicit close action.
- [x] The mobile drawer close action resets the collapsed state so the next hamburger tap opens it normally.
- [x] Like and save preferences persist in browser local storage, with malformed/blocked storage handled without breaking the page.
- [x] Capture modal closes with Escape and locks background scrolling while open.
- [x] Search empty-state copy no longer refers to Circles.
- [x] Default like state no longer adds a phantom like to the first seeded moment.

## Known product gaps — not bugs in the current preview
| Priority | Area | Current limitation | Required work |
|---|---|---|---|
| High | Authentication | Better Auth registration/sign-in/session foundation is implemented on `backend/chats-foundation`; email verification and password reset are not configured | Connect PostgreSQL, verify auth flows, configure transactional email and abuse protection |
| High | Data | Moments are in React state and disappear after refresh | Database schema, API and persistence |
| High | Media | Files use browser object URLs; no durable upload | Object storage, upload validation and processing |
| High | Privacy | No server-enforced audience or access controls | Authorization, private media URLs and RLS/policy checks |
| High | Chats | Backend APIs and persistent schema are implemented on `backend/chats-foundation`, but PostgreSQL is not provisioned and the branch is not yet verified end-to-end | Connect PostgreSQL, apply migration, run CI/browser QA; then add realtime transport, delivery/read states |
| Medium | Memories | Archive, calendar and album workflows are not implemented | Build date/person/place archive and album views |
| Medium | Explore | Discovery destination is a placeholder | Define private discovery and community rules before implementation |
| Medium | Profile | Profile destination is a placeholder | Profile editing, connection list and settings |
| Medium | Camera | Uses native file-input capture; no custom live viewfinder or in-app recorder | getUserMedia, MediaRecorder, review flow and device fallbacks |
| Medium | Testing | No automated component/e2e suite is configured | Add unit, integration and mobile browser tests |
| Medium | Accessibility | Modal does not yet trap focus or restore focus to its opener | Add focus management and screen-reader review |

## Verification status
- Repository source inspected through GitHub.
- Backend work is isolated on `backend/chats-foundation`; it has not been merged into `main`.
- The current Preview deployment can reach PostgreSQL, but its active database is missing the Prisma schema (`public.user` does not exist; observed Prisma `P2021` during signup). The Preview `DATABASE_URL` is currently integration-managed for both Preview and Production; do not apply migrations to it until a branch-scoped development database is configured.
- GitHub Actions run 24 passed on commit `446c9b4` (Prisma validation/generation, TypeScript typecheck and Next.js build). A new dependency-audit gate is being added.
- No local TypeScript/build run or browser-level end-to-end test has been completed during this pass.
- GitHub pushes trigger Vercel production builds.
- Deployment `dpl_HqqsEq83ZWRRskKnpKAx68jvZVye` is READY on the Preview branch. Runtime logs confirmed signup fails because the active database has no `public.user` table.
- Manual desktop/mobile browser testing is still required for viewport-specific interactions, camera permissions and real-device capture behavior.

## Release gate
Do not mark the product production-ready until PostgreSQL provisioning/migrations, authentication verification, server-side privacy enforcement, durable media storage, persistent moments, realtime messaging, automated tests, and mobile browser QA are complete.


## Profile and memories implementation (2026-12-26)
- [x] Added optional profile bio and location fields to the Prisma User model.
- [x] Added a user-owned Memory model with cascade deletion and a timeline index.
- [x] Added authenticated profile GET/PATCH endpoints with input validation and username uniqueness handling.
- [x] Added authenticated memory GET/POST and owner-only DELETE endpoints.
- [x] Replaced the Profile and Memories placeholder destinations with functional panels.
- [ ] Apply the new Prisma migration to the branch-scoped development database and verify all CRUD flows.
- [ ] Add durable photo/video upload and media processing; current memory entries are text and metadata only.
- [ ] Run browser-level responsive QA on desktop and mobile.


## Geotagged memories and public place map (2026-12-26)
- [x] Added latitude/longitude and opt-in public visibility fields to Memory.
- [x] Added migration for geotags, public map visibility and map lookup index.
- [x] Added GPS current-location capture using browser geolocation permission.
- [x] Added interactive OpenStreetMap picker; tapping the map sets the exact pin.
- [x] Added public map endpoint that returns only explicitly shared memories with coordinates; private memories are excluded.
- [x] Added per-memory public/private sharing control; new memories default to private.
- [x] Added preset feelings and a custom feeling input.
- [ ] Apply migrations to the isolated Development database before testing persistence.
- [ ] Add durable photo/video uploads and show attached media in map place cards; existing Memory records currently have text/metadata only.
- [ ] Complete CI, mobile browser GPS permission tests, and public/private access integration tests.

## Preview deployment and database isolation update (2026-12-26)
- [x] Deployed the latest frontend and application routes to a Vercel Preview deployment.
- [x] Verified the home, sign-in and sign-up pages return HTTP 200 through the protected-deployment share link.
- [x] Added Preview-only database routing through the branch-scoped `DATABASE_URL1`; Preview does not fall back to the integration-managed `DATABASE_URL` shared with Production.
- [x] Added fail-closed PostgreSQL URL validation before Preview migrations.
- [x] Kept `LUMO_ALLOW_PREVIEW_MIGRATIONS=false` while the branch-scoped URL is invalid; no migrations were applied to the shared Preview/Production database.
- [ ] Replace the value of the Vercel Preview branch variable `DATABASE_URL1` with a valid Neon PostgreSQL connection string beginning with `postgresql://` or `postgres://`. Do not paste the secret into chat or source control.
- [ ] After validating the branch URL, enable `LUMO_ALLOW_PREVIEW_MIGRATIONS=true` for the `backend/chats-foundation` Preview branch and redeploy to apply the Prisma migrations to that branch database.
- [ ] Verify registration, sign-in, chats, profile and memories CRUD against the migrated branch database.
- [ ] Complete real-device/mobile browser QA. The share link provides access to the Preview UI; it does not bypass LUMO account authentication or activate database-backed features.
