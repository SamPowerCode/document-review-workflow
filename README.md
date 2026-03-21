# document-review-workflow

A sample multi-step document review workflow built with [`@daltonr/pathwrite-react`](https://www.npmjs.com/package/@daltonr/pathwrite-react).

Demonstrates `PathShell`, `usePathContext`, and stack-based sub-path navigation for a reject → revise → re-review loop.

## Workflow

```
Upload → Review → Approved
                ↘ Reject → Enter Reason → Revise → (back to Review)
```

## Stack

- Vite + React 19 + TypeScript
- `@daltonr/pathwrite-react` v0.1.5

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Project Structure

```
src/
  types.ts                  # DocumentData type
  paths/
    documentPath.ts         # Main path: upload → review → approved
    rejectPath.ts           # Reject sub-path: reject-reason → revision
  steps/
    UploadStep.tsx
    ReviewStep.tsx
    ApprovedStep.tsx
    RejectReasonStep.tsx
    RevisionStep.tsx
  App.tsx                   # PathShell mount point
```
