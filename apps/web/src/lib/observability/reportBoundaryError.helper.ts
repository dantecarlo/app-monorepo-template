import { BOUNDARY_ERROR_SOURCE } from '@/lib/observability/observability.constant'
import type { IReportBoundaryErrorParams } from '@/lib/observability/reportBoundaryError.type'

// Every error object already reported. A boundary renders its caught error
// again on every re-render, and React runs a mount effect twice in strict
// mode, so the set keeps each crash to one report.
const reportedErrors = new WeakSet<object>()

/**
 * Reports a crash an error boundary caught to the observability port, once
 * per error object. The boundaries call it through useReportBoundaryError;
 * code-standards §19 keeps direct capture inside src/lib/**.
 */
export const reportBoundaryError = ({
  digest,
  error,
  observability
}: IReportBoundaryErrorParams): void => {
  if (typeof error === 'object' && error !== null) {
    if (reportedErrors.has(error)) return
    reportedErrors.add(error)
  }
  observability.captureError({
    context:
      digest === undefined
        ? { source: BOUNDARY_ERROR_SOURCE }
        : { digest, source: BOUNDARY_ERROR_SOURCE },
    error
  })
}
