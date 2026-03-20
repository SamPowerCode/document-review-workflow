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
      onSubPathComplete: (_subPathId, subPathData) => {
        const data = subPathData as DocumentData
        return {
          rejectionReason: data.rejectionReason,
          revisionCount: (data.revisionCount ?? 0) + 1,
          content: data.content,
        }
      },
    },
    {
      id: 'approved',
      title: 'Document Approved',
    },
  ],
}
