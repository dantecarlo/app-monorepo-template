import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  BUNDLE_EXTENSIONS,
  DIST_DIR,
  PLATFORMS
} from './assert-expo-export.constant.mjs'

const findBundlesForPlatform = (platform) => {
  const results = []

  const scan = (dir) => {
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        scan(fullPath)
      } else if (BUNDLE_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
        results.push(fullPath)
      }
    }
  }

  scan(join(DIST_DIR, '_expo', 'static', 'js', platform))
  return results
}

const failed = PLATFORMS.map((platform) => {
  const bundles = findBundlesForPlatform(platform)
  if (bundles.length === 0) {
    console.error(
      `[assert-expo-export] FAIL: no .hbc or .bundle found for platform "${platform}" under ${join(DIST_DIR, '_expo', 'static', 'js', platform)}`
    )
    return true
  }
  console.log(
    `[assert-expo-export] OK: ${platform} — ${bundles.length} bundle file(s) found`
  )
  bundles.forEach((b) => {
    console.log(`  ${b}`)
  })
  return false
}).some(Boolean)

if (failed) {
  process.exit(1)
}
