# Claude handoff — Courtside next work

Updated: 2026-12-26

## Priority 1 — Import the Courtside music library

- Source folder in the user's Dropbox: `/music for courtside`.
- The currently staged folder contains 43 MP3 files, approximately 206.2 MiB. This is only a partial upload of the user's larger music collection (originally described as approximately 1.5 GB); do not treat it as the complete library.
- Import the available tracks into durable app storage/CDN (prefer the existing project storage if configured; otherwise evaluate Vercel Blob or Supabase Storage). Do not commit MP3 binaries to the Git repository or bundle the audio into the Vite client build.
- Build a metadata manifest (track title, artist where parseable, storage URL/key, duration if available, file size) and use streamed audio URLs rather than downloading the entire library on initial page load.
- Add the soundtrack/music experience to Courtside with a browsable track list, search, play/pause, next/previous, queue, volume, and clear loading/error states. Keep playback optional and avoid autoplay with sound.
- Preserve original filenames as a fallback; don't invent artist/title metadata when it cannot be parsed.
- Confirm storage permissions, access model, and whether the tracks may be made available to other users before making the library publicly accessible. The Dropbox folder is the source for this handoff; Claude must use the connected Dropbox access or ask the user for an accessible transfer if it cannot read it.

## Priority 2 — Optimize the game, especially MyTeam

Treat MyTeam as the main performance target. Profile before changing code, identify the actual bottlenecks, and verify improvements on desktop and mobile.

- Inspect MyTeam rendering, card collections, lineup/roster views, filters, inventory/gallery, and navigation for unnecessary full-page rerenders and expensive derived calculations.
- Memoize stable card/player components and expensive selectors; keep state local to the smallest relevant components; avoid recreating large arrays/objects and callbacks on every render.
- Virtualize or paginate large card galleries and long lists. Load card art and other media lazily, with correctly sized thumbnails and caching.
- Avoid duplicate data requests and repeated parsing/calculation. Cache reusable player/card metadata and derived ratings; invalidate cache when the underlying data changes.
- Keep animations and effects lightweight, clean up subscriptions/timers/listeners, and avoid creating excessive WebGL contexts or large media payloads.
- Preserve gameplay and collection correctness. Do not replace real functionality with mock data or remove existing MyTeam features to make the UI appear faster.
- Test key MyTeam flows after each optimization: opening the mode, gallery browsing, card selection, lineup management, CPU matchups, auto-pick, auto-sell, watch mode, and returning to the main app. Check mobile touch performance as well as desktop.

## Existing MyTeam feature work to preserve

- Card gallery showing every card; unowned cards are dimmed and still display their names.
- CPU opponents that the user can play against.
- Auto-pick for lineup/selection workflows.
- Auto-sell and watch mode.
- Keep the existing Road to the Ring and previously requested MyTeam improvements intact.

## Delivery expectations

- Work in small, measurable changes and report what was profiled, what changed, and before/after results where possible.
- Run the production build and relevant tests after changes.
- Do not claim the music is integrated until the files are actually uploaded to the chosen storage, the manifest resolves, and playback has been tested in Courtside.
