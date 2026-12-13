#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-skills — the seven ticket skills carry the sections the flow needs.
//
// The ticket flow is seven skills under .claude/skills/: `ticket-flow`, the
// contract every role reads first; five role procedures (`po-ticket`,
// `refine-ticket`, `dev-ticket`, `qa-ticket`, `release-ticket`) that open by
// sending the reader to it and never copy it; and `process-intake`, which
// writes a project's layer from a template in its folder. A skill that loses
// a state, a role, a board operation or a section reads as whole to the agent
// that loads it, and nothing else notices, so this check holds each to its
// contract:
//
//   - every skill: a frontmatter `name` that is its folder, a description
//     with USE WHEN and DO NOT USE, a CONTRACT and an Output section;
//   - `ticket-flow`: its sections, a row for every state (Dropped among
//     them), role and board operation, board operations that name the board
//     the source of every open ticket, a pre-flight that names
//     `process-intake`, roles that name the three leads (`Three roles are
//     leads`), say that no lead
//     archives another and let QA run in parallel except in an area whose
//     QA is one queue, a Dropped section whose drop record names
//     `Superseded by:`, messages that name the hotfix's line
//     `<id> ready to merge, hotfix`, the drop's line `<id> dropped`, the
//     `request: <the change>` to the PO, a release line that tells the PO
//     and every other lead, and the five lines of a turn (rule 9), rules
//     that name
//     both merge policies, an approval rule that names the lead's relay
//     (rule 6), a rule that a worker never asks the owner on its own screen
//     (rule 10), a ticket identity that names `branchTypes` and
//     the `json ticket-identity` block, its ticket and release templates,
//     the ticket's target version marked required, and messages that name
//     `<id> bring current`, the architect's word to the dev session, and
//     the dev session's `<id> current <sha>` back;
//   - a role skill: a first paragraph that names ticket-flow's SKILL.md, and
//     neither of the contract's two tables; `po-ticket` a drop step that
//     sends `<id> dropped`, and no `edits:`, since the PO does no repository
//     work; `refine-ticket` a turns and sessions section, where it grants
//     the turns, a drop step that names `<id> dropped`, a close
//     step that records the closed tickets in the plan's closed ticket
//     catalog, one pull request per close or release, and a dropped one in
//     its `### Dropped tickets` table, a merge queue that names both merge
//     policies, brings the catalog pull request current itself and checks
//     its rows against the board, asks the dev session to bring a ticket's
//     pull request current with `<id> bring current` and sends a code
//     conflict back to the dev session, a release step that names the
//     hotfix's line; `dev-ticket` a bring-current section that answers
//     `<id> current <sha>` and a changes requested section that stops on
//     `<id> dropped`; `qa-ticket` a checkout
//     step that adds a `--detach` worktree, a decide step that pushes
//     `HEAD:<branch>`, a hand-off step that names its
//     `<id> ready to merge, PR #<n>` line and the hotfix's line, a step that
//     stops on `<id> dropped` when the architect writes back, no move of a
//     ticket to Done or back from Ready to merge, both the architect's, and
//     no `<id> bring current`, which is the dev session's to answer; and
//     `release-ticket` its owner's word step, which names the architect's
//     relay (`ticket-flow` rule 6), that step and the step of each target
//     saying that the session asks the owner nothing on its own screen, its
//     deploy targets, branching, migrations and a hotfix
//     section in which QA leaves the hotfix at Ready to merge;
//   - `process-intake`: a mapping step that names both merge policies, the
//     `json ticket-identity` block and `gateBudget`, and the template of the
//     project layer, with a row for every board operation and every state, a
//     board adapter that names the board the source of every open ticket, its
//     deploy targets, a turns and sessions section, a merge policy section
//     that names both policies and
//     whose Policy line names `delivery.mergePolicy` in
//     .agents/harness.config.json, a branching model whose production
//     branch line gives `production` as the default, and a ticket identity
//     section holding
//     one block that verify-ticket-branch reads with no finding and whose
//     fields are its defaults, so the contract, the template and the check
//     agree;
//   - every section above that names both merge policies also names
//     .agents/harness.config.json, where the project records its own; and
//     the two that read it, ticket-flow's rules and refine-ticket's merge
//     queue, fail closed (a value other than `low-risk`, a missing file, or
//     a file that does not parse means `manual`) and read it from the
//     default branch's copy, never from the pull request's own branch,
//     which could otherwise change its own policy.
//
// `run` is pure: it decides on the files `collectContext` gathers, so a case
// drives it from synthetic skills.
//
// Usage:
//   node scripts/verify-skills.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { defineGate, reportGate } from './gate/gate.mjs'
import { HARNESS_CONFIG } from './verify-harness-config.mjs'
import {
  DEFAULT_IDENTITY,
  IDENTITY_INFO,
  readIdentityBlock
} from './verify-ticket-branch.mjs'
import {
  ASKS_NOTHING,
  BACK_FROM_READY,
  BOARD_SOURCE,
  BRING_CURRENT_MESSAGE,
  BRING_IT_CURRENT,
  CATALOG_BOARD_CHECK,
  CATALOG_CURRENT,
  CELL_SEPARATOR,
  CLOSED_CATALOG,
  CONFLICT_TO_DEV,
  CONTRACT_LINK,
  CURRENT_MESSAGE,
  DEFAULT_PRODUCTION_BRANCH,
  DETACHED_CHECKOUT,
  DOC_DRIFT_REPORT,
  DONE_MOVE,
  DO_NOT_USE,
  DROPPED_MESSAGE,
  DROPPED_TABLE,
  EDITS,
  EVERY_LEAD_TOLD,
  FINDING_KIND,
  FRONTMATTER_FENCE,
  GATE_BUDGET_KEY,
  HEAD_PUSH,
  HERE,
  HOTFIX_LEFT,
  HOTFIX_MESSAGE,
  LEADS_NAMED,
  LINE_BREAK,
  NAME_LINE,
  NOT_FOUND,
  NO_LEAD_ARCHIVES,
  ONE_PULL_REQUEST,
  OPERATIONS_TABLE_HEADER,
  OWNER_CONTACT,
  POLICY_FAILS_CLOSED,
  POLICY_FROM_DEFAULT_BRANCH,
  QA_ONE_QUEUE,
  READY_TO_MERGE_MESSAGE,
  RELAY_ELSEWHERE,
  RELAY_REFERENCE,
  RELAY_RULE,
  REQUEST_MESSAGE,
  ROOT_FLAG,
  SECTION,
  SKILLS_ROOT,
  SKILL_FILE,
  STATES_TABLE_HEADER,
  SUPERSEDED_BY,
  TABLE_LINE,
  TITLE,
  TURN_MESSAGES,
  USE_WHEN,
  VERSION_REQUIRED,
  SKILL_CONTRACTS,
  codeOf,
  mergePolicySource
} from './verify-skills.constant.mjs'
export {
  DEFAULT_MERGE_POLICY,
  FINDING_KIND,
  MERGE_POLICIES,
  OPERATIONS,
  OPERATIONS_TABLE_HEADER,
  ROLES,
  SKILLS_ROOT,
  SKILL_CONTRACTS,
  SKILL_FILE,
  STATES,
  STATES_TABLE_HEADER
} from './verify-skills.constant.mjs'

