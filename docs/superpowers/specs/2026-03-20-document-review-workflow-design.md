# Document Review Workflow — Design Spec

**Date:** 2026-03-20
**Stack:** React 18 + Vite + `@daltonr/pathwrite-react` (v0.1.5, publicly available on npm)
**Scope:** Single-user demo of a generic document review workflow

---

## Overview

A sample multi-step document review workflow built with `@daltonr/pathwrite-react`. The app demonstrates:
- `<PathShell>` for structural chrome (progress bar, navigation); it is self-contained and creates its own `PathProvider` internally — no separate `PathProvider` wrapper is needed
- `usePathContext<T>()` inside step components for typed data reads/writes
- `startSubPath()` for stack-based rejection → revision → re-review loop, with explicit data merging via `onSubPathComplete`

---

## Data Model

```ts
// src/types.ts
export type DocumentData = {
  title: string
  content: string
  rejectionReason?: string
  revisionCount: number
}
```

**Initial values** passed to `PathShell` as `initialData`:
```ts
const initialData: DocumentData = {
  title: '',
  content: '',
  rejectionReason: undefined,
  revisionCount: 0,
}
```

`revisionCount` starts at `0` and is incremented in `RevisionStep` via:
```ts
setData('revisionCount', (snapshot.data.revisionCount ?? 0) + 1)
```

`rejectionReason` is overwritten on each rejection cycle — storing only the most recent reason is intentional for this demo.

---

## Path Structure

### Main Path (`documentPath.ts`)
Linear, 3 steps. The `review` step includes an `onSubPathComplete` hook that merges sub-path data back into the parent:

```
upload → review (with onSubPathComplete) → approved
```

```ts
// paths/documentPath.ts
import type { PathDefinition } from '@daltonr/pathwrite-core'
import type { DocumentData } from '../types'

export const documentPath: PathDefinition<DocumentData> = {
  id: 'document-review',
  steps: [
    { id: 'upload', title: 'Upload Document' },
    {
      id: 'review',
      title: 'Review Document',
      onSubPathComplete: (parentData, subPathData) => ({
        ...parentData,
        rejectionReason: subPathData.rejectionReason ?? parentData.rejectionReason,
        content: subPathData.content ?? parentData.content,
        revisionCount: subPathData.revisionCount ?? parentData.revisionCount,
      }),
    },
    { id: 'approved', title: 'Document Approved' },
  ],
}
```

| Step ID    | Title              | Description                                          |
|------------|--------------------|------------------------------------------------------|
| `upload`   | Upload Document    | User provides document title + body                  |
| `review`   | Review Document    | Displays title + content read-only; Approve or Reject|
| `approved` | Document Approved  | Success screen                                       |

### Reject Sub-Path (`rejectPath.ts`)
Triggered from `review` via `startSubPath(rejectPath, snapshot.data)`. The current parent data is passed as `initialData` so sub-path steps (especially `RevisionStep`) can read pre-existing `content`.

```
reject-reason → revision  →  (sub-path completes; onSubPathComplete on review merges data back)
```

```ts
// paths/rejectPath.ts
import type { PathDefinition } from '@daltonr/pathwrite-core'
import type { DocumentData } from '../types'

export const rejectPath: PathDefinition<DocumentData> = {
  id: 'reject-sub-path',
  steps: [
    {
      id: 'reject-reason',
      title: 'Rejection Reason',
      canMoveNext: (data) => !!data.rejectionReason?.trim(),
    },
    {
      id: 'revision',
      title: 'Revise Document',
    },
  ],
}
```

Per `@daltonr/pathwrite-core`: each path maintains its own isolated data store. Sub-path writes do not automatically propagate to the parent — the parent `review` step's `onSubPathComplete` hook is responsible for merging desired fields back.

| Step ID         | Title            | Description                                                                            |
|-----------------|------------------|----------------------------------------------------------------------------------------|
| `reject-reason` | Rejection Reason | Textarea for rejection reason; stored to `rejectionReason`; overwrites previous        |
| `revision`      | Revise Document  | `title` read-only; `content` editable, pre-filled from `snapshot.data.content`; submit increments `revisionCount` |

---

## Component Structure

