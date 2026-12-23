// ---------------------------------------------------------------------------
// prune-boundary — what pruning one capability of template.manifest.json
// would leave dangling.
//
// Pruning an absent capability deletes every file it claims and every path
// its `remove` actions name, and drops the dependencies of its `remove-dep`
// actions. A file the prune keeps must then import none of those files and
// none of those dependencies, and no Expo `app.json` it keeps may list a
// plugin of a removed dependency: `expo prebuild` would fail to resolve it.
// A `patch-json` that sets `expo.plugins` must leave exactly the app's
// plugins without the removed ones, or it drifts from `app.json`.
//
// The prune also drops the capability's regions from every file it keeps
// (docs/manifest.md), so a kept file is judged without them.
//
// Pure: the caller hands in the file list, the reader, and the glob matcher
// and region reader of the manifest engine (scripts/manifest.mjs), so the
// claims and the regions read here exactly as the coverage gate reads them.
//
// The registry the prune leaves must stay true too: the prune drops every
// entry of .agents/contracts/dependencies.json the capability owns, with its
// seam globs, and every entry whose package one of its `remove-dep` actions
// takes from the last package.json declaring it (a `core` entry excepted).
// Then no kept entry may name a package no kept package.json declares, no
// kept seam glob may match no kept file under apps/ or packages/, and no
// kept package.json may declare a package no kept entry names: the three
// findings verify:dependency-seams would report.
//
// An import is any `from '…'`, `import '…'`, `import('…')` or `require('…')`
// with a literal specifier. A specifier resolves relative to its file, `@/`
// to the `src/` of its workspace and `#src/` to the `src/` of its package;
// any other one names a package.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'
import {
  ACTION_VERB,
  APP_ALIAS,
  BACKTICKED,
  BUILTIN_ENTRY,
  CORE_OWNER,
  DEPENDENCY_FIELDS,
  ENV_EXAMPLE,
  ENV_KEY_LINE,
  ENV_READ,
  EXPO_CONFIG,
  EXPO_PLUGINS_PATH,
  IMPORT_SPECIFIER,
  INDEX_FILES,
  LEAK_KIND,
  LINE_BREAK,
  LINE_SUFFIX,
  LIVING_SPEC,
  noCapabilityError,
  PACKAGE_ALIAS,
  PATCH_OP_SET,
  PATH_SEPARATOR,
  REGISTRY_FILE,
  RELATIVE_PATH_LITERAL,
  RELATIVE_PREFIXES,
  RESOLVED_EXTENSIONS,
  SCOPED_NAME_PARTS,
  SCOPE_MARK,
  SOURCE_FILE,
  SOURCE_FOLDER,
  TEST_INFRASTRUCTURE_OWNER,
  WORD_SEPARATOR,
  WORKSPACE_FILE,
  WORKSPACE_MANIFEST,
  WORKSPACE_ROOT
} from './prune-boundary.constant.mjs'
import { EMPTY_TEXT } from './text.constant.mjs'

const { dirname, join } = posix

const asArray = ({ value }) => (Array.isArray(value) ? value : [])

const actionsOf = ({ capability, verb }) =>
  asArray({ value: capability.onAbsent }).filter((action) => action.verb === verb)

const isRelative = ({ specifier }) =>
  RELATIVE_PREFIXES.some((prefix) => specifier.startsWith(prefix))

// The repository path a specifier names, or null when it names a package.
const resolveBase = ({ file, specifier }) => {
  if (isRelative({ specifier: specifier })) return join(dirname(file), specifier)
  const workspace = WORKSPACE_ROOT.exec(file)?.groups?.root
  const alias = [APP_ALIAS, PACKAGE_ALIAS].find((prefix) =>
    specifier.startsWith(prefix)
  )
  if (!workspace || !alias) return null
  return join(workspace, SOURCE_FOLDER, specifier.slice(alias.length))
}

const candidatesOf = ({ base }) => [
  ...RESOLVED_EXTENSIONS.map((extension) => `${base}${extension}`),
  ...INDEX_FILES.map((index) => `${base}${index}`)
]

const namesDependency = ({ dependencies, specifier }) =>
  dependencies.some(
    (name) => specifier === name || specifier.startsWith(`${name}${PATH_SEPARATOR}`)
  )

const specifiersOf = ({ text }) =>
  [...text.matchAll(IMPORT_SPECIFIER)].map((match) => match[2])

const importLeaksOf = ({ dependencies, file, pruned, text }) =>
  specifiersOf({ text })
    .filter((specifier) => {
      const base = resolveBase({ file, specifier })
      if (base === null)
        return namesDependency({ dependencies, specifier })
      return candidatesOf({ base }).some((path) => pruned.has(path))
    })
    .map((specifier) => ({ file, kind: LEAK_KIND.IMPORT, specifier }))