const linesOf = ({ text }) => text.split(LINE_BREAK)

const cellsOf = ({ line }) =>
  line
    .trim()
    .replace(/^\|/u, '')
    .replace(/\|$/u, '')
    .split(CELL_SEPARATOR)
    .map((cell) => cell.trim())

const sameCells = ({ cells, header }) =>
  cells.length === header.length &&
  cells.every((cell, index) => cell === header[index])

const isHeader = ({ header, line }) =>
  TABLE_LINE.test(line) && sameCells({ cells: cellsOf({ line }), header })

// The lines of a section: from its heading to the next `## ` heading.
const sectionOf = ({ heading, lines }) => {
  const start = lines.indexOf(heading)
  if (start === NOT_FOUND) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => SECTION.test(line))
  return end === NOT_FOUND ? rest : rest.slice(0, end)
}

// The first cell of every row of the table under `header`, the header and
// its divider excluded; null when the section holds no such table.
const tableKeys = ({ header, lines }) => {
  const start = lines.findIndex((line) => isHeader({ header, line }))
  if (start === NOT_FOUND) return null
  const rows = lines.slice(start + 2)
  const end = rows.findIndex((line) => !TABLE_LINE.test(line))
  return (end === NOT_FOUND ? rows : rows.slice(0, end)).map(
    (line) => cellsOf({ line })[0]
  )
}

