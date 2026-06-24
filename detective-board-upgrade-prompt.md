# Detective Board — Full Upgrade Prompt

Paste this to your coding agent.

---

## Context

This is "Detective Board" (currently `career-caseboard-interactive.html`), a single-file vanilla JS evidence-board app I use to organize my life, career research, research on people, and learning/investigation projects. I want to upgrade it into a real, reliable, multi-device tool. Read the existing code fully before changing anything — preserve the working drag/connect/pan/zoom mechanics and the corkboard visual style. Don't rewrite things that already work; extend them.

## Goal

Turn this into a mobile-first, server-synced, multi-board investigation app that I can open on my phone, tablet, or laptop and always see the same up-to-date data. Everything below should work correctly together, not just exist — test each piece before moving to the next.

## Non-negotiables

- **Don't break existing functionality.** Drag, pan, zoom, connect-mode strings, contenteditable fields, photo upload/compression must all still work after the upgrade.
- **Mobile-first.** Design and test on a narrow touch screen first, then verify it still works well on desktop. Not "responsive as an afterthought" — actually usable one-handed on a phone.
- **Server-backed sync.** Data lives on the server as the source of truth. Local storage is a cache/offline fallback only, not the primary store.
- **My data only.** Add real authentication so nobody else can read or write my boards.

## Work in this order, and confirm each phase works before starting the next

### Phase 1 — Security foundation (do this first, before anything else)
1. Add InsForge authentication (login/signup, session token) — single-user is fine, but it must be a real login, not a hardcoded key in client JS.
2. Add Row-Level Security on the `boards` table (and any new tables) scoped to my user ID.
3. Remove the hardcoded API key from client code entirely.
4. Verify: opening the app without logging in shows a login screen and blocks all data access.

### Phase 2 — Data model redesign for sync
Replace the single-JSONB-blob model with a normalized structure so multiple devices can sync without clobbering each other:
- `boards` table: `id`, `user_id`, `name`, `created_at`, `updated_at`
- `items` table: `id`, `board_id`, `type`, `x`, `y`, `text`/`title`/`body`/`tag`/`name`/`role` fields, `tags` (array), `source` (text — where the info came from), `img_url`, `created_at`, `updated_at`
- `connections` table: `id`, `board_id`, `from_item_id`, `to_item_id`
- Each item/connection saves independently (not the whole board as one blob) so saves are fast and don't risk overwriting unrelated edits from another device.
- Write a one-time migration script that converts my existing board's JSONB blob into these new tables without losing any current items, connections, or photos.

### Phase 3 — Multi-device sync
- On load, fetch latest state from the server (not localStorage first).
- Use polling (every 5–10s) or InsForge realtime/subscriptions if available to pick up changes made on another device while this one is open.
- localStorage becomes an **offline fallback only**: writes happen there too, but on reconnect, local changes sync up and server state is reconciled (last-write-wins per item is acceptable for a single-user app — no need for complex conflict resolution).
- Show a clear sync status indicator (Synced / Syncing / Offline — changes saved locally).
- Test: make a change on one simulated session, refresh another, confirm it appears.

### Phase 4 — Multi-board support
- Add a board list/switcher (e.g. "Career Research," "People: [name]," "Learning: Python," "Life/Personal").
- Create, rename, delete, and switch between boards.
- Each board is fully independent (its own items/connections).
- Make this navigation thumb-friendly on mobile — a bottom sheet or slide-out panel, not a tiny dropdown.

### Phase 5 — Photo storage
- Move photo uploads off base64-in-database to InsForge file storage. Save the file, store the URL/key on the item.
- Keep client-side compression before upload.
- Migrate any existing base64 photos in current data to the new storage during the Phase 2 migration.

### Phase 6 — Mobile-first UI rework
- Toolbar: convert to a bottom toolbar or collapsible menu suited to thumb reach, not a top bar that wraps awkwardly.
- Touch targets: minimum 44×44px for all buttons, pins, and close icons.
- Gestures: pinch-to-zoom and two-finger pan on the canvas in addition to existing pointer/mouse behavior. Single-finger drag still moves items, not the canvas.
- Editing text fields on mobile: ensure the on-screen keyboard doesn't cover the field being edited (scroll into view).
- Verify no regressions on desktop mouse/scroll-wheel behavior.

### Phase 7 — Usability features (from the earlier gap analysis)
Add these now that the data model supports them:
- **Search** — filter items by text/tag/source across the current board (and optionally across all boards).
- **Tags** — multi-tag per item, simple color coding, filter bar.
- **Source field** — visible on cards/photos, for tracking where research info came from.
- **Timestamps** — created/updated shown on hover or tap.
- **Undo** — at least a 20–50 step in-memory undo stack, `Ctrl+Z` on desktop and an undo button on mobile.
- **Export** — download current board as JSON, and optionally as a flattened image/PDF.

### Phase 8 — Upgrade the data model to a proper knowledge graph (career & people research)

The current item/connection model (Phase 2) is generic. For career and people research specifically, make it richer:

**Node types** (extend the `items` table or add a `node_type` + flexible `properties` JSONB column):
- Person — name, titles, skills, contact info, bio notes
- Organization — company, university, department, team
- Role/Position — job title with `start_date`/`end_date`, links a Person to an Organization
- Event — conference, meeting, launch, funding round
- Artifact — resume, LinkedIn URL, article, patent, portfolio link
- Skill/Topic — area of expertise or research interest
- Location — office, city, remote hub

