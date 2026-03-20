// src/App.tsx
import { PathShell } from '@daltonr/pathwrite-react'
import type { PathDefinition } from '@daltonr/pathwrite-core'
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
        path={documentPath as PathDefinition}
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
