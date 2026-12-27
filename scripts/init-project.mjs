#!/usr/bin/env node
// ---------------------------------------------------------------------------
// init-project — rename the template identity to a real project slug.
//
// Usage:
//   node scripts/init-project.mjs <slug> [bundle-id] [--git-origin <url>]
//
// Arguments:
//   slug        Required. Lowercase kebab-case project slug, e.g. my-app.
//               Must match /^[a-z][a-z0-9-]*$/.
//   bundle-id   Optional. Reverse-DNS bundle ID, e.g. com.acme.myapp.
//               Defaults to com.<slug-nodashes>.app.
//   --git-origin <url>  Optional. Runs `git remote set-url origin <url>`.
//
// What it rewrites:
//   1. root package.json     name field, then its `@app/` specifiers in step 6
//   2. apps/mobile/app.json  expo.slug, expo.name, expo.scheme,
//                            android.package, ios.bundleIdentifier
//   3. tsconfig.base.json    paths key '@app/*'
//   4. every package.json    name fields (@app/* -> @<slug>/*)
//   5. turbo.json            @app/* task keys
//   6. every *.cjs *.js *.json *.md *.mjs *.ts *.tsx file  '@app/' specifiers,
//                            the template slug and its bundle id, except
//                            the files that hold those tokens on purpose
//                            (KEPT_FILES)
//   7. packages/i18n en.json + es.json  top-level `app.name` display name,
//                            kept in sync with app.json expo.name. The web
//                            metadata.title reads APP_NAME from i18n, so all
//                            three identity sources stay consistent.
//   8. .agents/harness.config.json  the identity block: product <slug>,
//                            packageScope @<slug>, repository <slug>. init
//                            knows no owner, so the repository is the bare
//                            name, and the project sets owner/name later.
//                            Only those three values change, in place.
//   9. .agents/contracts/write-guard.json  approvals: stable, so the new
//                            project honours no approval record and every
//                            rule-file write asks. Only that value changes.
//
// Idempotent: re-running with the same slug is a no-op.
// ---------------------------------------------------------------------------

import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import {
  I18N_LOCALE_PATHS,
  IGNORED_DIRS,
  KEPT_FILES,
  REPO_ROOT,
  TEMPLATE_BUNDLE,
  TEMPLATE_NAMESPACE,
  TEMPLATE_SLUG,
  TEXT_EXTENSIONS,
  APP_JSON_PATH,
  APPROVALS_STABLE,
  APPROVALS_VALUE,
  HARNESS_CONFIG_PATH,
  ROOT_PKG_PATH,
  TSCONFIG_PATH,
  TURBO_PATH,
  WRITE_GUARD_POLICY_PATH
} from './init-project.constant.mjs'

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

const rawArgs = process.argv.slice(2)
const slug = rawArgs.find((a) => !a.startsWith('--') && rawArgs.indexOf(a) < 2 && /^[a-z]/.test(a) && !/^com\./.test(a))
const bundleArg = rawArgs.find((a) => /^com\./.test(a))
const gitOriginIdx = rawArgs.indexOf('--git-origin')
const gitOrigin = gitOriginIdx !== -1 ? rawArgs[gitOriginIdx + 1] : null

if (!slug || !/^[a-z][a-z0-9-]*$/.test(slug)) {
  console.error(
    'init-project: ERROR — provide a valid slug (lowercase kebab-case, ' +
      'e.g. "my-app").\n' +
      '  Usage: node scripts/init-project.mjs <slug> [bundle-id] [--git-origin <url>]'
  )
  process.exit(1)
}

const slugNoDashes = slug.replaceAll('-', '')
const bundleId = bundleArg ?? `com.${slugNoDashes}.app`
const titleSlug = slug
  .split('-')
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(' ')

// ---------------------------------------------------------------------------
// File walker
// ---------------------------------------------------------------------------

const toRel = ({ file }) => relative(REPO_ROOT, file).split(sep).join('/')

// Every text file under `dir` that init rewrites, skipping the ignored
// folders and the files it keeps as they are.
const collectTextFiles = ({ dir }) =>
  readdirSync(dir)
    .filter((entry) => !IGNORED_DIRS.has(entry))
    .flatMap((entry) => {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) return collectTextFiles({ dir: full })
      // Match single-segment extensions like .ts, .tsx, .json, etc.
      const singleExt = entry.includes('.')
        ? '.' + entry.split('.').pop()
        : ''
      return TEXT_EXTENSIONS.has(singleExt) &&
        !KEPT_FILES.has(toRel({ file: full }))
        ? [full]
        : []
    })