```
src/
  App.tsx                  — mounts <PathShell> with path definition + step map (all 5 steps)
  types.ts                 — DocumentData type
  paths/
    documentPath.ts        — main path definition (includes onSubPathComplete on review step)
    rejectPath.ts          — rejection sub-path definition
  steps/
    UploadStep.tsx         — title input + content textarea
    ReviewStep.tsx         — read-only title + content + Approve / Reject buttons
    ApprovedStep.tsx       — success screen showing title + revision summary
    RejectReasonStep.tsx   — rejection reason textarea
    RevisionStep.tsx       — read-only title + editable content textarea
```

### App.tsx `steps` prop

`PathShell` renders `steps[snapshot.stepId]` for whichever step is active, whether from the main path or the sub-path. All 5 step IDs must be present in the single `steps` map, and values must be pre-rendered `ReactNode` (JSX elements), not bare component references:

```tsx
<PathShell
  path={documentPath}
  initialData={initialData}
  onComplete={(data) => console.log('Workflow complete:', data)}
  steps={{
    upload: <UploadStep />,
    review: <ReviewStep />,
    approved: <ApprovedStep />,
    'reject-reason': <RejectReasonStep />,
    revision: <RevisionStep />,
  }}
/>
```

### Interaction Pattern

Every step component:
1. Calls `usePathContext<DocumentData>()` — returns `{ snapshot, next, setData, startSubPath, ... }`
2. Guards against `snapshot === null` before reading `snapshot.data` (can render `null` or a loading state; in practice `autoStart: true` fires before the first paint but a null check is required for TypeScript correctness)
3. Reads typed data from `snapshot.data`
4. Writes to shared data via `setData(key, value)`
5. Advances via `next()` or branches via `startSubPath(rejectPath, snapshot.data)`

`App.tsx` passes an `onComplete` callback to `PathShell` that logs the final `DocumentData` to the console.

---

## Branching Logic

`ReviewStep` is the **single branching point**:

```
Approve clicked  →  next()                                      →  approved step
Reject clicked   →  startSubPath(rejectPath, snapshot.data)     →  reject-reason step
```

When the reject sub-path completes (after `revision`), pathwrite pops the stack and fires `onSubPathComplete` on the `review` step, merging sub-path data back into the parent. The engine then resumes at `review` with updated data.

---

## Validation

Guards are implemented at two levels:
- **Path definition level** (`canMoveNext` in the step object) — engine-enforced; `PathShell` derives `snapshot.canMoveNext` from this
- **UI level** — Next/Submit button `disabled` when `!snapshot.canMoveNext`

| Step              | `canMoveNext` guard                                               |
|-------------------|-------------------------------------------------------------------|
| `UploadStep`      | `title.trim() !== '' && content.trim() !== ''` (defined inline in component, button disabled when false) |
| `RejectReasonStep`| `!!data.rejectionReason?.trim()` (defined in `rejectPath.ts` step definition) |
| `RevisionStep`    | UI-only: button disabled until `content` differs from its initial pre-filled value |

`UploadStep` and `RevisionStep` use UI-level disabling (no `canMoveNext` hook) since their guards depend on local component state that hasn't been committed to `setData` yet. `RejectReasonStep` uses a path-definition hook since the value is committed on each keystroke.

---

## Styling

- Import `@daltonr/pathwrite-react/styles.css` for shell chrome (progress bar, nav buttons)
- Single `App.css` for step content: centered card (~400px wide), label/input spacing
- Declare `--pw-color-primary` on `:root` in `index.css` to set the accent color
- No other theming or component library required

### `ApprovedStep` display edge case

- `revisionCount === 0` → display "Approved on first review"
- `revisionCount > 0` → display "Approved after N revision(s)"

Both paths display `snapshot.data.title` as a heading.

---

## Project Setup

- **Scaffolding:** Vite + React 18 + TypeScript (`npm create vite@latest`)
- **Package:** `@daltonr/pathwrite-react@^0.1.5` — available on the public npm registry
- **Entry:** `npm run dev`
- **No tests** — this is a demo/sample application

---

## Out of Scope

- Authentication or multi-user roles
- File upload (document content is plain text for demo purposes)
- Persistence (state lives in pathwrite's in-memory engine only)
- Email notifications or external API calls
- History of rejection reasons across multiple cycles
