// ---------------------------------------------------------------------------
// globs — the wildcards of a word, the way Bash, find and the policy read
// them, and whether a glob could name a rule file.
//
// A target whose word holds an unquoted `*`, `?` or `[…]` is what Bash
// expands it to: the guard asks the disk (host.glob) and judges each match.
// When it cannot, because the host has no disk, the glob holds `**` or more
// wildcard folders than the live host walks, or it matches more than
// MAX_GLOB_MATCHES paths, it judges the pattern itself: `patternRule` says
// whether it could name a rule file, a folder that holds one, or a `.git`,
// by the intersection of the two globs, which needs no disk at all.
//
// Modes: `bash` (`*` stays in a folder, `\` escapes), `findName` (a `**`
// the guard writes crosses folders), `findPath` (find's `-path`, where `*`
// crosses folders) and `manifest` (the policy's globs: `**` crosses
// folders, `?` and `[` are literal, scripts/manifest.mjs).
// ---------------------------------------------------------------------------

import { cachedClassify } from './paths.mjs'
import {
  CHANGE_FOLDER_RULE,
  GIT_RULE,
  heldFoldersOf,
  HOME_PREFIX,
  rulesOf
} from './policy.mjs'
import { repeat } from './scan.mjs'
import {
  ANY,
  ANY_NO_DOT,
  DOT,
  ESCAPE,
  GIT_GLOBS,
  GLOB_SPECIAL,
  GLOBSTAR,
  GLOB_MODE,
  MAX_GLOB_MATCHES,
  SEPARATOR,
  SKIP_FOLDERS,
  STAR,
  STAR_NO_DOT
} from './globs.constant.mjs'
export { GLOB_MODE, MAX_GLOB_MATCHES } from './globs.constant.mjs'

const lit = ({ char }) => ({ char: char.toLowerCase() })

// Whether a `[` of `glob` opens a class: a `]` stands past the character
// after it. The last `]` is looked for once, not at each `[`.
const classOpener = ({ glob }) => {
  const last = glob.lastIndexOf(']')
  return ({ at }) => last >= at + 2
}

/** Whether `pattern` holds an unescaped `*`, `?` or closed `[…]`. */
export const hasGlob = ({ pattern }) => {
  const opensClass = classOpener({ glob: pattern })
  return pattern
    .matchAll(GLOB_SPECIAL)
    .some(
      ({ 0: token, index }) =>
        !token.startsWith(ESCAPE) &&
        (token !== '[' || opensClass({ at: index }))
    )
}

const isStar = ({ token }) => token?.star === true

/** The tokens of `glob` read in `mode` (GLOB_MODE). */
export const tokensOf = ({ glob, mode }) => {
  const tokens = []
  const manifest = mode === GLOB_MODE.manifest
  const crossing =
    mode === GLOB_MODE.manifest || mode === GLOB_MODE.findName
  const dotless = mode === GLOB_MODE.bash || mode === GLOB_MODE.findName
  const opensClass = classOpener({ glob })
  const starts = () => {
    const last = tokens.at(-1)
    return last === undefined || last.char === SEPARATOR
  }
  const pushWild = ({ any }) => {
    const last = tokens.at(-1)
    if (!any && (isStar({ token: last }) || last === GLOBSTAR)) return
    const noDot = dotless && starts()
    if (any) tokens.push(noDot ? ANY_NO_DOT : ANY)
    else tokens.push(noDot ? STAR_NO_DOT : STAR)
  }
  // The place in `glob`: each step reads what starts there and moves past
  // it, never by less than one character.
  const cursor = { at: 0 }
  const step = () => {
    const i = cursor.at
    const c = glob[i]
    if (!manifest && c === ESCAPE && i + 1 < glob.length) {
      tokens.push(lit({ char: glob[i + 1] }))
      cursor.at = i + 2
    } else if (c === '*' && crossing && glob[i + 1] === '*') {
      // `**/` matches no folder or many; `/**` anything below the folder,
      // and the folder itself is a held folder (policy.heldFoldersOf).
      if (glob[i + 2] === SEPARATOR) {
        tokens.push(SKIP_FOLDERS, GLOBSTAR, lit({ char: SEPARATOR }))
        cursor.at = i + 3
      } else {
        tokens.push(GLOBSTAR)
        cursor.at = i + 2
      }
    } else if (!manifest && c === '[' && opensClass({ at: i })) {
      pushWild({ any: true })
      cursor.at = glob.indexOf(']', i + 2) + 1
    } else {
      if (c === '*' && mode === GLOB_MODE.findPath) tokens.push(GLOBSTAR)
      else if (c === '*') pushWild({ any: false })
      else if (!manifest && c === '?') pushWild({ any: true })
      else tokens.push(lit({ char: c }))
      cursor.at = i + 1
    }
  }
  repeat({
    bound: glob.length,
    step: () => {
      if (cursor.at >= glob.length) return false
      step()
      return true
    }
  })
  return tokens
}

const isWild = ({ token }) => isStar({ token }) || token === GLOBSTAR

// Whether one character can be read by both tokens; `fresh` says the
// token has read nothing yet, so a no-dot one cannot read a dot.
const share = ({ a, b, freshA, freshB }) => {
  if (a.char !== undefined && b.char !== undefined)
    return a.char === b.char
  const char = a.char ?? b.char
  if (char === undefined) return true
  const [other, fresh] = a.char === undefined ? [a, freshA] : [b, freshB]
  if (other === GLOBSTAR) return true
  if (char === SEPARATOR) return false
  return !(char === DOT && other.noDot && fresh)
}

