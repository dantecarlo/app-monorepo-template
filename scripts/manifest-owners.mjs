// ---------------------------------------------------------------------------
// manifest-owners — the owners of what is smaller than a file: the entries of
// the dependency registry and the regions of a file another owner keeps.
//
// The other half of the pure manifest engine (scripts/manifest.mjs, which
// re-exports it). Nothing here reads the filesystem: the coverage gate and
// prune-boundary feed it text and render its findings.
// ---------------------------------------------------------------------------

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.length > 0

const asArray = (value) => (Array.isArray(value) ? value : [])

// ---------------------------------------------------------------------------
// Registry ownership — every entry of .agents/contracts/dependencies.json
// names one owner the manifest knows: the capability whose claims remove the
// entry's package from the workspace, or `core` (docs/manifest.md). An absent
// capability takes every entry it owns, with its seam globs, the way it takes
// the files it claims, and a `remove-dep` takes the entries of a package it
// removes from the last package.json declaring it. A field cannot hold two
// owners, so a conflict cannot be written.
// ---------------------------------------------------------------------------

export const CORE_OWNER = 'core'
export const REGISTRY_FILE = '.agents/contracts/dependencies.json'

export const analyzeRegistryOwners = ({ manifest, registry }) => {
  if (!Array.isArray(registry?.packages)) {
    return [
      {
        detail:
          'the registry holds no "packages" array, so no entry has an owner',
        name: REGISTRY_FILE
      }
    ]
  }

  const owners = new Set([
    CORE_OWNER,
    ...asArray(manifest?.capabilities).map(({ id }) => id)
  ])

  return registry.packages.flatMap((entry, index) => {
    const name = isNonEmptyString(entry?.name)
      ? entry.name
      : `entry ${index}`

    if (!isNonEmptyString(entry?.owner)) {
      return [
        {
          detail: `${name} names no owner: name the capability whose prune removes it, or ${CORE_OWNER}`,
          name
        }
      ]
    }

    if (!owners.has(entry.owner)) {
      return [
        {
          detail: `${name} is owned by "${entry.owner}", which template.manifest.json does not declare`,
          name
        }
      ]
    }

    return []
  })
}

// ---------------------------------------------------------------------------
// Regions — the lines of a file another owner keeps that a capability owns.
//
// A region runs from a `region <condition>` comment to the matching
// `endregion <condition>` comment, each alone on its line and written in the
// file's own comment syntax: `# region sentry` (YAML, dotenv),
// `// region sentry` (JavaScript, TypeScript) or `<!-- region sentry -->`
// (Markdown). The condition is one capability, or several joined by `+`,
// sorted and distinct (`region i18n+web-next`), and `endregion` repeats it
// exactly. A region stays only while every capability its condition names is
// chosen: the prune of any one of them drops both markers and every line
// between; the regions whose capabilities all stay are kept. Regions do not
// nest. A region owns lines the way a claim owns a file, so the closed set
// of verbs needs no seventh one to edit the text a capability adds to a
// file it does not own.
// ---------------------------------------------------------------------------

