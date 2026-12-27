import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
export const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

export const DIST_DIR = join(REPO_ROOT, 'apps', 'mobile', 'dist')

export const PLATFORMS = ['ios', 'android']

export const BUNDLE_EXTENSIONS = ['.hbc', '.bundle']
