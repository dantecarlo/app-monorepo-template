import { runSequentially } from '@app/tooling/run-sequentially'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  POSTHOG_INGESTION_HOST_FALLBACK,
  POSTHOG_PERSONAL_DATA_PARAMS
} from '@/lib/posthog/posthogClient.constant'

const { init, loadSdk } = vi.hoisted(() => ({
  init: vi.fn(),
  loadSdk: vi.fn()
}))

const KEY = 'phc_contract_key'
const HOST = 'https://eu.i.posthog.com'
const E2E_BUILD = '1'
const GRANT_RECORD_KEY = 'posthog-consent:granted'

// What posthog-js keeps for the key under `granted`: its persistence in a
// cookie and in local and session storage, and a part beside it. And what it
// keeps for another project and what the app keeps, which stay.
const SDK_PERSISTENCE = `ph_${KEY}_posthog`
const SDK_WINDOW_ID = `ph_${KEY}_window_id`
const OTHER_PERSISTENCE = 'ph_phc_other_key_posthog'
const APP_VALUE = 'app.theme'

const storeAsGranted = () => {
  localStorage.setItem(SDK_PERSISTENCE, 'stored')
  localStorage.setItem(OTHER_PERSISTENCE, 'stored')
  localStorage.setItem(APP_VALUE, 'dark')
  sessionStorage.setItem(SDK_WINDOW_ID, 'stored')
  document.cookie = `${SDK_PERSISTENCE}=stored; path=/`
}

const hasCookie = ({ name }: { name: string }) =>
  document.cookie
    .split(';')
    .some((cookie) => cookie.trim().startsWith(`${name}=`))

// The client reads the environment once, when its module loads: each test
// loads a fresh copy under its own environment.
const loadClient = async ({
  consent,
  e2e,
  host,
  key
}: {
  consent?: string
  e2e?: string
  host?: string
  key?: string
}) => {
  vi.stubEnv('NEXT_PUBLIC_E2E_BUILD', e2e)
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', key)
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', host)
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_CONSENT', consent)
  vi.resetModules()
  // The SDK is replaced at its module, afresh for each registry: loadSdk
  // records every time the app loads that module.
  vi.doMock('posthog-js', () => {
    loadSdk()
    return { default: { init } }
  })
  return import('@/lib/posthog/posthogClient.adapter')
}

// Loads the client and starts it, as the app's start or a grant does.
const startClient = async ({
  consent,
  e2e,
  host,
  key
}: Parameters<typeof loadClient>[0]) => {
  const client = await loadClient({ consent, e2e, host, key })
  await client.startPostHogClient()
  return client
}

const initOptions = () => init.mock.calls[0]?.[1]

// The scrubs the hooks run before every event, in order: the copies the
// freshly loaded client imported.
const beforeSend = async () => {
  const { scrubCaptureUrls } =
    await import('@/lib/posthog/scrubCaptureUrls.helper')
  const { scrubCampaignParams } =
    await import('@/lib/posthog/scrubCampaignParams.helper')
  return { scrubCampaignParams, scrubCaptureUrls }
}

// The privacy options every consent mode keeps; the persistence is the mode's.
const privacyOptions = async () => ({
  api_host: 'https://us.i.posthog.com',
  autocapture: false,
  before_send: [expect.any(Function), expect.any(Function)],
  capture_dead_clicks: false,
  capture_exceptions: {
    capture_console_errors: false,
    capture_unhandled_errors: true,
    capture_unhandled_rejections: true
  },
  custom_personal_data_properties: [...POSTHOG_PERSONAL_DATA_PARAMS],
  disable_capture_url_hashes: true,
  disable_session_recording: true,
  mask_personal_data_properties: true
})

// The options of the `granted` mode, the default.
const grantedOptions = async () => ({
  ...(await privacyOptions()),
  persistence: 'localStorage'
})

const CONSENT_MODES = ['granted', 'opt-in', 'memory']

// The page the tests start on, which a landing URL replaces for one test.
const startUrl = window.location.href

