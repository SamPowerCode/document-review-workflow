# Document Review Workflow Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-user demo document review workflow using `@daltonr/pathwrite-react`'s `PathShell` and `usePathContext` with a reject → revise → re-review loop via sub-paths.

**Architecture:** A Vite + React 18 + TypeScript app where `<PathShell>` owns the progress bar and navigation chrome. Five focused step components each call `usePathContext<DocumentData>()` to read/write typed workflow state. The reject sub-path is stack-based: `ReviewStep` calls `startSubPath(rejectPath, snapshot.data)`, and the parent `review` step's `onSubPathComplete` hook merges sub-path data back when revision completes.

**Tech Stack:** Vite 5, React 18, TypeScript, `@daltonr/pathwrite-react@^0.1.5`

---

## Chunk 1: Scaffold, Types, and Path Definitions

### Task 1: Scaffold the Vite project

**Files:**
- Modify: `package.json` (created by Vite)
- Modify: `src/main.tsx` (created by Vite — keep as-is)
- Modify: `index.html` (created by Vite — keep as-is)
- Delete: `src/App.tsx`, `src/App.css`, `src/index.css` (will be replaced in later tasks)

- [ ] **Step 1: Run Vite scaffold in the project root**

```bash
cd /home/sam/projects/AI/document-review-workflow
npm create vite@latest . -- --template react-ts
```

When prompted "Current directory is not empty. Remove existing files and continue?", type `y` and press Enter. This will scaffold a standard Vite + React + TypeScript project. The existing `README.md` and `docs/` directory will be preserved (Vite only removes conflicting files).

- [ ] **Step 2: Verify scaffold succeeded**

```bash
ls src/
```

Expected output includes: `App.tsx  App.css  index.css  main.tsx  assets/  vite-env.d.ts`

- [ ] **Step 3: Install base dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 4: Verify dev server starts**

```bash
npm run dev -- --port 5173 &
sleep 3
curl -s http://localhost:5173 | head -5
kill %1
```

Expected: HTML response containing `<title>Vite + React + TS</title>` (or similar).

- [ ] **Step 5: Commit scaffold**

```bash
git add -A
git commit -m "feat: scaffold Vite + React + TypeScript project"
```

---

### Task 2: Install `@daltonr/pathwrite-react` and clean up defaults

**Files:**
- Modify: `package.json`
- Delete: `src/assets/react.svg`, `public/vite.svg`
- Delete contents of: `src/App.css` (will be replaced), `src/index.css` (will be replaced)

- [ ] **Step 1: Install the pathwrite package**

```bash
npm install @daltonr/pathwrite-react@^0.1.5
```

Expected: Package added to `package.json` dependencies, no peer dependency warnings (requires React ≥ 18 which is satisfied).

- [ ] **Step 2: Verify the package installed correctly**

```bash
ls node_modules/@daltonr/pathwrite-react/
```

Expected output includes: `dist/` or similar build output, `package.json`, and a `styles.css` file.

- [ ] **Step 3: Remove default Vite boilerplate assets**

```bash
rm src/assets/react.svg public/vite.svg
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: install @daltonr/pathwrite-react, remove default assets"
```

---

### Task 3: Create the `DocumentData` type

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Create `src/types.ts`**

```ts
// src/types.ts
export type DocumentData = {
  title: string
  content: string
  rejectionReason?: string
  revisionCount: number
}
```

- [ ] **Step 2: Verify TypeScript accepts the type**

```bash
npx tsc --noEmit
```

Expected: No errors. (Any errors at this stage are from existing Vite boilerplate referencing the deleted `react.svg` — those will be resolved when `App.tsx` is replaced in Chunk 2.)

- [ ] **Step 3: Commit**

```bash
git add src/types.ts
git commit -m "feat: add DocumentData type"
```

---

### Task 4: Create path definitions

**Files:**
- Create: `src/paths/documentPath.ts`
- Create: `src/paths/rejectPath.ts`

- [ ] **Step 1: Create `src/paths/documentPath.ts`**

This defines the main 3-step path. The `review` step includes an `onSubPathComplete` hook that merges the sub-path's final data (revised content, rejection reason, updated revision count) back into the parent store. Without this hook, sub-path writes are silently discarded.

```ts
// src/paths/documentPath.ts
import type { PathDefinition } from '@daltonr/pathwrite-core'
import type { DocumentData } from '../types'

export const documentPath: PathDefinition<DocumentData> = {
  id: 'document-review',
  steps: [
    {
      id: 'upload',
      title: 'Upload Document',
    },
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
    {
      id: 'approved',
      title: 'Document Approved',
    },
  ],
}
```

