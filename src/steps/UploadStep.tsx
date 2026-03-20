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
