// ---------------------------------------------------------------------------
// policy — what the write guard reads: the rule files of
// `.agents/contracts/write-guard.json`, and who the payload's caller is
// under `.agents/agent-context.json`. Nothing it reads switches the guard
// off. A rule entry may say `"approvable": false`: no approval of an SDD
// change covers a file it matches (approvals.mjs). Three rules are held
// here rather than in the policy, so no edit of the policy can drop them: a
// `.git` below a checkout root, an approval record, and an SDD change folder
// written whole by a shell command.
//
// A file that cannot be read loads as an Error rather than throwing, so the
// decision engine can still refuse or ask instead of letting a crash wave
// the call through: a PreToolUse hook that throws lets the call run.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { globToRegExp } from '../../manifest.mjs'

export const POLICY_FILE = '.agents/contracts/write-guard.json'
export const AGENT_CONTEXT_FILE = '.agents/agent-context.json'

export const ACTOR_KIND = Object.freeze({
  main: 'main',
  readOnly: 'read-only',
  surface: 'surface',
  unknown: 'unknown',
  writer: 'writer'
})

const readJson = ({ path, root }) => {
  try {
    return JSON.parse(readFileSync(join(root, path), 'utf8'))
  } catch (error) {
    return new Error(`${path} cannot be read: ${error.message}`)
  }
}

export const loadGuardFiles = ({ root }) => ({
  agentContext: readJson({ path: AGENT_CONTEXT_FILE, root }),
  policy: readJson({ path: POLICY_FILE, root })
})

const isRecord = ({ value }) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isText = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''

const policyProblem = ({ policy }) => {
  if (policy instanceof Error) return policy.message
  if (!isRecord({ value: policy })) return 'it is not an object'
  const { ruleFiles } = policy
  if (!Array.isArray(ruleFiles) || ruleFiles.length === 0) {
    return 'ruleFiles is not a non-empty list'
  }
  const bad = ruleFiles.find(
    (rule) =>
      !isRecord({ value: rule }) ||
      !isText({ value: rule.glob }) ||
      !isText({ value: rule.what }) ||
      (Object.hasOwn(rule, 'approvable') &&
        typeof rule.approvable !== 'boolean')
  )
  return bad === undefined
    ? null
    : `the rule ${JSON.stringify(bad)} needs a glob and a what, and an ` +
        'approvable, when it has one, of true or false'
}

// Whether approval records count: `build` honours them, while the harness
// is still being shaped; `stable`, a missing key or any other value reads
// none, so every rule-file write asks. A project /init makes is `stable`
// (scripts/init-project.mjs).
export const APPROVALS_MODE = Object.freeze({
  build: 'build',
  stable: 'stable'
})

export const approvalsModeOf = ({ policy }) =>
  policy?.approvals === APPROVALS_MODE.build
    ? APPROVALS_MODE.build
    : APPROVALS_MODE.stable

export const assertPolicy = ({ policy }) => {
  const problem = policyProblem({ policy })
  if (problem !== null) {
    throw new Error(
      problem.startsWith(POLICY_FILE)
        ? problem
        : `${POLICY_FILE} is malformed: ${problem}`
    )
  }
}

// A glob that starts `~/` names a file of the home folder, matched against
// the path relative to it; every other glob is read relative to a checkout.
export const HOME_PREFIX = '~/'

// A `.git` below a checkout root moves the root every glob is read from, so
// it is a rule path whatever the policy lists. It is not a policy entry,
// so no edit of the policy can drop it.
export const GIT_RULE = Object.freeze({
  glob: '**/.git',
  what: 'a .git file or folder, which moves the root every rule glob is read from'
})

const GIT_SEGMENT = /(?:^|\/)\.git(?:\/|$)/iu

// An approval record lets the guard skip asking about the rule files it
// lists (approvals.mjs), so it is a rule file whatever the policy lists, and
// no approval covers it. `pnpm run init` prunes `openspec/changes/**`, so a
// policy entry for it would match no file in a project made from the
// template.
export const APPROVAL_RULE = Object.freeze({
  approvable: false,
  glob: 'openspec/changes/**/approval.json',
  what: 'an approval record, which lets the write guard skip asking about the rule files it lists'
})

const ENGINE_RULES = Object.freeze([APPROVAL_RULE])

// A change folder itself, written whole by a shell command (created,
// copied, moved, poured into, extracted into or removed), could place an
// approval record its file glob never sees by name: a record built outside
// the checkout, or one moved back out of the archive. So the folder holds
// one, whatever it holds on disk. The archive folder grants nothing, and a
// folder inside a change cannot hold a record the guard reads.
export const CHANGE_FOLDER_RULE = Object.freeze({
  approvable: false,
  glob: 'openspec/changes/*',
  what: 'an SDD change folder, where a folder written whole could place an approval record'
})

const ARCHIVE_FOLDER = 'openspec/changes/archive'

const changeFolderRuleFor = ({ folder }) =>
  folder !== ARCHIVE_FOLDER &&
  globMatches({ glob: CHANGE_FOLDER_RULE.glob, path: folder })
    ? { ...asRule({ rule: CHANGE_FOLDER_RULE }), held: true }
    : undefined

export const globMatches = ({ glob, path }) =>
  globToRegExp({ pattern: glob.toLowerCase() }).test(path.toLowerCase())

const asRule = ({ rule }) =>
  rule === undefined ? undefined : { glob: rule.glob, what: rule.what }

