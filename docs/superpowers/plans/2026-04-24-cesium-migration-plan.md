# Cesium Globe Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current `react-globe.gl` globe with a CesiumJS implementation that preserves existing UX and adds token-aware advanced features (terrain, OSM buildings, timeline filtering).

**Architecture:** Keep `Home` and `AlumniCard` flows unchanged, replace `GlobeView` internals with Cesium-specific modules, and gate premium Cesium layers behind optional `VITE_CESIUM_ION_TOKEN` with graceful fallback. Build in phases: parity first, upgrades second, polish/guardrails third.

**Tech Stack:** React 19, Vite 8, CesiumJS, Tailwind CSS, Vitest + React Testing Library

---

## File Structure

- Create: `ieee-sou-sb-global-connect/src/components/cesium/CesiumViewer.jsx`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/cesiumConfig.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useCesiumIntro.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useAlumniEntities.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useSOUHighlight.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useTimelinePlayback.js`
- Modify: `ieee-sou-sb-global-connect/src/components/GlobeView.jsx`
- Modify: `ieee-sou-sb-global-connect/package.json`
- Modify: `ieee-sou-sb-global-connect/vite.config.js`
- Modify: `ieee-sou-sb-global-connect/src/index.css` (Cesium widget css import location if needed)
- Modify: `ieee-sou-sb-global-connect/.env.example`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/cesiumConfig.test.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/timelineFilter.test.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/alumniEntityMapper.test.js`

### Task 1: Testing + Cesium Tooling Foundation

**Files:**
- Modify: `ieee-sou-sb-global-connect/package.json`
- Modify: `ieee-sou-sb-global-connect/vite.config.js`
- Modify: `ieee-sou-sb-global-connect/.env.example`

- [ ] **Step 1: Write the failing test for token policy helper**

```js
import { describe, expect, it } from 'vitest'
import { resolveCesiumTokenState } from '../cesiumConfig'

describe('resolveCesiumTokenState', () => {
  it('returns disabled when token is missing', () => {
    expect(resolveCesiumTokenState('')).toEqual({ enabled: false, token: null })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/cesium/__tests__/cesiumConfig.test.js`
Expected: FAIL because test tooling and/or module does not exist.

- [ ] **Step 3: Add minimal tooling and environment contract**

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

```env
VITE_CESIUM_ION_TOKEN=
```

- [ ] **Step 4: Run test to verify setup reaches expected failing module error**

Run: `npm run test -- src/components/cesium/__tests__/cesiumConfig.test.js`
Expected: FAIL with missing export/module (not test runner failure).

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/package.json ieee-sou-sb-global-connect/vite.config.js ieee-sou-sb-global-connect/.env.example
git commit -m "chore: add cesium-ready test and env scaffolding"
```

### Task 2: Cesium Config Layer (Token + Fallback)

**Files:**
- Create: `ieee-sou-sb-global-connect/src/components/cesium/cesiumConfig.js`
- Test: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/cesiumConfig.test.js`

- [ ] **Step 1: Write failing tests for token normalization**

```js
import { describe, expect, it } from 'vitest'
import { resolveCesiumTokenState } from '../cesiumConfig'

describe('resolveCesiumTokenState', () => {
  it('enables when token contains non-whitespace characters', () => {
    expect(resolveCesiumTokenState(' abc ')).toEqual({ enabled: true, token: 'abc' })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/cesium/__tests__/cesiumConfig.test.js`
Expected: FAIL because function behavior is not implemented yet.

- [ ] **Step 3: Implement minimal config helpers**

```js
export function resolveCesiumTokenState(rawToken) {
  const token = typeof rawToken === 'string' ? rawToken.trim() : ''
  return token ? { enabled: true, token } : { enabled: false, token: null }
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm run test -- src/components/cesium/__tests__/cesiumConfig.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/src/components/cesium/cesiumConfig.js ieee-sou-sb-global-connect/src/components/cesium/__tests__/cesiumConfig.test.js
git commit -m "feat: add cesium token resolution and fallback policy helpers"
```

### Task 3: Alumni Mapping + Timeline Filtering Logic

**Files:**
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useAlumniEntities.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useTimelinePlayback.js`
- Test: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/timelineFilter.test.js`
- Test: `ieee-sou-sb-global-connect/src/components/cesium/__tests__/alumniEntityMapper.test.js`

- [ ] **Step 1: Write failing tests for year filter behavior**

```js
import { describe, expect, it } from 'vitest'
import { filterAlumniByYear } from '../useTimelinePlayback'

describe('filterAlumniByYear', () => {
  it('filters only entries at or below target year', () => {
    const rows = [{ graduationYear: 2020 }, { graduationYear: 2023 }]
    expect(filterAlumniByYear(rows, 2020)).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm run test -- src/components/cesium/__tests__/timelineFilter.test.js`
Expected: FAIL (missing function).

- [ ] **Step 3: Implement minimal pure helpers first**

