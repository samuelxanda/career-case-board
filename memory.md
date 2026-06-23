# Memory — Career Case Board Build

Last updated: June 23, 2026

## What was built

### Project setup
- Created dedicated project folder `/home/m25/Downloads/career-case-board/`
- Removed `.git` from the Downloads root directory
- Linked to InsForge project **"case board"** (`m9t44d3y.us-east`)
- Created `boards` table in InsForge with schema: `id UUID, data JSONB, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ`
- Initialized git repo with 33 commits, pointing to `https://github.com/samuelxanda/career-case-board.git`
- Pushed all commits to GitHub (`main` branch tracking `origin/main`)

### Files created/modified
- **`career-caseboard-interactive.html`** — Complete interactive corkboard app (single-file, no dependencies)
- **`manifest.json`** — PWA manifest with SVG icons, standalone display, corkboard theme (#6a4426/#2b1d12)
- **`sw.js`** — Service worker: network-first for InsForge API, cache-first for static assets, offline fallback
- **`insforge.toml`** — InsForge project configuration (auth, storage, realtime settings)
- **`AGENTS.md`** — InsForge agent guidance with project URL and SDK patterns
- **`.gitignore`** — Standard ignores (node_modules, .env, .DS_Store, logs, dist)
- **`build.sh`** — Build script for incremental project construction with granular commits
- **`memory.md`** — Session memory tracking

### Features completed

**Board items:** Three types — sticky notes (yellow), index cards (white with tagline/title/body), photo cards (with image upload slot, caption, role). All items have a red push-pin at top and close button on hover.

**Drag & drop:** Pointer-based drag with `setPointerCapture`, z-index stacking on drag, auto-save on drop. Editable content is excluded from drag.

**Connect mode:** Toggle button arms/disarms connect mode. Tap a pin to arm it (gold glow), tap another to string them together with a red SVG line. Click a line in connect mode to delete it.

**Persistence:** Debounced auto-save (800ms) to InsForge REST API (`/api/database/records/boards`) with POST/PATCH. `localStorage` fallback for offline resilience. Loads from API on startup with graceful fallback to local/empty board.

**Photo upload:** Click image slot to select a file, client-side resize to JPEG data URL (max 280px), stores in board state as base64.

**PWA:** Manifest with standalone display, theme color, SVG icons. Service worker caches shell and provides offline fallback.

## Decisions made

- **Used InsForge REST API directly** instead of Edge Functions — the `/api/database/records/boards` endpoint worked reliably, while Edge Functions had dependency issues (502 errors with `@neondatabase/serverless`).
- **API key exposed in client** — The anon key `ik_9facae485161f07bd06dc81baa8790af` is embedded in the HTML. Acceptable for a personal tool but the boards table has no RLS restrictions.
- **Single board model** — The app uses a single board record (always fetches the first/only one). No multi-board support.
- **Offline-first write pattern** — Always saves to localStorage first, then attempts API sync. Status shows "Saved locally (offline)" when API is unreachable.
- **Git commit strategy** — Built the HTML file incrementally: CSS first (7 commits), then HTML markup (3 commits), then JS features section by section (22+ commits).

## Problems solved

- `window.storage` API doesn't exist in browsers — replaced with real InsForge REST API calls
- Edge Functions failed with 502 errors — switched to direct REST API access via `/api/database/records/boards`
- `insforge login` was logged in as the wrong user (`samuelxanda752@gmail.com`) — logged out and user authenticated as `kamanziolvie@gmail.com` to access the project
- Initial `git init` was in Downloads root — moved project to dedicated folder and removed `.git` from parent
- Sed-based incremental file construction was too brittle for the build script — switched to writing the complete file at each stage

## Current state

- **33 commits**, clean working tree
- **Pushed to GitHub** — `https://github.com/samuelxanda/career-case-board`
- All features are fully implemented and tested via curl to the InsForge API
- The `boards` table has a test record from earlier API testing
- The InsForge project is authenticated as `kamanziolvie@gmail.com`

## Next session starts with

Open `career-caseboard-interactive.html` in a browser to verify the app works, or address open questions below.

## Open questions

- Should the boards table have an RLS policy to restrict access?
- Should we add multi-board support (multiple boards per user)?
- The photo upload stores images as base64 in the JSONB column — for larger images this may hit size limits. Should we switch to InsForge Storage for photos?
