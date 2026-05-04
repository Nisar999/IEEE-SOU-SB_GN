# Cesium Migration Design: IEEE SOU SB Global Connect

Date: 2026-04-24
Status: Approved for implementation
Owner: AI coding assistant + project owner

## Goal

Replace the current `react-globe.gl` implementation with a CesiumJS-based globe while preserving current UX and adding advanced Cesium capabilities. The migration must work without a Cesium ion token and automatically unlock enhanced layers once a token is configured.

## Scope

### In scope

- Preserve existing globe UX:
  - Intro camera sequence (SOU -> India -> Global)
  - Pulsing SOU highlight
  - Clickable alumni markers with hover and selection states
  - Existing alumni card behavior on point selection
- Migrate rendering engine to CesiumJS
- Add progressive Cesium enhancements:
  - Terrain (token-enabled)
  - OSM buildings first, custom 3D tiles later
  - Timeline playback/filter by alumni year
- Add graceful fallback behavior when token or premium providers are unavailable

### Out of scope

- Backend data-model redesign
- Rewriting non-globe pages/components
- Immediate custom 3D tiles production pipeline

## Design Principles

- UX continuity first: users should not lose current interaction quality.
- Progressive enhancement: core features must run without token; premium features activate when available.
- Bounded modules: Cesium-specific logic isolated into focused hooks/components.
- Failure-safe behavior: provider failures degrade gracefully, never crash globe view.

## Architecture

Keep page-level wiring unchanged and replace globe internals with Cesium-focused modules.

- `src/components/GlobeView.jsx`
  - Becomes Cesium-backed implementation while preserving external props:
    - `alumni`
    - `onIntroDone`
- New focused modules:
  - `src/components/cesium/CesiumViewer.jsx`
    - Creates/owns Cesium Viewer lifecycle
    - Initializes imagery/terrain/provider stack
  - `src/components/cesium/useCesiumIntro.js`
    - Runs one-time intro camera choreography
    - Handles progressive marker reveal timing
  - `src/components/cesium/useAlumniEntities.js`
    - Maps alumni data to Cesium entities
    - Manages hover/select state + click handlers
  - `src/components/cesium/useSOUHighlight.js`
    - Renders animated pulse/ring around SOU coordinates
  - `src/components/cesium/useTimelinePlayback.js`
    - Binds Cesium clock/timeline controls to year filtering
  - `src/components/cesium/cesiumConfig.js`
    - Token detection and provider fallback policy

## Data Flow

1. `GlobeView` receives `alumni`.
2. `CesiumViewer` initializes engine and returns viewer instance.
3. `useCesiumIntro` disables interactions and executes intro sequence.
4. `useAlumniEntities` renders entities based on reveal phase and current timeline filter.
5. User interactions update local selection/hover state.
6. Selection state drives `AlumniCard` visibility and camera fly-to.
7. Timeline controls (if year data is present) update visible alumni range.

## UX Behavior Mapping

### Preserved behavior

- Intro steps and pacing remain equivalent:
  1. SOU close-up
  2. India frame
  3. Global frame + idle motion
- Marker interactions:
  - Hover: cursor change + visual emphasis
  - Select: camera fly-to + card open
  - Background click: deselect + reset global view
- SOU highlight remains persistent and animated.

### Enhanced behavior

- Timeline playback for year-based filtering (if year data exists).
- Optional terrain/buildings quality boost with token.
- Replay intro hook for future UI control.

## Token and Provider Strategy

Environment variable:

- `VITE_CESIUM_ION_TOKEN` (optional)

Behavior:

- If token is present:
  - Set `Cesium.Ion.defaultAccessToken`
  - Enable world terrain
  - Load OSM buildings layer
- If token is missing:
  - Use fallback globe/imagery configuration that still supports core interactions
  - Show small non-blocking info notice that enhanced layers are available with token

Failure cases:

- Token invalid
- Terrain/tiles provider load fails
- Network timeouts

All should degrade to core globe with markers and interaction preserved.

## 3D Tiles Roadmap

Phase now:

- Enable Cesium OSM buildings when token available.

Phase later:

- Swap in custom 3D tileset source via config (no major component rewrite).

Contract:

- Keep layer loader abstracted behind `cesiumConfig.js` to allow low-risk provider replacement.

## Timeline Design

Data assumptions:

- Preferred source field: `graduationYear` (or a mapped equivalent).

Rules:

- If sufficient year data exists:
  - Show timeline controls
  - Support scrub + autoplay
  - Filter entity visibility by selected year/range
- If year data is missing/insufficient:
  - Hide timeline UI
  - Default to all entities visible

## Error Handling

- Viewer initialization errors show a clear fallback message instead of blank screen.
- Token-only feature failures are logged and silently downgraded.
- Entity-creation guards skip invalid coordinate records (lat/lng missing or malformed).
- Cleanup on unmount to avoid memory leaks and stale event handlers.

## Performance Strategy

- Batch entity creation and prefer primitive updates over full rebuilds when possible.
- Throttle hover updates to avoid noisy re-renders.
- Keep billboard/point sizing simple and data-driven.
- Add clustering toggle option if marker density becomes heavy in large datasets.

## Rollout Plan

### Phase 1: Core parity migration

- Install Cesium dependencies and wire static assets config.
- Replace globe engine while preserving UX and alumni card flows.
- Verify intro, selection, hover, deselect parity.

### Phase 2: Progressive enhancements

- Add token-aware terrain and OSM buildings.
- Add timeline controls and year filtering.

### Phase 3: Stabilization and polish

- Refine visual styling and interaction smoothness.
- Harden fallback messaging and provider retry paths.
- Prepare hooks for future custom 3D tiles swap.

## Verification Plan

Required commands:

- `npm run dev`
- `npm run build`
- `npm run lint`

Manual checks:

- Intro runs once and ends in interactive mode.
- Clicking a marker opens card and flies camera to target.
- Clicking empty globe deselects and resets.
- Hover affordances behave correctly.
- Without token: app still fully usable.
- With token: terrain/buildings activate.
- Timeline appears only when year data is available and filters entities correctly.

## Risks and Mitigations

- Cesium bundle/config complexity
  - Mitigation: isolate initialization logic in `CesiumViewer` + config module.
- UX regressions during migration
  - Mitigation: parity-first phase and side-by-side behavior checklist.
- Missing/dirty alumni year data for timeline
  - Mitigation: graceful no-timeline mode with explicit gating.

## Success Criteria

- Globe rendering fully migrated to Cesium.
- Existing interaction UX remains intact or better.
- App works without token and enhances automatically with token.
- OSM buildings path in place now; custom tile swap path clearly prepared.