// ---------------------------------------------------------------------------
// JSON helpers — structured edits to preserve formatting intent.
// ---------------------------------------------------------------------------

const readJson = ({ path }) =>
  JSON.parse(readFileSync(resolve(REPO_ROOT, path), 'utf8'))

const writeJson = ({ data, path }) =>
  writeFileSync(
    resolve(REPO_ROOT, path),
    JSON.stringify(data, null, 2) + '\n',
    'utf8'
  )

// ---------------------------------------------------------------------------
// String replacement helpers.
// ---------------------------------------------------------------------------

const replaceAll = ({ next, prev, text }) =>
  text.split(prev).join(next)

// ---------------------------------------------------------------------------
// Idempotency check — bail early when already renamed.
// ---------------------------------------------------------------------------

const rootPkg = readJson({ path: 'package.json' })
if (rootPkg.name === slug) {
  console.log(`init-project: already renamed to "${slug}" — no-op.`)
  process.exit(0)
}

// ---------------------------------------------------------------------------
// 1. Structured JSON edits.
// ---------------------------------------------------------------------------

const touched = []

rootPkg.name = slug
writeJson({ data: rootPkg, path: ROOT_PKG_PATH })
touched.push(ROOT_PKG_PATH)

try {
  const appJson = readJson({ path: APP_JSON_PATH })
  appJson.expo.name = titleSlug
  appJson.expo.scheme = slug
  appJson.expo.slug = slug
  appJson.expo.android = appJson.expo.android ?? {}
  appJson.expo.android.package = bundleId
  appJson.expo.ios = appJson.expo.ios ?? {}
  appJson.expo.ios.bundleIdentifier = bundleId
  writeJson({ data: appJson, path: APP_JSON_PATH })
  touched.push(APP_JSON_PATH)
} catch {
  console.warn('init-project: WARN — apps/mobile/app.json not found; skipped.')
}

I18N_LOCALE_PATHS.forEach((localePath) => {
  try {
    const locale = readJson({ path: localePath })
    if (locale.app && typeof locale.app.name === 'string') {
      locale.app.name = titleSlug
      writeJson({ data: locale, path: localePath })
      touched.push(localePath)
    }
  } catch {
    console.warn(
      `init-project: WARN — ${localePath} not found or invalid; skipped.`
    )
  }
})

try {
  const tsconfig = readJson({ path: TSCONFIG_PATH })
  if (tsconfig.compilerOptions?.paths?.['@app/*']) {
    tsconfig.compilerOptions.paths[`@${slug}/*`] =
      tsconfig.compilerOptions.paths['@app/*']
    delete tsconfig.compilerOptions.paths['@app/*']
    writeJson({ data: tsconfig, path: TSCONFIG_PATH })
    touched.push(TSCONFIG_PATH)
  }
} catch {
  console.warn('init-project: WARN — tsconfig.base.json not found; skipped.')
}

try {
  const turbo = readJson({ path: TURBO_PATH })
  turbo.tasks = Object.fromEntries(
    Object.entries(turbo.tasks ?? {}).map(([key, task]) => [
      key.replaceAll('@app/', `@${slug}/`),
      task
    ])
  )
  writeJson({ data: turbo, path: TURBO_PATH })
  touched.push(TURBO_PATH)
} catch {
  console.warn('init-project: WARN — turbo.json not found; skipped.')
}

const identityValue = ({ key }) =>
  new RegExp(`("${key}"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`, 'u')
try {
  const slugIdentity = {
    packageScope: `@${slug}`,
    product: slug,
    repository: slug
  }
  const raw = readFileSync(resolve(REPO_ROOT, HARNESS_CONFIG_PATH), 'utf8')
  const updated = Object.entries(slugIdentity).reduce(
    (text, [key, value]) =>
      text.replace(
        identityValue({ key }),
        (_, head) => `${head}${JSON.stringify(value)}`
      ),
    raw
  )
  const { identity } = JSON.parse(updated)
  const named = Object.entries(slugIdentity).every(
    ([key, value]) => identity?.[key] === value
  )
  if (named) {
    writeFileSync(resolve(REPO_ROOT, HARNESS_CONFIG_PATH), updated, 'utf8')
    touched.push(HARNESS_CONFIG_PATH)
  } else {
    console.warn(
      `init-project: WARN — ${HARNESS_CONFIG_PATH} holds no identity block ` +
        'with product, packageScope and repository; skipped.'
    )
  }
} catch {
  console.warn(
    `init-project: WARN — ${HARNESS_CONFIG_PATH} not found or invalid; skipped.`
  )
}

