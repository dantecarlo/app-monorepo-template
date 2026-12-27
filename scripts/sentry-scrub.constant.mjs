// A module of the Sentry SDK, whichever runtime it is for.
export const SENTRY_SCOPE = '@sentry/'

export const INIT_NAME = 'init'

export const NAMESPACE_IMPORT = '*'

export const SCRUB_NAME = 'scrubPII'

export const SCRUB_MODULE = '@app/core'

// The hooks Sentry hands every event and every breadcrumb it collects by
// itself, before it sends them.
export const SCRUBBED_HOOKS = ['beforeBreadcrumb', 'beforeSend']

export const SENTRY_GAP = Object.freeze({
  UNREADABLE_OPTIONS:
    'Sentry.init takes options this check cannot follow. Write them as an ' +
    'object in the call, or as a constant that holds one'
})