const CAPABILITY_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*'
const CONDITION_PATTERN = `${CAPABILITY_PATTERN}(?:\\+${CAPABILITY_PATTERN})*`
const REGION_MARKER = new RegExp(
  `^\\s*(?:(?:#|\\/\\/)\\s*(?<lineKind>region|endregion) (?<lineCondition>${CONDITION_PATTERN})|<!--\\s*(?<blockKind>region|endregion) (?<blockCondition>${CONDITION_PATTERN})\\s*-->)\\s*$`,
  'u'
)
// A comment line that is a marker in all but its spelling: a capitalised or
// malformed condition, a doubled space, a capitalised keyword. It is reported
// rather than read as text, so a misspelled marker cannot leave a region's
// lines behind a prune while the gate passes. A comment of several words
// that only mentions a region is prose and matches neither pattern.
const NEAR_REGION_MARKER =
  /^\s*(?:#|\/\/|<!--)\s*(?:end)?region\s+\S+\s*(?:-->)?\s*$/iu
const REGION_OPEN = 'region'
const CONDITION_JOIN = '+'
const LINE_BREAK = '\n'
const CARRIAGE_RETURN = /\r$/u

const markerOf = (line) => {
  const groups = line
    .replace(CARRIAGE_RETURN, '')
    .match(REGION_MARKER)?.groups
  if (!groups) return null
  const condition = groups.lineCondition ?? groups.blockCondition
  return {
    condition,
    opens: (groups.lineKind ?? groups.blockKind) === REGION_OPEN,
    owners: condition.split(CONDITION_JOIN)
  }
}

// What breaks the one way a condition is written: a capability named twice,
// or the capabilities out of order. Undeclared names need the manifest and
// are found by analyzeRegions.
const conditionProblemOf = ({ condition, owners }) => {
  const repeated = owners.find(
    (owner, index) => owners.indexOf(owner) !== index
  )
  if (repeated) {
    return `condition "${condition}" repeats "${repeated}": name each capability once`
  }
  const sorted = [...owners].sort().join(CONDITION_JOIN)
  if (sorted !== condition) {
    return `condition "${condition}" is not in alphabetical order: write "${sorted}"`
  }
  return null
}

// Every region of a text with its 1-based first and last line, and every
// marker that leaves the text unbalanced or breaks the grammar. `owner` is
// the region's condition as written, `owners` the capabilities it names.
export const parseRegions = ({ text }) => {
  const regions = []
  const problems = []
  let current = null

  text.split(LINE_BREAK).forEach((line, index) => {
    const marker = markerOf(line)
    const lineNumber = index + 1
    if (!marker) {
      const bare = line.replace(CARRIAGE_RETURN, '')
      if (NEAR_REGION_MARKER.test(bare)) {
        problems.push({
          detail: `"${bare.trim()}" does not follow the marker grammar: \`region <condition>\` or \`endregion <condition>\`, lowercase, one space before the condition, capabilities joined by \`+\``,
          line: lineNumber
        })
      }
      return
    }

    if (marker.opens) {
      const conditionProblem = conditionProblemOf(marker)
      if (conditionProblem) {
        problems.push({ detail: conditionProblem, line: lineNumber })
      }
      if (current) {
        problems.push({
          detail: `region "${marker.condition}" opens inside region "${current.owner}", opened at line ${current.start}: regions do not nest`,
          line: lineNumber
        })
        return
      }
      current = {
        owner: marker.condition,
        owners: marker.owners,
        start: lineNumber
      }
      return
    }

    if (!current) {
      problems.push({
        detail: `endregion "${marker.condition}" closes no open region`,
        line: lineNumber
      })
      return
    }

    if (current.owner !== marker.condition) {
      problems.push({
        detail: `endregion "${marker.condition}" closes region "${current.owner}", opened at line ${current.start}`,
        line: lineNumber
      })
      current = null
      return
    }

    regions.push({ ...current, end: lineNumber })
    current = null
  })

  if (current) {
    problems.push({
      detail: `region "${current.owner}" is never closed`,
      line: current.start
    })
  }

  return { problems, regions }
}

// The one rule that decides what a text keeps: the lines outside every
// region and the lines of each region `keeps` accepts, with no marker of a
// region it refuses. A text whose regions are unbalanced cannot be read by
// line, so it throws rather than guess.
const textWhere = ({ keeps, purpose, text }) => {
  const { problems, regions } = parseRegions({ text })
  if (problems.length > 0) {
    throw new Error(
      `cannot ${purpose}: ${problems
        .map(({ detail, line }) => `line ${line}: ${detail}`)
        .join('; ')}`
    )
  }
  const dropped = regions.filter(({ owners }) => !keeps({ owners }))
  if (dropped.length === 0) return text
  return text
    .split(LINE_BREAK)
    .filter((_, index) =>
      dropped.every(
        ({ end, start }) => index + 1 < start || index + 1 > end
      )
    )
    .join(LINE_BREAK)
}

// The text a selection of chosen capabilities keeps: a region stays while
// every capability its condition names is chosen.
export const selectText = ({ chosen, text }) => {
  const picked = new Set(chosen)
  return textWhere({
    keeps: ({ owners }) => owners.every((owner) => picked.has(owner)),
    purpose: `read the text for the selection of ${[...picked].join(', ')}`,
    text
  })
}

// The text without the regions that name `owner`, alone or with others: the
// selection of every capability but that one.
export const dropRegions = ({ owner, text }) =>
  textWhere({
    keeps: ({ owners }) => !owners.includes(owner),
    purpose: `drop the regions of "${owner}"`,
    text
  })

// Every region of `files` (`{ path, text }`) a prune could not drop
// cleanly: a capability the manifest does not declare (core is never pruned,
// so it owns no region), and every marker that leaves a file unbalanced or
// breaks the grammar of a condition.
export const analyzeRegions = ({ files, manifest }) => {
  const declared = new Set(
    asArray(manifest?.capabilities).map(({ id }) => id)
  )

  return files.flatMap(({ path, text }) => {
    const { problems, regions } = parseRegions({ text })
    const unknown = regions
      .filter(({ owners }) => owners.some((owner) => !declared.has(owner)))
      .map(({ owner, owners, start }) => {
        const missing = owners.filter((name) => !declared.has(name))
        const named =
          owners.length > 1 ? `: ${missing.join(', ')}` : ''
        return {
          detail: `region "${owner}" names a capability template.manifest.json does not declare${named}`,
          line: start
        }
      })
    return [...unknown, ...problems]
      .sort((a, b) => a.line - b.line)
      .map(({ detail, line }) => ({ detail, line, path }))
  })
}