**Edge types** (extend `connections` — add a `relationship_type`, `confidence`, `start_date`, `end_date`):
- Employment: works at / formerly at / founder of
- Education: studied at / taught at / advised by
- Collaboration: co-authored with / co-founded with / colleague of
- Influence: mentored by / inspired by / reports to
- Temporal: succeeded by / preceded by
- Confidence level on every edge: `confirmed` / `suspected` / `unverified`

**Source tracking** — every node and edge gets a `sources` array, e.g. `{url, retrieved_date, note, confidence}`. This is the most important addition: it's what makes the research trustworthy later. Show sources in the inspector panel (Phase 9).

Keep this flexible rather than rigid — not every item needs every field. Plain notes and sticky-note-style items (your existing "life organization" use case) should still work without forcing them into a node type they don't fit.

### Phase 9 — Inspector panel & richer interactions
- Clicking/tapping a node opens a side panel (or bottom sheet on mobile) showing all its properties, its sources, and a list of every edge connected to it.
- Right-click (desktop) or long-press (mobile) context menu on a node: Edit, Merge with another node, Hide, Delete.
- Edge confidence is visually distinguishable (e.g. solid line = confirmed, dashed = suspected, dotted = unverified). Add a filter toggle to hide unverified edges.
- Filter bar: toggle visibility by node type (e.g. "show only People and Organizations") in addition to the tag filter from Phase 7.

### Phase 10 — Temporal view
- Add `start_date`/`end_date` to Role/Position and Event nodes.
- Add a timeline view (toggle from the board view) that lays out a person's roles/events chronologically — this is what makes career-gap or rapid-promotion patterns visible.
- This can be a simpler, separate view rather than trying to merge timeline + freeform corkboard layout in one canvas.

### Phase 11 — Entity resolution (de-duplication)
- When adding a new Person/Organization node, check for likely duplicates (e.g. "J. Smith" vs "John Smith" at the same Organization) using simple fuzzy name matching.
- Surface a "possible duplicate" suggestion with a confidence score and let me confirm or reject the merge manually — never auto-merge without confirmation, since wrong merges corrupt research.

### Phase 12 — Enrichment & data capture (manual-first, not scraping)
Be deliberate here: automated scraping of LinkedIn, Crunchbase, or similar profile data violates those platforms' terms of service and can get accounts banned or create legal risk. Don't build a scraper.

Instead:
- Build a fast **manual capture flow**: paste a URL + a few key fields (name, title, org, notes) and the app creates/updates the node with that URL stored as a source.
- Optional: a simple "quick-add" form or browser bookmarklet that captures the current page URL and lets me fill in what I'm already looking at — this is me manually recording what I see, not automated scraping.
- If you want true automated enrichment later, only use official paid APIs (e.g. Crunchbase's official API) that explicitly permit this use, never unofficial scraping of LinkedIn/Google Scholar.

### Phase 13 — Export & reporting
- Export a board (or the whole graph) as JSON.
- Export as CSV (nodes and edges as two files) for use in spreadsheets.
- Export current canvas view as PNG/PDF for sharing or printing a report.



## The tech stack upgrade

UI frameworkReact + ViteHuge ecosystem, agents (Claude Code etc.) are very fluent in it, easy to break into components (Toolbar, InspectorPanel, BoardSwitcher, TimelineView)Canvas / graphReact FlowPurpose-built for exactly this: draggable nodes, pan/zoom, connections between nodes, custom node rendering (so you can keep your sticky-note/index-card/photo look), touch support out of the boxStylingTailwind CSSFast to build mobile-first responsive layouts, easy for an agent to generate consistent UIStateReact Context or ZustandLightweight, avoids prop-drilling across board/inspector/searchBackendKeep InsForge (Postgres)No reason to change this — just point it at the new normalized schema from the earlier planPWAvite-plugin-pwaReplaces your hand-written service worker/manifest setup, same offline capability, less to maintain

## A note on layout algorithm and library choice

Your current app is a hand-rolled vanilla JS canvas, which is part of what makes it lightweight and reliable. Before pulling in a graph library (React Flow, Cytoscape.js, vis.js) for force-directed/hierarchical auto-layout, weigh it against the cost: it means adopting a build step and a framework, which is a bigger shift than anything else in this plan. A reasonable middle path — keep manual drag-to-position as primary (as today), and add an optional "auto-arrange" button that runs a simple force-directed layout pass (a small standalone algorithm, not a full framework swap) only when asked. Don't make auto-layout the default; detective-board users generally want control over placement.

## Acceptance checklist (verify all before calling this done)

- [ ] Login required; no data accessible without auth
- [ ] No API keys or secrets visible in client source
- [ ] Create item, reload page, item persists
- [ ] Edit item on "device A," refresh "device B," change appears
- [ ] Go offline, edit something, come back online, change syncs
- [ ] Create 2nd board, switch between boards, data stays separate
- [ ] Upload photo, confirm it's stored as a file/URL not base64
- [ ] Search finds an item by text and by tag
- [ ] All existing drag/pan/zoom/connect-mode behavior still works
- [ ] App is fully usable on a phone-width screen (test at ~375px) one-handed
- [ ] Desktop mouse/scroll/keyboard behavior unaffected
- [ ] Existing board data migrated with zero data loss (all items, connections, photos intact)
- [ ] A Person node can be linked to an Organization node with a typed, confidence-tagged edge
- [ ] Sources are visible per node/edge in the inspector panel
- [ ] Timeline view correctly orders a test person's roles by date
- [ ] Duplicate-node suggestion appears for two similarly-named test entries, and requires manual confirm before merging
- [ ] No scraping code exists anywhere — only manual/paste-in capture or official APIs

## Reporting back

After implementation, give me a summary of:
1. What changed in the data model and why
2. Any behavior that's intentionally different from before
3. Anything from this list you couldn't complete or had to simplify, and why


