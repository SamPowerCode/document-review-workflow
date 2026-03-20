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
