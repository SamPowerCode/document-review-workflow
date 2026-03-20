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
