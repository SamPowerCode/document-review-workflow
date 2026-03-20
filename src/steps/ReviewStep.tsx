// src/steps/ReviewStep.tsx
import { usePathContext } from '@daltonr/pathwrite-react'
import type { PathDefinition } from '@daltonr/pathwrite-core'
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
          onClick={() => startSubPath(rejectPath as PathDefinition, snapshot.data)}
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