// A quoted relative path outside an import still names a file: a Vitest
// alias, a path.resolve, a config that reads a file by name.
const pathLeaksOf = ({ file, pruned, text }) => {
  const imports = new Set(specifiersOf({ text }))
  const literals = [...text.matchAll(RELATIVE_PATH_LITERAL)].map(
    (match) => match[2]
  )
  return [...new Set(literals)]
    .filter((literal) => !imports.has(literal))
    .filter((literal) =>
      candidatesOf({ base: join(dirname(file), literal) }).some((path) =>
        pruned.has(path)
      )
    )
    .map((specifier) => ({ file, kind: LEAK_KIND.PATH, specifier }))
}

const envReadsOf = ({ text }) =>
  [...text.matchAll(ENV_READ)].map(
    ({ groups }) => groups.dotted ?? groups.quoted
  )

const envKeysOf = ({ text }) =>
  text
    .split(LINE_BREAK)
    .map((line) => ENV_KEY_LINE.exec(line.trim())?.groups?.key)
    .filter(Boolean)

// A key of a kept .env.example that a pruned file reads and no kept file
// does: the setting of a provider the prune removed.
const envLeaksOf = ({ kept, pruned, readKept, readText }) => {
  const readsOf = ({ paths, read }) =>
    new Set(
      paths
        .filter((path) => SOURCE_FILE.test(path))
        .flatMap((path) => envReadsOf({ text: read({ path }) }))
    )
  const prunedReads = readsOf({ paths: [...pruned], read: readText })
  const keptReads = readsOf({ paths: kept, read: readKept })
  return kept
    .filter((file) => posix.basename(file) === ENV_EXAMPLE)
    .flatMap((file) =>
      envKeysOf({ text: readKept({ path: file }) })
        .filter((key) => prunedReads.has(key) && !keptReads.has(key))
        .map((specifier) => ({ file, kind: LEAK_KIND.ENV, specifier }))
    )
}

// Every file a kept living spec cites in backticks that the prune deletes:
// a scenario's test, an evidence path:line, a governed path.
const specLeaksOf = ({ file, pruned, text }) =>
  [
    ...new Set(
      [...text.matchAll(BACKTICKED)].map(({ groups }) =>
        groups.path.replace(LINE_SUFFIX, EMPTY_TEXT)
      )
    )
  ]
    .filter((path) => pruned.has(path))
    .map((specifier) => ({ file, kind: LEAK_KIND.SPEC, specifier }))

const pluginName = ({ entry }) => (Array.isArray(entry) ? entry[0] : entry)

const withoutRemovedPlugins = ({ dependencies, plugins }) =>
  plugins.filter(
    (entry) =>
      !namesDependency({
        dependencies,
        specifier: String(pluginName({ entry: entry }))
      })
  )

const pluginLeaksOf = ({ capability, dependencies, file, text }) => {
  const plugins = asArray({ value: JSON.parse(text)?.expo?.plugins })
  const patch = actionsOf({ capability, verb: ACTION_VERB.PATCH_JSON }).find(
    (action) =>
      action.file === file &&
      action.op === PATCH_OP_SET &&
      action.path === EXPO_PLUGINS_PATH
  )
  const left = patch ? asArray({ value: patch.value }) : plugins
  const leaks = left
    .map((entry) => String(pluginName({ entry: entry })))
    .filter((specifier) => namesDependency({ dependencies, specifier }))
    .map((specifier) => ({ file, kind: LEAK_KIND.PLUGIN, specifier }))
  const expected = withoutRemovedPlugins({ dependencies, plugins })
  const drifts =
    patch !== undefined &&
    leaks.length === 0 &&
    JSON.stringify(left) !== JSON.stringify(expected)

  return drifts
    ? [
        ...leaks,
        { file, kind: LEAK_KIND.PLUGIN_DRIFT, specifier: EXPO_PLUGINS_PATH }
      ]
    : leaks
}

// The package an entry names: a subpath (next/cache) names its package.
const packageOf = ({ name }) =>
  name
    .split(PATH_SEPARATOR)
    .slice(0, name.startsWith(SCOPE_MARK) ? SCOPED_NAME_PARTS : 1)
    .join(PATH_SEPARATOR)

const removalKey = ({ file, name, scope }) =>
  [file, scope, name].join(WORD_SEPARATOR)

// What each kept package.json still declares once the remove-dep actions
// of the capability apply.
const declarationsOf = ({ capability, kept, readKept }) => {
  const removed = new Set(
    actionsOf({ capability, verb: ACTION_VERB.REMOVE_DEP }).map(removalKey)
  )
  return kept
    .filter((file) => WORKSPACE_MANIFEST.test(file))
    .map((file) => {
      const manifest = JSON.parse(readKept({ path: file }))
      const names = DEPENDENCY_FIELDS.flatMap((scope) =>
        Object.keys(manifest?.[scope] ?? {}).filter(
          (name) => !removed.has(removalKey({ file, name, scope }))
        )
      )
      return { file, names: [...new Set(names)] }
    })
}

