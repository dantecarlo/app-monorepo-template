'use client'

import type { IRouteErrorProps } from '@/app/error.type'
import { ErrorState } from '@/components/ui/ErrorState'
import { PAGE_COLUMN } from '@/helpers/layout.style'
import { useReportBoundaryError } from '@/lib/observability/useReportBoundaryError.hook'

// Root segment boundary: a render crash below the root layout lands here,
// and is reported to observability once. global-error.tsx renders it too.
const RouteError = ({
  error,
  unstable_retry: retry
}: IRouteErrorProps) => {
  useReportBoundaryError({ error })

  return (
    <main className={PAGE_COLUMN}>
      <ErrorState onRetry={retry} />
    </main>
  )
}

export default RouteError
