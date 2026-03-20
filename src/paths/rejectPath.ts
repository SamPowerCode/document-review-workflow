// src/paths/rejectPath.ts
import type { PathDefinition } from '@daltonr/pathwrite-core'
import type { DocumentData } from '../types'

export const rejectPath: PathDefinition<DocumentData> = {
  id: 'reject-sub-path',
  steps: [
    {
      id: 'reject-reason',
      title: 'Rejection Reason',
      canMoveNext: (ctx) => !!ctx.data.rejectionReason?.trim(),
    },
    {
      id: 'revision',
      title: 'Revise Document',
    },
  ],
}
