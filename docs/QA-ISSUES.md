# LUMO QA issue register

Last reviewed: 2026-12-25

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
| High | Authentication | No sign-in, sessions or account identity | Implement secure auth and account lifecycle |
| High | Data | Moments are in React state and disappear after refresh | Database schema, API and persistence |
| High | Media | Files use browser object URLs; no durable upload | Object storage, upload validation and processing |
| High | Privacy | No server-enforced audience or access controls | Authorization, private media URLs and RLS/policy checks |
| High | Chats | Destination is a placeholder; no messaging transport | Conversations API, WebSockets, delivery/read states |
| Medium | Memories | Archive, calendar and album workflows are not implemented | Build date/person/place archive and album views |
| Medium | Explore | Discovery destination is a placeholder | Define private discovery and community rules before implementation |
| Medium | Profile | Profile destination is a placeholder | Profile editing, connection list and settings |
| Medium | Camera | Uses native file-input capture; no custom live viewfinder or in-app recorder | getUserMedia, MediaRecorder, review flow and device fallbacks |
| Medium | Testing | No automated component/e2e suite is configured | Add unit, integration and mobile browser tests |
| Medium | Accessibility | Modal does not yet trap focus or restore focus to its opener | Add focus management and screen-reader review |

## Verification status
- Repository source inspected through GitHub.
- TypeScript/build commands are documented, but were not run in a local checkout during this pass.
- GitHub pushes trigger Vercel production builds.
- Latest deployment must be checked for READY before treating this source revision as live.
- Manual desktop/mobile browser testing is still required for viewport-specific interactions, camera permissions and real-device capture behavior.

## Release gate
Do not mark the product production-ready until authentication, server-side privacy enforcement, durable media storage, persistent moments, messaging, automated tests, and mobile browser QA are complete.