/**
 * Whether some path is named by both token lists: a walk over their pairs
 * of positions, linear in the product of their lengths. A state also says
 * whether each side's wildcard has read a character yet.
 */
export const globsIntersect = ({ a, b }) => {
  const seen = new Set()
  const queue = [[0, 0, true, true]]
  const walk = { found: false }
  // One state off the queue: a pair of positions, and whether each side's
  // wildcard has read a character. A state seen before is dropped.
  const visit = () => {
    const [i, j, freshA, freshB] = queue.pop()
    const key = `${i},${j},${freshA},${freshB}`
    if (seen.has(key)) return
    seen.add(key)
    if (i === a.length && j === b.length) {
      walk.found = true
      return
    }
    const x = a[i]
    const y = b[j]
    if (x === SKIP_FOLDERS || y === SKIP_FOLDERS) {
      if (x === SKIP_FOLDERS) {
        queue.push([i + 1, j, true, freshB], [i + x.skip, j, true, freshB])
      } else {
        queue.push([i, j + 1, freshA, true], [i, j + y.skip, freshA, true])
      }
      return
    }
    if (x !== undefined && isWild({ token: x })) {
      queue.push([i + 1, j, true, freshB])
    }
    if (y !== undefined && isWild({ token: y })) {
      queue.push([i, j + 1, freshA, true])
    }
    if (
      x !== undefined &&
      y !== undefined &&
      share({ a: x, b: y, freshA, freshB })
    ) {
      const stayA = isWild({ token: x })
      const stayB = isWild({ token: y })
      queue.push([stayA ? i : i + 1, stayB ? j : j + 1, !stayA, !stayB])
    }
  }
  // Each distinct state pushes at most three more, so the pops are bounded
  // by three per state, past the positions a skip can jump to.
  const states = (a.length + SKIP_FOLDERS.skip + 1) *
    (b.length + SKIP_FOLDERS.skip + 1) * 4
  repeat({
    bound: 3 * states + 1,
    step: () => {
      if (walk.found || queue.length === 0) return false
      visit()
      return true
    }
  })
  // A walk the bound cut short may yet meet: read as one that does.
  return walk.found || queue.length > 0
}

const unescaped = ({ text }) => text.replace(/\\(.)/gsu, '$1')

/**
 * The folder of `pattern` before its first wildcard segment, unescaped, and
 * the rest of it, as written.
 */
export const literalHead = ({ pattern }) => {
  const segments = pattern.split(SEPARATOR)
  const at = segments.findIndex((segment) => hasGlob({ pattern: segment }))
  const head = at < 0 ? segments.slice(0, -1) : segments.slice(0, at)
  return {
    dir: unescaped({ text: head.join(SEPARATOR) }),
    rest: segments.slice(at < 0 ? -1 : at).join(SEPARATOR)
  }
}

const ruleMet = ({ home, mode, policy, relative }) => {
  const tokens = tokensOf({ glob: relative, mode })
  const meets = ({ glob }) =>
    globsIntersect({
      a: tokens,
      b: tokensOf({ glob: glob.toLowerCase(), mode: GLOB_MODE.manifest })
    })
  const rules = rulesOf({ home, policy }).map((rule) => ({
    glob: home ? rule.glob.slice(HOME_PREFIX.length) : rule.glob,
    rule
  }))
  const direct = rules.find(({ glob }) => meets({ glob }))
  if (direct !== undefined) {
    return { glob: direct.rule.glob, what: direct.rule.what }
  }
  const held =
    rules.find(({ glob }) =>
      heldFoldersOf({ glob }).some((folder) => meets({ glob: folder }))
    ) ??
    (!home && meets({ glob: CHANGE_FOLDER_RULE.glob })
      ? { rule: CHANGE_FOLDER_RULE }
      : undefined)
  if (held !== undefined) {
    return { glob: held.rule.glob, held: true, what: held.rule.what }
  }
  return !home && GIT_GLOBS.some((glob) => meets({ glob }))
    ? { ...GIT_RULE }
    : undefined
}

/**
 * The rule a glob the guard cannot expand could name, read against every
 * checkout that holds its literal folder and against the home folder, or
 * undefined.
 */
export const patternRule = ({ cwd, host, mode, pattern, policy }) => {
  const { dir, rest } = literalHead({ pattern })
  const where = cachedClassify({ cwd, host, text: dir === '' ? '.' : dir })
  const joined = ({ base }) =>
    base === '' ? rest : `${base}${SEPARATOR}${rest}`
  const inRoots = (where.roots ?? []).reduce(
    (found, { relative }) =>
      found ??
      ruleMet({
        home: false,
        mode,
        policy,
        relative: joined({ base: relative.toLowerCase() })
      }),
    undefined
  )
  if (inRoots !== undefined || where.homeRelative === undefined) {
    return inRoots
  }
  return ruleMet({
    home: true,
    mode,
    policy,
    relative: joined({ base: where.homeRelative.toLowerCase() })
  })
}

/**
 * What `pattern` matches on the disk, as absolute paths; undefined when the
 * host cannot expand it or it matches more than MAX_GLOB_MATCHES paths.
 */
export const expandGlob = ({ cwd, host, pattern }) => {
  if (typeof host.glob !== 'function' || pattern.includes(ESCAPE)) {
    return undefined
  }
  const found = host.glob({ cwd, pattern })
  return Array.isArray(found) && found.length <= MAX_GLOB_MATCHES
    ? found
    : undefined
}
