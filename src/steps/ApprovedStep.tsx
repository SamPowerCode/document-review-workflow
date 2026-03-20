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
