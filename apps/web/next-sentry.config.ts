// The Sentry capability's part of the Next config: next.config.ts applies
// this file because it sits beside it, and /init deletes it with the
// capability. Source maps upload only from a Vercel production build that
// has SENTRY_AUTH_TOKEN: a local, end-to-end, preview or development build
// uploads nothing, with or without the token. The root turbo.json declares
// both variables for `build`, or turbo's strict mode would hide them.
//
// It is one of the files the `@sentry/nextjs` entry of
// .agents/contracts/dependencies.json names as its seam, so
// local/dependency-seam lets it import the SDK.
//
// next.config.ts imports it at run time, so Node, not the bundler, resolves
// its imports: it imports packages only, never the `@/` alias.
import { withSentryConfig } from '@sentry/nextjs'
import type { NextConfig } from 'next'

const uploadsSourceMaps = (): boolean => {
  const productionEnvironment = 'production'
  return (
    process.env.VERCEL_ENV === productionEnvironment &&
    Boolean(process.env.SENTRY_AUTH_TOKEN)
  )
}

const withSentry = ({ config }: { config: NextConfig }): NextConfig =>
  withSentryConfig(config, {
    silent: true,
    sourcemaps: { disable: !uploadsSourceMaps() }
  })

export default withSentry
