// ---------------------------------------------------------------------------
// target — the finding for one written path, by actor: what the file tools
// and every shell writer share, so a path is judged the same whichever tool
// writes it.
//
//   | Target                         | Read-only | Surface agent     | Anyone else |
//   | scratch or a sink              | —         | —                 | —           |
//   | rule file                      | deny      | ask               | ask         |
//   | rule file an approval covers   | deny      | as its path below | —           |
//   | surface path                   | n/a       | —                 | —           |
//   | other path, contained          | deny      | deny              | —           |
//   | other path, not contained      | deny      | —                 | —           |
//   | depends on an unset variable   | deny      | deny if contained | opaque      |
//   | a SAFE segment, not a rule     | deny      | deny if contained | opaque      |
//   |                                |           | outside, else     |             |
//   |                                |           | opaque            |             |
//
// `contained` says whether the actor's containment applies to the writer:
// always for a read-only agent, and for a surface agent only for the
// commands it is held to. "opaque" is a finding the guard cannot settle:
// decide asks about it only when the command names a rule path. `holds`
// makes a folder that holds rule files count as one, for the shell
// writers. A rule file an open approval of its checkout lists
// (approvals.mjs) is judged as any other path; an ask about one it does
// not cover carries the coverage on its rule, for the reason to name. A
// spelling paths.mjs cannot read throws, and decide refuses a policed
// agent and asks anyone else.
// ---------------------------------------------------------------------------

import { approvalFor } from './approvals.mjs'
import { cachedClassify, isAbsolutePath, TARGET_KIND } from './paths.mjs'
import {
  ACTOR_KIND,
  GIT_RULE,
  heldRuleFor,
  homeHeldRuleFor,
  homeRuleFor,
  ruleFor
} from './policy.mjs'
import { SAFE, UNKNOWN } from './scan.mjs'
import {
  CLAUDE_FOLDER,
  CLAUDE_WORKTREES,
  FINDING_KIND,
  LEVEL,
  UNKNOWN_FOLDER
} from './target.constant.mjs'
export { FINDING_KIND, LEVEL } from './target.constant.mjs'

const firstRule = ({ read, roots }) =>
  roots.reduce(
    (found, { relative }) => found ?? read({ relative }),
    undefined
  )

/**
 * The rule the target falls under, read against every checkout that holds
 * it, so a `.git` planted inside one cannot hide a rule file below it, and
 * against the home folder for the user-level files; with `holds`, also a
 * rule whose files the target, a folder, holds.
 */
export const ruleOf = ({ holds = false, policy, where }) => {
  const roots = where.roots ?? []
  const home = where.homeRelative
  const direct =
    firstRule({
      read: ({ relative }) => ruleFor({ policy, relative }),
      roots
    }) ??
    (home === undefined
      ? undefined
      : homeRuleFor({ policy, relative: home }))
  if (direct !== undefined || !holds) return direct
  return (
    firstRule({
      read: ({ relative }) => heldRuleFor({ policy, relative }),
      roots
    }) ??
    (home === undefined
      ? undefined
      : homeHeldRuleFor({ policy, relative: home }))
  )
}

/**
 * The rule of `ruleOf` that an open approval does not cover, carrying that
 * coverage as `approval`, or undefined: no rule, or one an approval covers.
 */
export const uncoveredRuleOf = ({
  holds = false,
  host,
  policy,
  where
}) => {
  const rule = ruleOf({ holds, policy, where })
  if (rule === undefined) return undefined
  const approval = approvalFor({ holds, host, policy, rule, where })
  return approval.covered ? undefined : { ...rule, approval }
}

export const inSurface = ({ actor, relative }) => {
  const path = relative.toLowerCase()
  return actor.surface.some(
    (folder) => path === folder || path.startsWith(`${folder}/`)
  )
}

/**
 * Whether a path sits in a `.claude/` folder, where bypass mode approves an
 * ask unseen: at any depth, so a checkout nested inside one hides nothing,
 * and leaving out the checkouts Claude Code keeps under `.claude/worktrees/`.
 */
export const inClaudeFolder = ({ path }) =>
  CLAUDE_FOLDER.test(path.replaceAll('\\', '/').replace(CLAUDE_WORKTREES, ''))

const finding = ({ kind, level, ...details }) => ({
  kind,
  level,
  ...details
})

/**
 * The finding for a write of `text`, resolved against `cwd` (null after a
 * `cd` the guard cannot follow): undefined, or { level, kind, rule, where,
 * names }. `unknown` names what an UNKNOWN in the text depends on.
 * `makesNoFile` says the write only makes an empty folder (mkdir): no rule
 * but the one on a `.git` asks for it, while a read-only or a surface agent
 * is still held.
 */
export const judgeTarget = ({
  actor,
  contained,
  cwd,
  holds = false,
  host,
  makesNoFile = false,
  placeholders = false,
  policy,
  text,
  unknown = []
}) => {
  const readOnly = actor.kind === ACTOR_KIND.readOnly
  // Containment holds a read-only agent always and a surface agent when
  // the writer says so; nobody else, so no target refuses the main session.
  const held = readOnly || (actor.kind === ACTOR_KIND.surface && contained)
  const unresolved =
    placeholders &&
    (text.includes(UNKNOWN) ||
      (cwd === null && !isAbsolutePath({ host, text })))
  if (unresolved) {
    return finding({
      kind: FINDING_KIND.variable,
      level: held ? LEVEL.deny : LEVEL.opaque,
      names: unknown.length > 0 ? unknown : [UNKNOWN_FOLDER]
    })
  }
  const where = cachedClassify({ cwd: cwd ?? undefined, host, text })
  if (
    where.kind === TARGET_KIND.sink ||
    where.kind === TARGET_KIND.scratch
  ) {
    return undefined
  }
  if (readOnly) {
    const rule = ruleOf({ holds, policy, where })
    return rule === undefined
      ? finding({
          kind: FINDING_KIND.readOnly,
          level: LEVEL.deny,
          where: where.kind
        })
      : finding({ kind: FINDING_KIND.rule, level: LEVEL.deny, rule })
  }
  const uncovered = uncoveredRuleOf({ holds, host, policy, where })
  // An empty folder (mkdir) writes no rule file, and carries no record. A
  // `.git` still asks: even an empty one makes its folder a checkout root.
  const rule =
    makesNoFile && uncovered?.glob !== GIT_RULE.glob ? undefined : uncovered
  if (rule !== undefined) {
    return finding({
      claudeFolder: inClaudeFolder({ path: where.path }),
      kind: FINDING_KIND.rule,
      level: LEVEL.ask,
      rule
    })
  }
  const outsideSurface =
    held &&
    !(
      where.kind === TARGET_KIND.repo &&
      inSurface({ actor, relative: where.relative })
    )
  if (outsideSurface) {
    return finding({ kind: FINDING_KIND.surface, level: LEVEL.deny })
  }
  // One segment the guard cannot spell may still be a rule file's name.
  return placeholders && text.includes(SAFE)
    ? finding({ kind: FINDING_KIND.uncertain, level: LEVEL.opaque })
    : undefined
}
