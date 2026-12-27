// The first argument of each console line the console observability writes,
// one per port method.
export const CONSOLE_OBSERVABILITY_LOG = {
  ADD_BREADCRUMB: '[observability] addBreadcrumb',
  CAPTURE_ERROR: '[observability] captureError',
  CAPTURE_MESSAGE: '[observability] captureMessage',
  SET_USER: '[observability] setUser'
} as const