const registryLeaksOf = ({ capability, kept, readKept }) => {
  if (!kept.includes(REGISTRY_FILE)) return []
  const registry = JSON.parse(readKept({ path: REGISTRY_FILE }))
  const declarations = declarationsOf({ capability, kept, readKept })
  const declared = new Set(declarations.flatMap(({ names }) => names))
  const removedPackages = new Set(
    actionsOf({ capability, verb: ACTION_VERB.REMOVE_DEP }).map(({ name }) => name)
  )
  // An entry goes with its owner, or with the remove-dep that takes its
  // package from the last package.json declaring it, the way a `remove`
  // takes a file another capability claims. Core is never pruned.
  const goes = ({ name, owner }) =>
    owner === capability.id ||
    (owner !== CORE_OWNER &&
      removedPackages.has(packageOf({ name: name })) &&
      !declared.has(packageOf({ name: name })))
  const entries = asArray({ value: registry?.packages }).filter(
    (entry) => !goes(entry)
  )
  const registered = new Set(entries.map(({ name }) => name))
  const workspaceFiles = kept.filter((path) => WORKSPACE_FILE.test(path))
  const matchesAFile = ({ glob }) =>
    workspaceFiles.some((path) => posix.matchesGlob(path, glob))

  const stale = entries
    .filter(({ name }) => name !== BUILTIN_ENTRY)
    .filter(({ name }) => !declared.has(packageOf({ name: name })))
    .map(({ name }) => ({
      file: REGISTRY_FILE,
      kind: LEAK_KIND.REGISTRY_STALE,
      specifier: name
    }))
  const seams = [
    ...entries.flatMap(({ name, seam }) =>
      asArray({ value: seam }).map((glob) => ({ glob, owner: name }))
    ),
    ...asArray({ value: registry?.testInfrastructure }).map((glob) => ({
      glob,
      owner: TEST_INFRASTRUCTURE_OWNER
    }))
  ]
    .filter(({ glob }) => !matchesAFile({ glob: glob }))
    .map(({ glob, owner }) => ({
      file: REGISTRY_FILE,
      kind: LEAK_KIND.REGISTRY_SEAM,
      specifier: [owner, glob].join(WORD_SEPARATOR)
    }))
  const unregistered = declarations.flatMap(({ file, names }) =>
    names
      .filter((name) => !registered.has(name))
      .map((name) => ({
        file,
        kind: LEAK_KIND.REGISTRY_UNREGISTERED,
        specifier: name
      }))
  )
  return [...stale, ...seams, ...unregistered]
}

const byFileThenSpecifier = (a, b) =>
  a.file.localeCompare(b.file) || a.specifier.localeCompare(b.specifier)

/**
 * Every reference a file kept by the prune of `capabilityId` still makes to
 * what that prune deletes or removes, sorted by file and specifier.
 */
export const findPruneLeaks = ({
  capabilityId,
  dropRegions = ({ text }) => text,
  files,
  manifest,
  matches,
  readText
}) => {
  const capability = asArray({ value: manifest?.capabilities }).find(
    ({ id }) => id === capabilityId
  )
  if (!capability) {
    throw new Error(noCapabilityError({ capabilityId }))
  }

  const patterns = [
    ...asArray({ value: capability.claims }),
    ...actionsOf({ capability, verb: ACTION_VERB.REMOVE }).flatMap(({ paths }) =>
      asArray({ value: paths })
    )
  ]
  const pruned = new Set(
    files.filter((path) => matches({ path, patterns }))
  )
  const dependencies = actionsOf({ capability, verb: ACTION_VERB.REMOVE_DEP }).map(
    ({ name }) => name
  )
  const kept = files.filter((path) => !pruned.has(path))
  // A kept file is judged as the prune leaves it: without the regions of
  // the capability, read with the region reader of the manifest engine.
  const keptTexts = new Map()
  const readKept = ({ path }) => {
    if (!keptTexts.has(path)) {
      keptTexts.set(
        path,
        dropRegions({ owner: capabilityId, text: readText({ path }) })
      )
    }
    return keptTexts.get(path)
  }

  const importLeaks = kept
    .filter((file) => SOURCE_FILE.test(file))
    .flatMap((file) =>
      importLeaksOf({
        dependencies,
        file,
        pruned,
        text: readKept({ path: file })
      })
    )
  const pluginLeaks = kept
    .filter((file) => posix.basename(file) === EXPO_CONFIG)
    .flatMap((file) =>
      pluginLeaksOf({
        capability,
        dependencies,
        file,
        text: readKept({ path: file })
      })
    )

  const pathLeaks = kept
    .filter((file) => SOURCE_FILE.test(file))
    .flatMap((file) => pathLeaksOf({ file, pruned, text: readKept({ path: file }) }))
  const envLeaks = envLeaksOf({ kept, pruned, readKept, readText })
  const specLeaks = kept
    .filter((file) => LIVING_SPEC.test(file))
    .flatMap((file) => specLeaksOf({ file, pruned, text: readKept({ path: file }) }))
  const registryLeaks = registryLeaksOf({ capability, kept, readKept })

  return [
    ...importLeaks,
    ...pathLeaks,
    ...pluginLeaks,
    ...envLeaks,
    ...specLeaks,
    ...registryLeaks
  ].sort(byFileThenSpecifier)
}