const setPageUrl = ({ url }: { url: string }): void => {
  ;(
    window as unknown as { happyDOM: { setURL: (url: string) => void } }
  ).happyDOM.setURL(url)
}

const clearCookies = (): void => {
  document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0]?.trim() ?? '')
    .filter(Boolean)
    .forEach((name) => {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
    })
}

beforeEach(() => {
  init.mockClear()
  loadSdk.mockClear()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  document.cookie = `${SDK_PERSISTENCE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
  setPageUrl({ url: startUrl })
})

test('never loads PostHog without a key', async () => {
  const { startPostHogClient } = await loadClient({})

  expect(loadSdk).not.toHaveBeenCalled()
  expect(await startPostHogClient()).toBeUndefined()
  expect(loadSdk).not.toHaveBeenCalled()
  expect(init).not.toHaveBeenCalled()
})

test('loads and initialises PostHog once with the key and the host from the environment', async () => {
  const { posthogClient, startPostHogClient } = await loadClient({
    host: HOST,
    key: KEY
  })

  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
  await startPostHogClient()
  await startPostHogClient()

  expect(loadSdk).toHaveBeenCalledOnce()
  expect(init).toHaveBeenCalledOnce()
  expect(init.mock.calls[0]?.[0]).toBe(KEY)
  expect(initOptions().api_host).toBe(HOST)
  expect(await posthogClient.settled()).toBeDefined()
})

test('an e2e build holds no PostHog client, whatever key it reads', async () => {
  const { isPostHogAvailable, startPostHogClient } = await loadClient({
    e2e: E2E_BUILD,
    key: KEY
  })

  expect(isPostHogAvailable).toBe(false)
  expect(await startPostHogClient()).toBeUndefined()
  expect(loadSdk).not.toHaveBeenCalled()
  expect(init).not.toHaveBeenCalled()
})

test('a build with a key and no e2e marker holds a PostHog client', async () => {
  const { isPostHogAvailable } = await loadClient({ key: KEY })

  expect(isPostHogAvailable).toBe(true)
})

test('falls back to the US ingestion host', async () => {
  await startClient({ host: '', key: KEY })

  expect(POSTHOG_INGESTION_HOST_FALLBACK).toBe('https://us.i.posthog.com')
  expect(initOptions().api_host).toBe(POSTHOG_INGESTION_HOST_FALLBACK)
})

test('never loads PostHog on the server', async () => {
  vi.stubGlobal('window', undefined)
  const { startPostHogClient } = await loadClient({ key: KEY })

  expect(loadSdk).not.toHaveBeenCalled()
  expect(await startPostHogClient()).toBeUndefined()
  expect(loadSdk).not.toHaveBeenCalled()
  expect(init).not.toHaveBeenCalled()
})

test('does not load PostHog in opt-in mode before a grant', async () => {
  const { posthogClient } = await loadClient({
    consent: 'opt-in',
    key: KEY
  })

  expect(loadSdk).not.toHaveBeenCalled()
  expect(await posthogClient.settled()).toBeUndefined()
  expect(init).not.toHaveBeenCalled()
})

test('loads PostHog at start in opt-in mode after a grant from an earlier visit', async () => {
  localStorage.setItem(GRANT_RECORD_KEY, 'true')
  const { posthogClient } = await loadClient({
    consent: 'opt-in',
    key: KEY
  })

  expect(await posthogClient.settled()).toBeDefined()
  expect(loadSdk).toHaveBeenCalledOnce()
  expect(init).toHaveBeenCalledOnce()
})

// A project that switches from `granted` to `opt-in` leaves what `granted`
// stored where posthog-js put it, and nothing loads the SDK to read it.
test('removes what PostHog stored before at an opt-in start with no grant', async () => {
  storeAsGranted()

  await loadClient({ consent: 'opt-in', key: KEY })

  expect(localStorage.getItem(SDK_PERSISTENCE)).toBeNull()
  expect(sessionStorage.getItem(SDK_WINDOW_ID)).toBeNull()
  expect(hasCookie({ name: SDK_PERSISTENCE })).toBe(false)
  expect(localStorage.getItem(OTHER_PERSISTENCE)).toBe('stored')
  expect(localStorage.getItem(APP_VALUE)).toBe('dark')
  expect(loadSdk).not.toHaveBeenCalled()
})

test('keeps what PostHog stored in web storage at an opt-in start after a grant', async () => {
  storeAsGranted()
  localStorage.setItem(GRANT_RECORD_KEY, 'true')

  await loadClient({ consent: 'opt-in', key: KEY })

  expect(localStorage.getItem(SDK_PERSISTENCE)).toBe('stored')
  expect(sessionStorage.getItem(SDK_WINDOW_ID)).toBe('stored')
  expect(hasCookie({ name: SDK_PERSISTENCE })).toBe(false)
})

test('keeps what PostHog stored in web storage outside opt-in mode', async () => {
  storeAsGranted()

  await startClient({ consent: 'granted', key: KEY })

  expect(localStorage.getItem(SDK_PERSISTENCE)).toBe('stored')
  expect(sessionStorage.getItem(SDK_WINDOW_ID)).toBe('stored')
  expect(hasCookie({ name: SDK_PERSISTENCE })).toBe(false)
})

test('turns session recording and autocapture off', async () => {
  await startClient({ key: KEY })

  expect(initOptions().disable_session_recording).toBe(true)
  expect(initOptions().autocapture).toBe(false)
  expect(initOptions().capture_dead_clicks).toBe(false)
})

test('captures unhandled errors but not console errors', async () => {
  await startClient({ key: KEY })

  expect(initOptions().capture_exceptions).toEqual({
    capture_console_errors: false,
    capture_unhandled_errors: true,
    capture_unhandled_rejections: true
  })
})

test('masks personal data and drops URL fragments in what PostHog stores', async () => {
  await startClient({ key: KEY })

  expect(initOptions()).toMatchObject({
    custom_personal_data_properties: [...POSTHOG_PERSONAL_DATA_PARAMS],
    disable_capture_url_hashes: true,
    mask_personal_data_properties: true
  })
})

// The started client runs the URL scrub and then the campaign scrub.
const expectBothScrubs = async () => {
  const { scrubCampaignParams, scrubCaptureUrls } = await beforeSend()
  const hooks = initOptions().before_send
  const sent = {
    event: '$pageview',
    properties: {
      $current_url: 'https://app.test/items?token=secret#top',
      gclid: 'ad-click-id',
      utm_source: 'newsletter'
    }
  }

  expect(hooks).toHaveLength(2)
  expect(hooks[0](sent)).toEqual(scrubCaptureUrls({ event: sent }))
  expect(hooks[0](sent)).not.toEqual(sent)
  expect(hooks[1](sent)).toEqual(scrubCampaignParams({ event: sent }))
  expect(hooks[1](sent)).not.toEqual(sent)
  expect(hooks[0](null)).toBeNull()
  expect(hooks[1](null)).toBeNull()
}

test('runs the URL scrub and then the campaign scrub before every event', async () => {
  await startClient({ key: KEY })

  await expectBothScrubs()
})

test.each(CONSENT_MODES)(
  'runs both scrubs before every event in %s mode',
  async (consent) => {
    await startClient({ consent, key: KEY })

    await expectBothScrubs()
  }
)

test('keeps the granted options when no consent mode is set', async () => {
  await startClient({ key: KEY })

  expect(initOptions()).toEqual(await grantedOptions())
})

test('starts the granted mode with the same options as no setting', async () => {
  await startClient({ consent: 'granted', key: KEY })

  expect(initOptions()).toEqual(await grantedOptions())
})

test('starts opt-in mode opted out of capture and persistence', async () => {
  await startClient({ consent: 'opt-in', key: KEY })

  expect(initOptions()).toEqual({
    ...(await grantedOptions()),
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true
  })
})

test('starts memory mode with memory persistence', async () => {
  await startClient({ consent: 'memory', key: KEY })

  expect(initOptions()).toEqual({
    ...(await grantedOptions()),
    persistence: 'memory'
  })
})

test('keeps the privacy defaults under every consent mode', async () => {
  await runSequentially({
    items: CONSENT_MODES,
    run: async ({ item: consent }) => {
      init.mockClear()
      await startClient({ consent, key: KEY })

      expect(initOptions()).toMatchObject(await privacyOptions())
    }
  })
})

test('refuses to load with an unknown consent mode, on the server too', async () => {
  await expect(
    loadClient({ consent: 'opt_in', key: KEY })
  ).rejects.toThrow('NEXT_PUBLIC_POSTHOG_CONSENT')
  vi.stubGlobal('window', undefined)
  await expect(
    loadClient({ consent: 'opt_in', key: KEY })
  ).rejects.toThrow('NEXT_PUBLIC_POSTHOG_CONSENT')
  expect(init).not.toHaveBeenCalled()
})

test('does not read the consent mode without a key', async () => {
  const { startPostHogClient } = await loadClient({ consent: 'opt_in' })

  expect(await startPostHogClient()).toBeUndefined()
  expect(init).not.toHaveBeenCalled()
})

// The real SDK runs under a key of its own: it outlives its test, and must not
// write over what the other tests store for KEY.
const LANDING_KEY = 'phc_landing_key'
const LANDING_URL =
  'https://app.example.com/invite?utm_source=newsletter&fbclid=click123&gclid=click456#section'

// The real SDK, initialised with the options the client passes, after one
// capture on a landing URL that carries ad click ids and a fragment: every
// cookie and every web storage value it left on the device.
const persistAfterLanding = async (): Promise<{
  cookies: string
  stored: string
}> => {
  await startClient({ key: KEY })
  const options = initOptions() as Record<string, unknown>
  clearCookies()
  localStorage.clear()
  sessionStorage.clear()
  setPageUrl({ url: LANDING_URL })
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}', { status: 200 })))
  )
  const { PostHog } =
    await vi.importActual<typeof import('posthog-js')>('posthog-js')
  const sdk = new PostHog()
  // The test browser reads as a bot, and the SDK drops a bot's capture.
  sdk.init(LANDING_KEY, {
    ...options,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    opt_out_useragent_filter: true,
    request_batching: false
  })
  sdk.capture('landing_checked')
  const device = {
    cookies: decodeURIComponent(document.cookie),
    stored: [
      ...Object.values({ ...localStorage }),
      ...Object.values({ ...sessionStorage })
    ]
      .map((value) => decodeURIComponent(String(value)))
      .join('\n')
  }
  clearCookies()
  localStorage.clear()
  sessionStorage.clear()
  return device
}

test('keeps nothing PostHog persists in a cookie', async () => {
  const { cookies } = await persistAfterLanding()

  expect(cookies).not.toMatch(/_posthog=/u)
})

test('stores no ad click id and no fragment of the landing URL', async () => {
  const { cookies, stored } = await persistAfterLanding()

  expect(stored).toContain('newsletter')
  ;['click123', 'click456', '#section'].forEach((value) => {
    expect(cookies).not.toContain(value)
    expect(stored).not.toContain(value)
  })
})

// posthog-js falls back to its cookie store when local storage throws, and
// memory persistence writes nothing to the device.
test('persists in memory when the browser blocks local storage', async () => {
  const storage = vi
    .spyOn(window, 'localStorage', 'get')
    .mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
  await startClient({ key: KEY })
  storage.mockRestore()

  expect(initOptions().persistence).toBe('memory')
})

test("expires the PostHog cookies an earlier version left, and keeps the app's own cookies", async () => {
  setPageUrl({ url: 'https://app.example.com/' })
  document.cookie = `${SDK_PERSISTENCE}=%7B%22u%22%3A%22landing%22%7D; domain=example.com; path=/`
  document.cookie = 'theme=dark; path=/'

  await loadClient({ key: KEY })
  const cookies = document.cookie
  clearCookies()

  expect(cookies).not.toContain(SDK_PERSISTENCE)
  expect(cookies).toContain('theme=dark')
})