- [ ] **Step 2: Create `src/paths/rejectPath.ts`**

This defines the 2-step rejection sub-path. The `reject-reason` step declares a `canMoveNext` guard in the path definition (engine-enforced) since the rejection reason is committed to data on every keystroke. `revision` has no engine-level guard — the `RevisionStep` component handles its own UI-level disable.

```ts
// src/paths/rejectPath.ts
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

- [ ] **Step 3: Verify TypeScript accepts both files**

```bash
npx tsc --noEmit 2>&1 | grep -v "App.tsx\|react.svg"
```

Expected: No errors from the path files. (Remaining errors, if any, will be from the default Vite `App.tsx` which is replaced in Chunk 2.)

- [ ] **Step 4: Commit**

```bash
git add src/paths/
git commit -m "feat: add main path and reject sub-path definitions"
```

---

## Chunk 2: Step Components, App Wiring, and Styling

### Task 5: Create `UploadStep` and `ReviewStep`

**Files:**
- Create: `src/steps/UploadStep.tsx`
- Create: `src/steps/ReviewStep.tsx`

- [ ] **Step 1: Create `src/steps/UploadStep.tsx`**

Validation is UI-level only: the Submit button is disabled until both `title` and `content` are non-empty. Values are written to the path data on every keystroke via `setData`. The `snapshot` null check is required for TypeScript — in practice `autoStart: true` means `snapshot` is non-null before the first paint, but we must guard.

```tsx
// src/steps/UploadStep.tsx
import { usePathContext } from '@daltonr/pathwrite-react'
import type { DocumentData } from '../types'

export function UploadStep() {
  const { snapshot, setData, next } = usePathContext<DocumentData>()
  if (!snapshot) return null

  const { title, content } = snapshot.data
  const canSubmit = title.trim() !== '' && content.trim() !== ''

  return (
    <div className="step">
      <div className="field-group">
        <label htmlFor="title">Document Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setData('title', e.target.value)}
          placeholder="Enter document title"
        />
      </div>
      <div className="field-group">
        <label htmlFor="content">Document Content</label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setData('content', e.target.value)}
          placeholder="Enter document content"
          rows={8}
        />
      </div>
      <div className="step-actions">
        <button onClick={next} disabled={!canSubmit} className="primary-btn">
          Submit for Review
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/steps/ReviewStep.tsx`**

`ReviewStep` is the single branching point. Approve calls `next()` to advance to the `approved` step. Reject calls `startSubPath(rejectPath, snapshot.data)` — passing current parent data as the sub-path's initial state so `RevisionStep` can pre-fill the existing content.

```tsx
// src/steps/ReviewStep.tsx
import { usePathContext } from '@daltonr/pathwrite-react'
import { rejectPath } from '../paths/rejectPath'
import type { DocumentData } from '../types'

