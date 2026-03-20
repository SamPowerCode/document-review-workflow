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