// .agents/contracts/write-guard.json — a project /init makes is `stable`: no
// approval record counts, and every rule-file write asks its owner. Only
// that value changes, in place; a policy with no `approvals` key reads as
// `stable` already, so it is left alone.
try {
  const raw = readFileSync(resolve(REPO_ROOT, WRITE_GUARD_POLICY_PATH), 'utf8')
  if (APPROVALS_VALUE.test(raw)) {
    const updated = raw.replace(
      APPROVALS_VALUE,
      (_, head) => `${head}${JSON.stringify(APPROVALS_STABLE)}`
    )
    if (JSON.parse(updated).approvals === APPROVALS_STABLE && updated !== raw) {
      writeFileSync(resolve(REPO_ROOT, WRITE_GUARD_POLICY_PATH), updated, 'utf8')
      touched.push(WRITE_GUARD_POLICY_PATH)
    }
  }
} catch {
  console.warn(
    `init-project: WARN — ${WRITE_GUARD_POLICY_PATH} not found or invalid; skipped.`
  )
}

// ---------------------------------------------------------------------------
// 2. Walk all package.json files and rename @app/* names.
// ---------------------------------------------------------------------------

const allFiles = collectTextFiles({ dir: REPO_ROOT })

allFiles.forEach((file) => {
  const rel = toRel({ file })
  if (!rel.endsWith('package.json')) return
  // Skip root package.json — already handled above.
  if (rel === 'package.json') return
  const raw = readFileSync(file, 'utf8')
  if (!raw.includes(TEMPLATE_NAMESPACE) && !raw.includes(TEMPLATE_SLUG)) return
  const data = JSON.parse(raw)
  const dirty = typeof data.name === 'string' && data.name.startsWith('@app/')
  if (dirty) {
    data.name = data.name.replace('@app/', `@${slug}/`)
    writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8')
    touched.push(rel)
  }
})

// ---------------------------------------------------------------------------
// 3. Text replacement — '@app/' -> '@<slug>/' and 'app-monorepo-template'
//    -> slug across all text files. Skip pnpm-lock.yaml (binary-safe but
//    content must be regenerated via pnpm install, not patched).
// ---------------------------------------------------------------------------

allFiles.forEach((file) => {
  const rel = toRel({ file })
  // Lockfile: do not string-patch (hashes would corrupt).
  if (rel === 'pnpm-lock.yaml') return
  // Skip already-handled structured JSON files.
  if (
    rel === 'apps/mobile/app.json' ||
    rel === 'tsconfig.base.json' ||
    rel === 'turbo.json'
  ) return

  const raw = readFileSync(file, 'utf8')
  if (
    !raw.includes(TEMPLATE_NAMESPACE) &&
    !raw.includes(TEMPLATE_SLUG) &&
    !raw.includes(TEMPLATE_BUNDLE)
  ) return

  const updated = [
    { next: `@${slug}/`, prev: TEMPLATE_NAMESPACE },
    { next: slug, prev: TEMPLATE_SLUG },
    { next: bundleId, prev: TEMPLATE_BUNDLE }
  ].reduce((text, { next, prev }) => replaceAll({ next, prev, text }), raw)

  if (updated !== raw) {
    writeFileSync(file, updated, 'utf8')
    touched.push(rel)
  }
})

// ---------------------------------------------------------------------------
// 4. Optional git remote.
// ---------------------------------------------------------------------------

if (gitOrigin) {
  try {
    execSync(`git remote set-url origin ${gitOrigin}`, { cwd: REPO_ROOT, stdio: 'inherit' })
    console.log(`init-project: git remote set to ${gitOrigin}`)
  } catch {
    console.warn('init-project: WARN — git remote set-url failed; set it manually.')
  }
}

// ---------------------------------------------------------------------------
// Summary.
// ---------------------------------------------------------------------------

console.log(`\ninit-project: renamed to "${slug}" (bundle: ${bundleId}).`)
console.log(`  Files touched: ${touched.length}`)
touched.forEach((file) => console.log(`    - ${file}`))
console.log(
  '\nNext: run `pnpm install` to refresh the lockfile after the rename.'
)