const finding = ({ detail, folder, kind, path }) => ({
  detail: `${path}: ${detail}`,
  folder,
  kind
})

const judgeTables = ({ folder, lines, path, tables = [] }) =>
  tables.flatMap(({ header, heading, keys }) => {
    const section = sectionOf({ heading, lines })
    if (section === null) return []
    const listed = tableKeys({ header, lines: section })
    if (listed === null) {
      return [
        finding({
          detail: `the section ${heading} holds no table | ${header.join(' | ')} |`,
          folder,
          kind: FINDING_KIND.table,
          path
        })
      ]
    }
    return keys
      .filter((key) => !listed.includes(key))
      .map((key) =>
        finding({
          detail: `the table under ${heading} has no row for ${key}`,
          folder,
          kind: FINDING_KIND.row,
          path
        })
      )
  })

const judgeMentions = ({ folder, lines, mentions = [], path }) =>
  mentions.flatMap(({ heading, text }) => {
    const section = sectionOf({ heading, lines })
    if (section === null || section.some((line) => line.includes(text))) {
      return []
    }
    return [
      finding({
        detail: `the section ${heading} does not name ${text}`,
        folder,
        kind: FINDING_KIND.mention,
        path
      })
    ]
  })

// Text a file must not hold anywhere: a role skill that holds it does what
// another role owns.
const judgeForbids = ({ folder, forbids = [], lines, path }) =>
  forbids
    .filter(({ text }) => lines.some((line) => line.includes(text)))
    .map(({ text, why }) =>
      finding({
        detail: `names ${text}, which it must not: ${why}`,
        folder,
        kind: FINDING_KIND.forbidden,
        path
      })
    )

// The line a section gives its default in: the field, then the default
// value alone, as in "- **Policy:** `manual`".
const judgeDefaults = ({ defaults = [], folder, lines, path }) =>
  defaults.flatMap(({ field, heading, value }) => {
    const section = sectionOf({ heading, lines })
    if (section === null) return []
    const line = section.find((item) => item.trim().startsWith(field))
    if (line === undefined) {
      return [
        finding({
          detail: `the section ${heading} has no line ${field}, which owes the default ${value}`,
          folder,
          kind: FINDING_KIND.value,
          path
        })
      ]
    }
    const given = line.trim().slice(field.length).trim()
    return given === value
      ? []
      : [
          finding({
            detail: `the line ${field} under ${heading} gives ${given === '' ? 'nothing' : given}, not the default ${value}`,
            folder,
            kind: FINDING_KIND.value,
            path
          })
        ]
  })

const sameValue = ({ left, right }) =>
  JSON.stringify(left) === JSON.stringify(right)

// The one ticket identity block a section holds, as the branch check reads
// it: no finding of its own, and every field the branch check's default.
const judgeIdentity = ({ folder, identity, lines, path }) => {
  if (identity === undefined) return []
  const section = sectionOf({ heading: identity.heading, lines })
  if (section === null) return []
  const at = `the section ${identity.heading}`
  const report = ({ detail }) =>
    finding({ detail, folder, kind: FINDING_KIND.value, path })
  const { fields, problems } = readIdentityBlock({
    text: section.join('\n')
  })
  if (problems.length > 0) {
    return problems.map((problem) =>
      report({ detail: `${at}: ${problem}` })
    )
  }
  if (fields === null) {
    return [
      report({
        detail:
          `${at} holds no ${codeOf({ text: IDENTITY_INFO })} block, which ` +
          "owes the branch check's defaults"
      })
    ]
  }
  return Object.entries(DEFAULT_IDENTITY)
    .filter(
      ([field, value]) => !sameValue({ left: fields[field], right: value })
    )
    .map(([field, value]) =>
      report({
        detail:
          `${at}: the block's ${field} is ${JSON.stringify(fields[field])}, ` +
          `not the default ${JSON.stringify(value)}`
      })
    )
}

