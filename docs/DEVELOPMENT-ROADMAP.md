# LUMO Development Roadmap

Every phase must include implementation, verification, issue resolution, and documentation updates.

| Phase | Scope | Status |
|---|---|---|
| 01 | Product planning, MVP requirements, user journeys | In progress |
| 02 | Brand identity, design tokens, reusable UI | In progress |
| 03 | Architecture, repository and infrastructure | In progress |
| 04 | Database, authentication, backend APIs | Not started |
| 05 | Frontend foundation and responsive shell | In progress |
| 06 | Profiles, connections, feed and reactions | Not started |
| 07 | Direct messages, groups and communities | Not started |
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

## Next engineering milestone
Confirm the product architecture, then implement PostgreSQL + Prisma data models, authentication, and secure media storage before turning the preview interactions into persistent product features.