/**
 * The rule entries read against a path relative to a checkout (`home`
 * false: the engine's own rules first, then the policy's) or to the home
 * folder (`home` true: the policy's `~/` entries, as written).
 */
export const rulesOf = ({ home = false, policy }) =>
  home
    ? policy.ruleFiles.filter(({ glob }) => glob.startsWith(HOME_PREFIX))
    : [
        ...ENGINE_RULES,
        ...policy.ruleFiles.filter(
          ({ glob }) => !glob.startsWith(HOME_PREFIX)
        )
      ]

/** Whether `relative` holds a `.git` segment, which is GIT_RULE's. */
export const isGitPath = ({ relative }) => GIT_SEGMENT.test(relative)

// The rule a checkout-relative path falls under, or undefined.
export const ruleFor = ({ policy, relative }) =>
  isGitPath({ relative })
    ? { ...GIT_RULE }
    : asRule({
        rule: rulesOf({ policy }).find(({ glob }) =>
          globMatches({ glob, path: relative })
        )
      })

// The rule a path relative to the home folder falls under, or undefined.
export const homeRuleFor = ({ policy, relative }) =>
  asRule({
    rule: rulesOf({ home: true, policy }).find(({ glob }) =>
      globMatches({
        glob: glob.slice(HOME_PREFIX.length),
        path: relative
      })
    )
  })

// The folder below which a glob matches: its segments before the first
// one with a wildcard or, for a glob with none, the folder of the file it
// names. Empty for a glob that matches at the root.
const folderBelowOf = ({ glob }) => {
  const segments = glob.toLowerCase().split('/')
  const wild = segments.findIndex((segment) => segment.includes('*'))
  return segments.slice(0, wild < 0 ? -1 : wild).join('/')
}

/**
 * Every folder below which `glob` matches, from its own folder up to the
 * first segment: `.claude/skills/**` gives `.claude/skills` and `.claude`.
 * A glob that matches at the root gives none.
 */
export const heldFoldersOf = ({ glob }) => {
  const below = folderBelowOf({ glob })
  if (below === '') return []
  const segments = below.split('/')
  return segments
    .map((_, at) => segments.slice(0, at + 1).join('/'))
    .reverse()
}

const heldBy = ({ globs, relative }) => {
  const folder = relative.toLowerCase().replace(/\/+$/u, '')
  if (folder === '') return undefined
  const found = globs.find(
    ({ below }) =>
      below !== '' && (below === folder || below.startsWith(`${folder}/`))
  )
  return found === undefined
    ? undefined
    : { ...asRule({ rule: found.rule }), held: true }
}

/**
 * The rule whose files a checkout-relative folder holds, marked `held`, or
 * undefined: a shell command that deletes, moves or overwrites the folder
 * rewrites them. The root holds every rule, so it is never read this way.
 * An SDD change folder holds an approval record (CHANGE_FOLDER_RULE).
 */
export const heldRuleFor = ({ policy, relative }) =>
  heldBy({
    globs: rulesOf({ policy }).map((rule) => ({
      below: folderBelowOf({ glob: rule.glob }),
      rule
    })),
    relative
  }) ??
  changeFolderRuleFor({
    folder: relative.toLowerCase().replace(/\/+$/u, '')
  })

// The same for a folder of the home folder and the user-level rules.
export const homeHeldRuleFor = ({ policy, relative }) =>
  heldBy({
    globs: rulesOf({ home: true, policy }).map((rule) => ({
      below: folderBelowOf({
        glob: rule.glob.slice(HOME_PREFIX.length)
      }),
      rule
    })),
    relative
  })

const unknown = ({ name, problem }) => ({
  kind: ACTOR_KIND.unknown,
  name,
  problem
})

const folderOf = ({ prefix }) =>
  prefix.replaceAll('\\', '/').replace(/\/+$/u, '').toLowerCase()

/**
 * Who makes the call. Claude Code sets `agent_type` inside a subagent, and
 * the main session carries none, so the main session needs no agent
 * context. An agent the context does not list is a writer; one whose entry
 * cannot be read is unknown, and the engine refuses it.
 */
export const actorFor = ({ agentContext, payload }) => {
  const name = payload?.agent_type
  if (typeof name !== 'string')
    return { kind: ACTOR_KIND.main, name: null }
  if (agentContext instanceof Error) {
    return unknown({ name, problem: agentContext.message })
  }
  const agents = agentContext?.agents
  if (!isRecord({ value: agents })) {
    return unknown({
      name,
      problem: `${AGENT_CONTEXT_FILE} holds no "agents" object`
    })
  }
  if (!Object.hasOwn(agents, name)) {
    return { kind: ACTOR_KIND.writer, name }
  }
  const entry = agents[name]
  const problem = `${AGENT_CONTEXT_FILE} has a malformed entry for ${name}`
  if (!isRecord({ value: entry })) return unknown({ name, problem })
  if (
    Object.hasOwn(entry, 'writes') &&
    typeof entry.writes !== 'boolean'
  ) {
    return unknown({ name, problem })
  }
  if (entry.writes === false) return { kind: ACTOR_KIND.readOnly, name }
  if (!Object.hasOwn(entry, 'surface')) {
    return { kind: ACTOR_KIND.writer, name }
  }
  const { surface } = entry
  if (
    !Array.isArray(surface) ||
    surface.length === 0 ||
    !surface.every((prefix) => isText({ value: prefix }))
  ) {
    return unknown({ name, problem })
  }
  return {
    kind: ACTOR_KIND.surface,
    name,
    surface: surface.map((prefix) => folderOf({ prefix }))
  }
}