// The headings, tables, mentions, defaults and forbidden text a file owes; every file a
// contract names is judged by this, SKILL.md and the templates alike.
const judgeBody = ({ folder, lines, path, spec }) => [
  ...spec.headings
    .filter((heading) => !lines.includes(heading))
    .map((heading) =>
      finding({
        detail: `has no section ${heading}`,
        folder,
        kind: FINDING_KIND.heading,
        path
      })
    ),
  ...judgeTables({ folder, lines, path, tables: spec.tables }),
  ...judgeMentions({ folder, lines, mentions: spec.mentions, path }),
  ...judgeDefaults({ defaults: spec.defaults, folder, lines, path }),
  ...judgeForbids({ folder, forbids: spec.forbids, lines, path }),
  ...judgeIdentity({ folder, identity: spec.identity, lines, path })
]

const readFrontmatter = ({ lines }) => {
  if (lines[0] !== FRONTMATTER_FENCE) return null
  const end = lines.indexOf(FRONTMATTER_FENCE, 1)
  return end === NOT_FOUND ? null : lines.slice(1, end)
}

const judgeFrontmatter = ({ folder, lines, path }) => {
  const head = readFrontmatter({ lines })
  if (head === null) {
    return [
      finding({
        detail:
          'has no frontmatter between --- fences, so no runtime reads its ' +
          'name or its triggers',
        folder,
        kind: FINDING_KIND.frontmatter,
        path
      })
    ]
  }
  const name = head.map((line) => line.match(NAME_LINE)).find(Boolean)
    ?.groups.name
  const text = head.join('\n')
  return [
    ...(name === folder
      ? []
      : [
          finding({
            detail: `its frontmatter name is \`${name ?? ''}\`, not its folder ${folder}`,
            folder,
            kind: FINDING_KIND.name,
            path
          })
        ]),
    ...[USE_WHEN, DO_NOT_USE]
      .filter((trigger) => !text.includes(trigger))
      .map((trigger) =>
        finding({
          detail: `its description has no ${trigger}`,
          folder,
          kind: FINDING_KIND.trigger,
          path
        })
      )
  ]
}

// The first paragraph after the title: the lines up to the next blank one.
const openingOf = ({ lines }) => {
  const title = lines.findIndex((line) => TITLE.test(line))
  if (title === NOT_FOUND) return []
  const rest = lines.slice(title + 1)
  const start = rest.findIndex((line) => line.trim() !== '')
  if (start === NOT_FOUND) return []
  const paragraph = rest.slice(start)
  const end = paragraph.findIndex((line) => line.trim() === '')
  return end === NOT_FOUND ? paragraph : paragraph.slice(0, end)
}

const judgeRole = ({ folder, lines, path }) => [
  ...(openingOf({ lines }).some((line) => line.includes(CONTRACT_LINK))
    ? []
    : [
        finding({
          detail: `its first paragraph does not send the reader to .claude/skills/${CONTRACT_LINK}`,
          folder,
          kind: FINDING_KIND.opening,
          path
        })
      ]),
  ...[
    { header: STATES_TABLE_HEADER, table: 'states table' },
    { header: OPERATIONS_TABLE_HEADER, table: 'board operations table' }
  ]
    .filter(({ header }) =>
      lines.some((line) => isHeader({ header, line }))
    )
    .map(({ table }) =>
      finding({
        detail: `copies the contract's ${table}; a role skill reads ticket-flow instead`,
        folder,
        kind: FINDING_KIND.restated,
        path
      })
    )
]