```js
export function filterAlumniByYear(alumni, maxYear) {
  if (!Number.isFinite(maxYear)) return alumni
  return alumni.filter((item) => !Number.isFinite(item.graduationYear) || item.graduationYear <= maxYear)
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm run test -- src/components/cesium/__tests__/timelineFilter.test.js src/components/cesium/__tests__/alumniEntityMapper.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/src/components/cesium/useTimelinePlayback.js ieee-sou-sb-global-connect/src/components/cesium/useAlumniEntities.js ieee-sou-sb-global-connect/src/components/cesium/__tests__/timelineFilter.test.js ieee-sou-sb-global-connect/src/components/cesium/__tests__/alumniEntityMapper.test.js
git commit -m "feat: add test-covered timeline and alumni entity mappers"
```

### Task 4: Cesium Viewer + Intro + SOU Pulse Modules

**Files:**
- Create: `ieee-sou-sb-global-connect/src/components/cesium/CesiumViewer.jsx`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useCesiumIntro.js`
- Create: `ieee-sou-sb-global-connect/src/components/cesium/useSOUHighlight.js`

- [ ] **Step 1: Write failing smoke test for intro step scheduler helper**

```js
import { describe, expect, it } from 'vitest'
import { buildIntroSteps } from '../useCesiumIntro'

describe('buildIntroSteps', () => {
  it('returns SOU, India, Global sequence', () => {
    expect(buildIntroSteps().map((s) => s.id)).toEqual(['sou', 'india', 'global'])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/cesium/__tests__/introSteps.test.js`
Expected: FAIL (helper not defined).

- [ ] **Step 3: Implement viewer and intro primitives**

```js
export function buildIntroSteps() {
  return [{ id: 'sou' }, { id: 'india' }, { id: 'global' }]
}
```

- [ ] **Step 4: Run tests and app smoke checks**

Run:
- `npm run test -- src/components/cesium/__tests__/introSteps.test.js`
- `npm run dev`
Expected: tests pass; viewer initializes without crash.

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/src/components/cesium/CesiumViewer.jsx ieee-sou-sb-global-connect/src/components/cesium/useCesiumIntro.js ieee-sou-sb-global-connect/src/components/cesium/useSOUHighlight.js ieee-sou-sb-global-connect/src/components/cesium/__tests__/introSteps.test.js
git commit -m "feat: add cesium viewer intro and sou pulse modules"
```

### Task 5: Integrate New GlobeView and Preserve UX Contract

**Files:**
- Modify: `ieee-sou-sb-global-connect/src/components/GlobeView.jsx`
- Modify: `ieee-sou-sb-global-connect/src/pages/Home.jsx` (only if prop/handler wiring changes)

- [ ] **Step 1: Write failing integration test for selection flow helper**

```js
import { describe, expect, it } from 'vitest'
import { nextSelectionState } from '../GlobeView'

describe('nextSelectionState', () => {
  it('clears selected alumni on background click', () => {
    expect(nextSelectionState({ linkedin: 'x' }, null)).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/__tests__/globeSelection.test.js`
Expected: FAIL (helper not exported).

- [ ] **Step 3: Implement minimal integration with Cesium modules**

```js
export function nextSelectionState(current, clickedEntity) {
  return clickedEntity ? clickedEntity : null
}
```

- [ ] **Step 4: Run test + build + lint**

Run:
- `npm run test`
- `npm run lint`
- `npm run build`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/src/components/GlobeView.jsx ieee-sou-sb-global-connect/src/pages/Home.jsx
git commit -m "feat: migrate globe view to cesium with preserved alumni interactions"
```

### Task 6: Final Hardening and Manual Verification

**Files:**
- Modify: `ieee-sou-sb-global-connect/src/components/cesium/CesiumViewer.jsx`
- Modify: `ieee-sou-sb-global-connect/src/components/GlobeView.jsx`
- Modify: `ieee-sou-sb-global-connect/README.md`

- [ ] **Step 1: Add failing tests for fallback notice visibility policy**

```js
import { describe, expect, it } from 'vitest'
import { shouldShowEnhancementNotice } from '../cesiumConfig'

describe('shouldShowEnhancementNotice', () => {
  it('shows notice when token is unavailable', () => {
    expect(shouldShowEnhancementNotice({ enabled: false })).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/cesium/__tests__/cesiumConfig.test.js`
Expected: FAIL (helper missing).

- [ ] **Step 3: Implement minimal hardening + docs**

```js
export function shouldShowEnhancementNotice(tokenState) {
  return !tokenState?.enabled
}
```

- [ ] **Step 4: Run full verification**

Run:
- `npm run test`
- `npm run lint`
- `npm run build`
Expected: PASS with clean output.

Manual:
- verify intro sequence
- verify alumni card open/close
- verify background click deselect
- verify app behavior without token

- [ ] **Step 5: Commit**

```bash
git add ieee-sou-sb-global-connect/src/components/cesium/CesiumViewer.jsx ieee-sou-sb-global-connect/src/components/cesium/cesiumConfig.js ieee-sou-sb-global-connect/README.md
git commit -m "chore: harden cesium fallback behavior and document token setup"
```