export function ReviewStep() {
  const { snapshot, next, startSubPath } = usePathContext<DocumentData>()
  if (!snapshot) return null

  const { title, content } = snapshot.data

  return (
    <div className="step">
      <h2 className="document-title">{title}</h2>
      <div className="document-content">{content}</div>
      <div className="step-actions review-actions">
        <button
          onClick={() => startSubPath(rejectPath, snapshot.data)}
          className="reject-btn"
        >
          Reject
        </button>
        <button onClick={next} className="primary-btn">
          Approve
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/steps/UploadStep.tsx src/steps/ReviewStep.tsx
git commit -m "feat: add UploadStep and ReviewStep components"
```

---

### Task 6: Create `RejectReasonStep`, `RevisionStep`, and `ApprovedStep`

**Files:**
- Create: `src/steps/RejectReasonStep.tsx`
- Create: `src/steps/RevisionStep.tsx`
- Create: `src/steps/ApprovedStep.tsx`

- [ ] **Step 1: Create `src/steps/RejectReasonStep.tsx`**

The Next button's disabled state comes from `snapshot.canMoveNext`, which `PathShell` derives from the `canMoveNext: (data) => !!data.rejectionReason?.trim()` guard defined on the `reject-reason` step in `rejectPath.ts`. Since we commit on every keystroke, the engine re-evaluates the guard in real time.

```tsx
// src/steps/RejectReasonStep.tsx
import { usePathContext } from '@daltonr/pathwrite-react'
import type { DocumentData } from '../types'

export function RejectReasonStep() {
  const { snapshot, setData, next } = usePathContext<DocumentData>()
  if (!snapshot) return null

  return (
    <div className="step">
      <div className="field-group">
        <label htmlFor="reason">Why is this document being rejected?</label>
        <textarea
          id="reason"
          value={snapshot.data.rejectionReason ?? ''}
          onChange={(e) => setData('rejectionReason', e.target.value)}
          placeholder="Describe why this document was rejected..."
          rows={4}
        />
      </div>
      <div className="step-actions">
        <button onClick={next} disabled={!snapshot.canMoveNext} className="primary-btn">
          Submit Rejection
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/steps/RevisionStep.tsx`**

Guard is UI-level: the Submit button is disabled until `content` has changed from the value that was present when this step first rendered (stored via `useState` initializer). `revisionCount` is incremented here — before calling `next()` — so the updated value is present in sub-path data when `onSubPathComplete` fires on the parent `review` step.

```tsx
// src/steps/RevisionStep.tsx
import { useState } from 'react'
import { usePathContext } from '@daltonr/pathwrite-react'
import type { DocumentData } from '../types'

export function RevisionStep() {
  const { snapshot, setData, next } = usePathContext<DocumentData>()
  const [initialContent] = useState(() => snapshot?.data.content ?? '')

  if (!snapshot) return null

  const { title, content, rejectionReason } = snapshot.data
  const hasChanged = content !== initialContent

  const handleSubmit = () => {
    setData('revisionCount', (snapshot.data.revisionCount ?? 0) + 1)
    next()
  }

  return (
    <div className="step">
      {rejectionReason && (
        <div className="rejection-notice">
          <strong>Rejection reason:</strong> {rejectionReason}
        </div>
      )}
      <div className="field-group">
        <label>Document Title</label>
        <p className="read-only-field">{title}</p>
      </div>
      <div className="field-group">
        <label htmlFor="content">Document Content</label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setData('content', e.target.value)}
          rows={8}
        />
      </div>
      <div className="step-actions">
        <button onClick={handleSubmit} disabled={!hasChanged} className="primary-btn">
          Submit Revision
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create `src/steps/ApprovedStep.tsx`**

Displays the document title and a contextual message based on how many revision cycles occurred. `revisionCount === 0` means approved on first review; any positive value shows the count.

```tsx
// src/steps/ApprovedStep.tsx
import { usePathContext } from '@daltonr/pathwrite-react'
import type { DocumentData } from '../types'

export function ApprovedStep() {
  const { snapshot } = usePathContext<DocumentData>()
  if (!snapshot) return null

  const { title, revisionCount } = snapshot.data
  const revisionMessage =
    revisionCount === 0
      ? 'Approved on first review'
      : `Approved after ${revisionCount} revision(s)`

  return (
    <div className="step approved-step">
      <div className="approved-icon">✓</div>
      <h2>{title}</h2>
      <p className="approved-message">{revisionMessage}</p>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/steps/
git commit -m "feat: add RejectReasonStep, RevisionStep, ApprovedStep"
```

---

### Task 7: Wire `App.tsx` and add styling

**Files:**
- Modify: `src/App.tsx` (replace Vite default)
- Modify: `src/index.css` (replace Vite default)
- Modify: `src/App.css` (replace Vite default)

- [ ] **Step 1: Replace `src/App.tsx`**

`PathShell` is self-contained — it creates its own `PathProvider` internally, so no separate `<PathProvider>` wrapper is needed. All 5 step IDs (from both the main path and the sub-path) must appear in the single `steps` map. Values must be JSX elements (`<UploadStep />`), not bare component references (`UploadStep`).

```tsx
// src/App.tsx
import { PathShell } from '@daltonr/pathwrite-react'
import '@daltonr/pathwrite-react/styles.css'
import './App.css'
import { documentPath } from './paths/documentPath'
import type { DocumentData } from './types'
import { UploadStep } from './steps/UploadStep'
import { ReviewStep } from './steps/ReviewStep'
import { ApprovedStep } from './steps/ApprovedStep'
import { RejectReasonStep } from './steps/RejectReasonStep'
import { RevisionStep } from './steps/RevisionStep'

const initialData: DocumentData = {
  title: '',
  content: '',
  rejectionReason: undefined,
  revisionCount: 0,
}

function App() {
  return (
    <div className="app-wrapper">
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
    </div>
  )
}

export default App
```

- [ ] **Step 2: Replace `src/index.css`**

Declare the pathwrite accent color CSS custom property on `:root`. This file is already imported by `src/main.tsx` (from the Vite scaffold — do not remove that import).

```css
/* src/index.css */
*,
*::before,
*::after {
  box-sizing: border-box;
}

:root {
  --pw-color-primary: #4f46e5;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 16px;
  color: #1a1a2e;
  background-color: #f5f5f5;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 2rem 1rem;
}

#root {
  width: 100%;
}
```

- [ ] **Step 3: Replace `src/App.css`**

Card layout for step content. The `.pw-shell__*` classes are rendered by `PathShell` — we only need to style what's inside the step content area.

```css
/* src/App.css */
.app-wrapper {
  max-width: 480px;
  margin: 0 auto;
  width: 100%;
}

/* Step content card */
.step {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

/* Label + input/textarea groups */
.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
}

input[type='text'],
textarea {
  width: 100%;
  padding: 0.625rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-family: inherit;
  color: inherit;
  background: #fff;
  resize: vertical;
  transition: border-color 0.15s;
}

input[type='text']:focus,
textarea:focus {
  outline: none;
  border-color: var(--pw-color-primary);
}

/* Read-only field (title in RevisionStep) */
.read-only-field {
  margin: 0;
  padding: 0.625rem 0.75rem;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 0.9375rem;
  color: #6b7280;
}

/* Action buttons row */
.step-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

.review-actions {
  justify-content: space-between;
}

.primary-btn {
  padding: 0.625rem 1.25rem;
  background: var(--pw-color-primary);
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}

.primary-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.primary-btn:not(:disabled):hover {
  opacity: 0.9;
}

.reject-btn {
  padding: 0.625rem 1.25rem;
  background: transparent;
  color: #dc2626;
  border: 1px solid #dc2626;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}

.reject-btn:hover {
  background: #fef2f2;
}

/* ReviewStep — document display */
.document-title {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.document-content {
  padding: 1rem;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  white-space: pre-wrap;
  font-size: 0.9375rem;
  line-height: 1.6;
  min-height: 8rem;
}

/* RejectReasonStep / RevisionStep — rejection notice banner */
.rejection-notice {
  padding: 0.75rem 1rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 6px;
  font-size: 0.875rem;
  color: #991b1b;
}

/* ApprovedStep */
.approved-step {
  align-items: center;
  text-align: center;
  padding: 2rem 0;
}

.approved-icon {
  width: 3.5rem;
  height: 3.5rem;
  background: #dcfce7;
  color: #16a34a;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: 1rem;
}

.approved-message {
  margin: 0.5rem 0 0;
  font-size: 0.9375rem;
  color: #6b7280;
}
```

- [ ] **Step 4: Verify TypeScript compiles cleanly**

```bash
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 5: Start the dev server and verify the app loads**

```bash
npm run dev
```

Open `http://localhost:5173` in a browser. Expected: PathShell renders the "Upload Document" step with a title input, content textarea, and a disabled "Submit for Review" button.

- [ ] **Step 6: Manually walk through the full happy path**

1. Fill in a title and content → button enables → click "Submit for Review"
2. On the Review step, verify title and content display read-only → click "Approve"
3. Verify "Document Approved" screen shows title and "Approved on first review"
4. Check the browser console — `Workflow complete:` log should show the final `DocumentData` object

- [ ] **Step 7: Manually walk through the rejection loop**

1. Restart the app (refresh the page)
2. Upload a document → Submit for Review
3. Click "Reject" → verify navigation to "Rejection Reason" step
4. Type a rejection reason → "Submit Rejection" button enables → click it
5. Verify navigation to "Revise Document" step with rejection notice banner and pre-filled content
6. Edit the content (button enables when content differs) → click "Submit Revision"
7. Verify return to "Review Document" step
8. Click "Approve"
9. Verify "Approved after 1 revision(s)" on the success screen
10. Check console log — `revisionCount` should be `1`, `rejectionReason` and updated `content` should be present

- [ ] **Step 8: Commit**

```bash
git add src/App.tsx src/index.css src/App.css
git commit -m "feat: wire App with PathShell and add step content styling"
```

---

### Task 8: Final cleanup and verification

**Files:**
- No new files — verify, clean, commit

- [ ] **Step 1: Run a final TypeScript check**

```bash
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 2: Verify the build succeeds**

```bash
npm run build
```

Expected: `dist/` directory created, no build errors.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete document review workflow demo"
```