const missing = ({ folder, path }) =>
  finding({
    detail: 'is not there',
    folder,
    kind: FINDING_KIND.missing,
    path
  })

const judgeSkill = ({ contract, skill }) => {
  const { folder } = contract
  const skillPath = `${SKILLS_ROOT}/${folder}/${SKILL_FILE}`
  const text = skill?.files?.[SKILL_FILE] ?? null
  const extra = (contract.files ?? []).flatMap((spec) => {
    const path = `${SKILLS_ROOT}/${folder}/${spec.name}`
    const fileText = skill?.files?.[spec.name] ?? null
    return fileText === null
      ? [missing({ folder, path })]
      : judgeBody({
          folder,
          lines: linesOf({ text: fileText }),
          path,
          spec
        })
  })
  if (text === null)
    return [missing({ folder, path: skillPath }), ...extra]

  const lines = linesOf({ text })
  return [
    ...judgeFrontmatter({ folder, lines, path: skillPath }),
    ...judgeBody({ folder, lines, path: skillPath, spec: contract }),
    ...(contract.role
      ? judgeRole({ folder, lines, path: skillPath })
      : []),
    ...extra
  ]
}

export const gate = defineGate({
  claims:
    `each of the ${SKILL_CONTRACTS.length} ticket skills has a SKILL.md ` +
    'whose frontmatter name is its folder, whose description holds USE ' +
    'WHEN and DO NOT USE, and which has a CONTRACT and an Output section; ' +
    'ticket-flow has its sections, a row for every state (Dropped among ' +
    'them), role and board operation, board operations that name the board the ' +
    `${BOARD_SOURCE}, a pre-flight that names process-intake, roles that ` +
    `say ${LEADS_NAMED} and ${NO_LEAD_ARCHIVES} and let QA run in parallel ` +
    'except in an area ' +
    `${QA_ONE_QUEUE}, a Dropped ` +
    `section that names ${SUPERSEDED_BY}, messages that name ` +
    `${HOTFIX_MESSAGE}, ${DROPPED_MESSAGE}, the Marketing lead's ` +
    `${REQUEST_MESSAGE}, a release line that says ${EVERY_LEAD_TOLD} and ` +
    `the turn lines ${TURN_MESSAGES.join(', ')}, ` +
    'rules that name ' +
    'both merge policies (manual and low-risk), an approval rule that ' +
    `names ${RELAY_RULE}, a rule that a worker ${OWNER_CONTACT}, a ` +
    'ticket identity that ' +
    `names branchTypes and the ${IDENTITY_INFO} block, and its ticket and ` +
    'release templates, the ticket template naming its target version ' +
    `${VERSION_REQUIRED}, and messages that name ${BRING_CURRENT_MESSAGE} ` +
    `and ${CURRENT_MESSAGE}; each role ` +
    'skill opens by sending the reader to ' +
    'ticket-flow ' +
    "and copies neither of the contract's tables, po-ticket has a drop " +
    `step that names ${DROPPED_MESSAGE} and names no ${EDITS}, ` +
    `refine-ticket has a turns and sessions section, a drop step that ` +
    `names ${DROPPED_MESSAGE}, a close ` +
    `step that names ${CLOSED_CATALOG}, ${ONE_PULL_REQUEST} and ` +
    `${DROPPED_TABLE}, a ` +
    'merge queue that names both merge policies, says that ' +
    `${RELAY_ELSEWHERE} and that ` +
    `${CATALOG_CURRENT} and that each row the catalog pull request ` +
    `adds ${CATALOG_BOARD_CHECK}, and that sends ` +
    `${BRING_CURRENT_MESSAGE} to the dev session and says that ` +
    `${CONFLICT_TO_DEV}, and a release step that names ${HOTFIX_MESSAGE}, ` +
    `dev-ticket a ready for QA step that names ${DOC_DRIFT_REPORT}, a ` +
    `${BRING_IT_CURRENT} section that names ` +
    `${CURRENT_MESSAGE} and a changes requested section ` +
    `that names ${DROPPED_MESSAGE}, qa-ticket a checkout step that names ` +
    `${DETACHED_CHECKOUT}, a decide step that names ${HEAD_PUSH} and ` +
    `${DOC_DRIFT_REPORT}, a ` +
    `hand-off step that names ${READY_TO_MERGE_MESSAGE} and ` +
    `${HOTFIX_MESSAGE}, a step for when the architect writes back that ` +
    `names ${DROPPED_MESSAGE}, and no ${DONE_MOVE}, ${BACK_FROM_READY} or ` +
    `${BRING_CURRENT_MESSAGE}, and release-ticket its ` +
    `owner's word step that names ${RELAY_REFERENCE}, that step and its ` +
    `target step saying that the session ${ASKS_NOTHING}, its ` +
    'deploy targets, its ' +
    'branching with the tags-only alternative, its migrations and a ' +
    `hotfix section that says ${HOTFIX_LEFT}; and ` +
    'process-intake has a mapping step that names both merge policies, ' +
    `the ${IDENTITY_INFO} block and ${GATE_BUDGET_KEY}, and holds the ` +
    'template of the project ' +
    'layer, with a row for every board operation and every state, Dropped ' +
    'among them, a board ' +
    `adapter that names the board the ${BOARD_SOURCE}, a deploy ` +
    'targets table, a turns and sessions section, a merge policy section ' +
    'that names both policies and ' +
    `whose Policy line gives ${mergePolicySource}, a branching model whose ` +
    `Production branch line gives ${DEFAULT_PRODUCTION_BRANCH}, the ` +
    'default, and a ticket identity ' +
    `section holding one ${IDENTITY_INFO} block that verify-ticket-branch ` +
    'reads with no finding and whose fields are its defaults; and every ' +
    'section that names both merge policies also names ' +
    `${HARNESS_CONFIG}, where the project records its own, and ` +
    "ticket-flow's rules and refine-ticket's merge queue, which read it, " +
    `say that a ${POLICY_FAILS_CLOSED} and that the policy is read from ` +
    `${POLICY_FROM_DEFAULT_BRANCH}.`,
  id: 'verify-skills',
  notCovered:
    'whether a procedure says what an agent should do, which only the ' +
    'pull request review reads; a role skill that restates the contract ' +
    'in prose rather than by copying its tables; and the other skills of ' +
    '.claude/skills/, which do not all carry a CONTRACT and an Output yet ' +
    "(their name and triggers are verify-skill-frontmatter's).",
  run: ({ skills }) =>
    SKILL_CONTRACTS.flatMap((contract) =>
      judgeSkill({
        contract,
        skill: skills.find(({ folder }) => folder === contract.folder)
      })
    )
})

const readOptional = ({ path }) =>
  existsSync(path) && statSync(path).isFile()
    ? readFileSync(path, 'utf8')
    : null

// Gathers every file each contract names, null when it is not there, so a
// missing skill is judged rather than skipped.
export const collectContext = ({ root }) => ({
  skills: SKILL_CONTRACTS.map(({ files = [], folder }) => ({
    files: Object.fromEntries(
      [SKILL_FILE, ...files.map(({ name }) => name)].map((name) => [
        name,
        readOptional({ path: join(root, SKILLS_ROOT, folder, name) })
      ])
    ),
    folder
  }))
})

const readRoot = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  return index === NOT_FOUND
    ? resolve(HERE, '..')
    : resolve(process.argv[index + 1])
}

const main = () => {
  const context = collectContext({ root: readRoot() })
  const files = context.skills.reduce(
    (count, { files: named }) => count + Object.keys(named).length,
    0
  )

  reportGate({
    context,
    denominator:
      `${context.skills.length} ticket skill(s) and the ${files} file(s) ` +
      `they hold under ${SKILLS_ROOT}`,
    gate
  })
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'verify-skills.mjs')
) {
  main()
}
