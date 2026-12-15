import type { BeforeSendFn } from 'posthog-js'

import { createDeferredClient } from '@/lib/posthog/deferredClient.helper'
import type { IDeferredClient } from '@/lib/posthog/deferredClient.type'
import { hasGrantRecord } from '@/lib/posthog/grantRecord.adapter'
import {
  isE2eBuild,
  POSTHOG_CONSENT_MODE,
  POSTHOG_CONSENT_OPTIONS_BY_MODE,
  POSTHOG_EXCEPTION_AUTOCAPTURE,
  POSTHOG_PENDING_CALLS_LIMIT,
  POSTHOG_PERSISTENCE,
  POSTHOG_PERSONAL_DATA_PARAMS,
  POSTHOG_STORAGE_PROBE_KEY,
  POSTHOG_STORAGE_PROBE_VALUE,
  posthogConsent,
  posthogHost,
  posthogKey
} from '@/lib/posthog/posthogClient.constant'
import type {
  IPostHogClient,
  PostHogConsentModeType,
  PostHogPersistenceType
} from '@/lib/posthog/posthogClient.type'
import { resolveConsentMode } from '@/lib/posthog/resolveConsentMode.helper'
import { scrubCampaignParams } from '@/lib/posthog/scrubCampaignParams.helper'
import { scrubCaptureUrls } from '@/lib/posthog/scrubCaptureUrls.helper'
import {
  expireSdkCookies,
  removeSdkStorage
} from '@/lib/posthog/sdkStorage.adapter'

// The hooks the SDK runs before every event, in order. The SDK calls each
// with the event alone, so each keeps the SDK's shape and hands its scrub one
// object; a type import, the SDK's chunk still loads on demand.
const scrubUrlsHook: BeforeSendFn = (event) => scrubCaptureUrls({ event })
const scrubCampaignHook: BeforeSendFn = (event) =>
  scrubCampaignParams({ event })

// posthog-js runs in the browser only. On the server, and in every run with
// no key, the SDK is never loaded and no request leaves the app.
const isBrowser = typeof window !== 'undefined'

/**
 * The consent mode the client starts in. Read whenever a key is set, on the
 * server too, so an unknown value throws in the prerender of `next build` as
 * well as in the browser.
 */
export const posthogConsentMode: PostHogConsentModeType = posthogKey
  ? resolveConsentMode({ value: posthogConsent })
  : POSTHOG_CONSENT_MODE.GRANTED

/**
 * Whether this run may load PostHog: a key is set, in the browser, in a build
 * that is not an end-to-end build.
 */
export const isPostHogAvailable =
  Boolean(posthogKey) && isBrowser && !isE2eBuild

/**
 * The ONE PostHog client of this app. It holds no client until the SDK has
 * loaded, holds the calls made while it loads, and drops every call while
 * nothing is loading.
 */
export const posthogClient: IDeferredClient<IPostHogClient> =
  createDeferredClient({ limit: POSTHOG_PENDING_CALLS_LIMIT })

// Where the SDK persists on this device: local storage, or memory when the
// browser blocks it. posthog-js falls back to a cookie when local storage
// throws, whatever `persistence` asks for, and a cookie reaches every
// subdomain of the site.
const devicePersistence = (): PostHogPersistenceType => {
  try {
    window.localStorage.setItem(
      POSTHOG_STORAGE_PROBE_KEY,
      POSTHOG_STORAGE_PROBE_VALUE
    )
    window.localStorage.removeItem(POSTHOG_STORAGE_PROBE_KEY)
    return POSTHOG_PERSISTENCE.LOCAL_STORAGE
  } catch {
    return POSTHOG_PERSISTENCE.MEMORY
  }
}

// The SDK module stays loaded after a revoke stops the client, so a later
// start finds it initialised.
const initialised: { client?: IPostHogClient } = {}

// The only place the SDK is imported: on demand, so its chunk is not among
// the ones a page loads at start.
const loadPostHog = async ({
  consentMode,
  key
}: {
  consentMode: PostHogConsentModeType
  key: string
}): Promise<IPostHogClient> => {
  const { default: posthog } = await import('posthog-js')
  if (!initialised.client) {
    posthog.init(key, {
      api_host: posthogHost,
      // DOM autocapture is off, form inputs included, and so are dead clicks,
      // which describe the clicked element the same way.
      autocapture: false,
      // Run in order on every event: no URL leaves with its query, its fragment
      // or a secret segment, and no campaign key but a label-shaped utm label.
      before_send: [scrubUrlsHook, scrubCampaignHook],
      capture_dead_clicks: false,
      capture_exceptions: POSTHOG_EXCEPTION_AUTOCAPTURE,
      // What the SDK stores of a URL keeps no fragment, and the values of the
      // ad click ids and of the parameters the app reads are masked.
      custom_personal_data_properties: [...POSTHOG_PERSONAL_DATA_PARAMS],
      disable_capture_url_hashes: true,
      disable_session_recording: true,
      mask_personal_data_properties: true,
      // Never a cookie; the memory and opt-in modes set their own on top.
      persistence: devicePersistence(),
      ...POSTHOG_CONSENT_OPTIONS_BY_MODE[consentMode]
    })
    initialised.client = posthog
  }
  return initialised.client
}

/**
 * Loads and initialises the SDK once, and resolves to the client; undefined
 * without a key, on the server, or when the SDK fails to load. The app starts
 * it at load in `granted` and `memory` mode; in `opt-in` mode a grant starts
 * it, or a grant recorded on an earlier visit at load.
 */
export const startPostHogClient = (): Promise<
  IPostHogClient | undefined
> => {
  if (!isPostHogAvailable || !posthogKey) return Promise.resolve(undefined)
  const key = posthogKey
  return posthogClient.start({
    load: () => loadPostHog({ consentMode: posthogConsentMode, key })
  })
}

// A project that switched from `granted` to `opt-in` leaves what `granted`
// stored in this browser, which no SDK is loaded to read: an `opt-in` start
// with no recorded grant removes it instead of starting the client. Every
// other start expires the cookie an earlier version of this client left,
// before the SDK persisted to local storage.
if (isPostHogAvailable && posthogKey) {
  if (
    posthogConsentMode === POSTHOG_CONSENT_MODE.OPT_IN &&
    !hasGrantRecord()
  ) {
    removeSdkStorage({ key: posthogKey })
  } else {
    expireSdkCookies({ key: posthogKey })
    void startPostHogClient()
  }
}
