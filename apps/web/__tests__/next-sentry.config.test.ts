import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterEach, expect, test, vi } from 'vitest'

import buildNextConfig from '../next.config'
import withSentry from '../next-sentry.config'

const { withSentryConfig } = vi.hoisted(() => ({
  withSentryConfig: vi.fn((config: object) => config)
}))

vi.mock('@sentry/nextjs', () => ({ withSentryConfig }))

const TOKEN = 'sntrys_contract_token'
const PRODUCTION = 'production'
const rootTurboConfig = join(__dirname, '..', '..', '..', 'turbo.json')

const CONFIG = { reactStrictMode: true }
const DISABLED = { silent: true, sourcemaps: { disable: true } }

// Loading the Sentry SDK in a Node of its own, on a busy machine.
const NODE_LOAD_BOUND_MS = 30_000

// The arguments withSentryConfig received when the file wrapped CONFIG
// under the given token and Vercel environment.
const wrapUnder = ({
  token,
  vercelEnv
}: {
  token: string | undefined
  vercelEnv: string | undefined
}): unknown => {
  vi.stubEnv('SENTRY_AUTH_TOKEN', token)
  vi.stubEnv('VERCEL_ENV', vercelEnv)
  withSentry({ config: CONFIG })
  return withSentryConfig.mock.lastCall
}

afterEach(() => {
  vi.unstubAllEnvs()
  withSentryConfig.mockClear()
})

test('uploads source maps from a Vercel production build that has a token', () => {
  vi.stubEnv('SENTRY_AUTH_TOKEN', TOKEN)
  vi.stubEnv('VERCEL_ENV', PRODUCTION)

  expect(withSentry({ config: CONFIG })).toBe(CONFIG)
  expect(withSentryConfig.mock.calls).toEqual([
    [CONFIG, { silent: true, sourcemaps: { disable: false } }]
  ])
})

test.each([
  { build: 'outside Vercel', vercelEnv: undefined },
  { build: 'on a preview deploy', vercelEnv: 'preview' },
  { build: 'on a development deploy', vercelEnv: 'development' }
])(
  'never uploads source maps from a build outside Vercel production ($build)',
  ({ vercelEnv }) => {
    expect(wrapUnder({ token: TOKEN, vercelEnv })).toEqual([
      CONFIG,
      DISABLED
    ])
  }
)

test.each([
  { state: 'unset', token: undefined },
  { state: 'empty', token: '' }
])('never uploads source maps without a token ($state)', ({ token }) => {
  expect(wrapUnder({ token, vercelEnv: PRODUCTION })).toEqual([
    CONFIG,
    DISABLED
  ])
})

// next.config.ts imports this file at run time, so Node resolves what it
// imports: an `@/` alias, which vitest and the bundler resolve, stops the
// build.
test(
  'Node loads the file by itself, as a build does, with no alias to resolve',
  () => {
    const url = pathToFileURL(
      join(__dirname, '..', 'next-sentry.config.ts')
    ).href
    const { stderr, stdout } = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `const file = await import('${url}'); console.log(typeof file.default)`
      ],
      { encoding: 'utf8', timeout: NODE_LOAD_BOUND_MS }
    )

    expect(stdout.trim(), stderr).toBe('function')
  },
  NODE_LOAD_BOUND_MS
)

test('turbo hands the build both variables the upload reads', () => {
  const turbo = JSON.parse(readFileSync(rootTurboConfig, 'utf8')) as {
    tasks: { build: { env?: string[] } }
  }

  expect(turbo.tasks.build.env).toEqual(
    expect.arrayContaining(['SENTRY_AUTH_TOKEN', 'VERCEL_ENV'])
  )
})

// This test goes with the capability: next.config.ts names no capability, and
// a project whose /init dropped Sentry has no file here to apply.
test("next.config.ts applies the Sentry capability's file of the web app", async () => {
  const config = await buildNextConfig()

  expect(withSentryConfig).toHaveBeenCalledOnce()
  expect(withSentryConfig.mock.calls[0]?.[0]).toMatchObject({
    reactStrictMode: true
  })
  expect(config).toBe(withSentryConfig.mock.results[0]?.value)
})
