// A PostHog project key is public by design: the browser sends it with every
// event, so it lives under NEXT_PUBLIC_. With no key the app holds no client
// and sends nothing.
export const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY

// The marker of a build made for the end-to-end tests (`pnpm build:e2e`). Such
// a build holds no client whatever key it reads, so a local e2e run against a
// developer's .env.local reaches no PostHog project.
export const E2E_BUILD_MARKER = '1'

export const isE2eBuild =
  process.env.NEXT_PUBLIC_E2E_BUILD === E2E_BUILD_MARKER

// The ingestion host. us.posthog.com is the PostHog app and accepts no
// events; a project in the EU region sets https://eu.i.posthog.com.
export const POSTHOG_INGESTION_HOST_FALLBACK = 'https://us.i.posthog.com'

export const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || POSTHOG_INGESTION_HOST_FALLBACK

// Unhandled errors and rejections are exceptions. Console errors stay off:
// they carry the text of whatever the app logged.
export const POSTHOG_EXCEPTION_AUTOCAPTURE = {
  capture_console_errors: false,
  capture_unhandled_errors: true,
  capture_unhandled_rejections: true
} as const

// The consent mode: `granted` captures from the start, the default; `opt-in`
// captures and stores nothing until consent is granted; `memory` captures but
// keeps nothing on the device. docs/observability.md describes each.
export const posthogConsent = process.env.NEXT_PUBLIC_POSTHOG_CONSENT

export const POSTHOG_CONSENT_ENV_NAME = 'NEXT_PUBLIC_POSTHOG_CONSENT'

export const POSTHOG_CONSENT_MODE = {
  GRANTED: 'granted',
  MEMORY: 'memory',
  OPT_IN: 'opt-in'
} as const

// What each consent mode adds to the granted options. With both opt-out
// options the SDK neither captures nor persists while consent is pending or
// refused; memory persistence keeps no cookie, local or session storage.
export const POSTHOG_CONSENT_OPTIONS_BY_MODE = {
  [POSTHOG_CONSENT_MODE.GRANTED]: {},
  [POSTHOG_CONSENT_MODE.MEMORY]: { persistence: 'memory' },
  [POSTHOG_CONSENT_MODE.OPT_IN]: {
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true
  }
} as const

// The calls the observability adapter holds while the SDK loads; a call
// beyond it drops the oldest held one.
export const POSTHOG_PENDING_CALLS_LIMIT = 50

// The query parameters whose values the SDK stores masked, beside the ad click
// ids it masks on its own: the parameters the app reads a personal value
// from. The template reads none; a project lists its own.
export const POSTHOG_PERSONAL_DATA_PARAMS: readonly string[] = []

// The local storage key the client writes and removes before init to learn
// whether the browser lets it store: posthog-js falls back to a cookie when
// local storage throws, whatever `persistence` asks for.
export const POSTHOG_STORAGE_PROBE_KEY = 'ph_storage_probe'

export const POSTHOG_STORAGE_PROBE_VALUE = '1'

export const POSTHOG_PERSISTENCE = {
  LOCAL_STORAGE: 'localStorage',
  MEMORY: 'memory'
} as const

// The error of a consent setting that names no mode.
export const consentModeError = ({
  modes,
  value
}: {
  modes: readonly string[]
  value: string
}): string =>
  `${POSTHOG_CONSENT_ENV_NAME} must be one of ${modes.join(', ')}; got "${value}".`
