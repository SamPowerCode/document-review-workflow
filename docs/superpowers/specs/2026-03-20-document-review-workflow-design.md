# Document Review Workflow — Design Spec

**Date:** 2026-03-20
**Stack:** React 18 + Vite + `@daltonr/pathwrite-react` (v0.1.5)
**Scope:** Single-user demo of a generic document review workflow

---

## Overview

A sample multi-step document review workflow built with `@daltonr/pathwrite-react`. The app demonstrates:
- `<PathShell>` for structural chrome (progress bar, navigation)
- `usePathContext<T>()` inside step components for typed data reads/writes
- `startSubPath()` for stack-based rejection → revision → re-review loop

---

## Data Model

```ts
// src/types.ts
type DocumentData = {
  title: string
  content: string
  rejectionReason?: string
  revisionCount: number
}
```

---

## Path Structure

### Main Path (`documentPath.ts`)
Linear, 3 steps:

```
upload → review → approved
```

| Step ID    | Title              | Description                          |
|------------|--------------------|--------------------------------------|
| `upload`   | Upload Document    | User provides document title + body  |
| `review`   | Review Document    | Read-only view; Approve or Reject    |
| `approved` | Document Approved  | Success screen                       |

### Reject Sub-Path (`rejectPath.ts`)
Triggered from `review` via `startSubPath()`. 2 steps:

```
reject-reason → revision  →  (completes, stack pops back to review)
```

| Step ID         | Title           | Description                                      |
|-----------------|-----------------|--------------------------------------------------|
| `reject-reason` | Rejection Reason| Reviewer enters reason; stored to `rejectionReason` |
| `revision`      | Revise Document | Editable content pre-filled from current data; submit increments `revisionCount` |

---

## Component Structure

```
src/
  App.tsx                  — mounts <PathShell> with path definition + step map
  types.ts                 — DocumentData type
  paths/
    documentPath.ts        — main path definition
    rejectPath.ts          — rejection sub-path definition
  steps/
    UploadStep.tsx         — title input + content textarea
    ReviewStep.tsx         — read-only viewer + Approve / Reject buttons
    ApprovedStep.tsx       — success screen showing title + revision count
    RejectReasonStep.tsx   — rejection reason textarea
    RevisionStep.tsx       — editable content pre-filled with current content
```

### Interaction Pattern

Every step component:
1. Calls `usePathContext<DocumentData>()` to get `snapshot`, `next()`, `setData()`, and `startSubPath()`
2. Reads typed data from `snapshot.data`
3. Writes to shared data via `setData(key, value)`
4. Advances via `next()` or branches via `startSubPath(rejectPath)`

`App.tsx` passes an `onComplete` callback to `PathShell` that logs the final `DocumentData` to the console (sufficient for a demo).

---

## Branching Logic

`ReviewStep` is the **single branching point**:

```
Approve clicked  →  next()                      →  approved step
Reject clicked   →  startSubPath(rejectPath)    →  reject-reason step
```

When the reject sub-path completes (after `revision`), pathwrite's stack automatically returns to `review`. No custom routing logic is required.

---

## Validation

Minimal, inline — no async:

| Step              | Guard                                                      |
|-------------------|------------------------------------------------------------|
| `UploadStep`      | Next disabled until `title` and `content` are non-empty    |
| `RejectReasonStep`| Next disabled until `rejectionReason` is non-empty         |
| `RevisionStep`    | Next disabled until `content` differs from pre-filled value|

---

## Styling

- Import `@daltonr/pathwrite-react/styles.css` for shell chrome (progress bar, nav buttons)
- Single `App.css` for step content: centered card (~400px wide), label/input spacing
- Use `--pw-color-primary` CSS custom property to set accent color
- No other theming or component library required

---

## Project Setup

- **Scaffolding:** Vite + React 18 + TypeScript (`npm create vite@latest`)
- **Dependencies:** `@daltonr/pathwrite-react@^0.1.5`
- **Entry:** `npm run dev`
- **No tests** — this is a demo/sample application

---

## Out of Scope

- Authentication or multi-user roles
- File upload (document content is plain text for demo purposes)
- Persistence (state lives in pathwrite's in-memory engine only)
- Email notifications or external API calls
