import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  BUNDLE_EXTENSIONS,
  DIST_DIR,
  PLATFORMS
} from './assert-expo-export.constant.mjs'

// Every bundle file under `dir`, at any depth.
const findBundles = ({ dir }) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) return findBundles({ dir: path })
        return BUNDLE_EXTENSIONS.some((ext) => entry.name.endsWith(ext))
          ? [path]
          : []
      })
    : []

const failed = PLATFORMS.map((platform) => {
  const dir = join(DIST_DIR, '_expo', 'static', 'js', platform)
  const bundles = findBundles({ dir })
  if (bundles.length === 0) {
    console.error(
      `[assert-expo-export] FAIL: no .hbc or .bundle found for platform "${platform}" under ${dir}`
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
