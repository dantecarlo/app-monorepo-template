import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

import {
  HARNESS_CONFIG,
  MERGE_POLICY_KEY
} from './verify-harness-config.constant.mjs'
import { IDENTITY_INFO } from './verify-ticket-branch.constant.mjs'

export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const LINE_BREAK = /\r?\n/u

export const FRONTMATTER_FENCE = '---'

export const NAME_LINE = /^name:\s*(?<name>\S.*?)\s*$/u

export const TITLE = /^# /u

export const SECTION = /^## /u

export const TABLE_LINE = /^\s*\|/u

export const CELL_SEPARATOR = '|'

export const USE_WHEN = 'USE WHEN:'

export const DO_NOT_USE = 'DO NOT USE:'

export const CONTRACT_LINK = 'ticket-flow/SKILL.md'

export const SKILLS_ROOT = '.claude/skills'

export const SKILL_FILE = 'SKILL.md'

export const FINDING_KIND = Object.freeze({
  forbidden: 'forbidden',
  frontmatter: 'frontmatter',
  heading: 'heading',
  mention: 'mention',
  missing: 'missing',
  name: 'name',
  opening: 'opening',
  restated: 'restated',
  row: 'row',
  table: 'table',
  trigger: 'trigger',
  value: 'value'
})

export const STATES = [
  'Backlog',
  'Refinement',
  'Ready for dev',
  'In dev',
  'Ready for QA',
  'In QA',
  'Changes requested',
  'Ready to merge',
  'Done',
  'Closed',
  'Dropped',
  'Ready for prod',
  'In release',
  'Released'
]

export const ROLES = ['PO', 'Architect', 'Dev', 'QA', 'CI/CD', 'Marketing']

export const OPERATIONS = [
  'create',
  'read',
  'move',
  'comment',
  'link',
  'read version',
  'set version'
]

// The merge policies `delivery.mergePolicy` of .agents/harness.config.json
// may record (decision 38), which its schema holds to these: `manual`, the
// default, keeps the owner's word on every merge; `low-risk` lets the
// architect merge a pull request that meets every condition of ticket-flow's
// rule 4.
export const MERGE_POLICIES = ['manual', 'low-risk']

export const DEFAULT_MERGE_POLICY = 'manual'

// The header cells of the contract's two tables. A role skill holding
// either has copied the contract instead of reading it.
export const STATES_TABLE_HEADER = [
  'State',
  'Entered by',
  'Then the notifier tells',
  'GitHub label'
]

export const OPERATIONS_TABLE_HEADER = [
  'Operation',
  'What it does',
  'GitHub Issues, through `gh`'
]

export const ROLES_TABLE_HEADER = ['Role', 'Responsibility', 'Skill']

export const ADAPTER_TABLE_HEADER = ['Operation', 'Command or tool call']

export const TARGETS_TABLE_HEADER = [
  'Target',
  'Kind',
  'Trigger',
  'Order',
  'Check',
  'Rollback',
  'Secrets in'
]

export const STATE_NAMES_TABLE_HEADER = ['Core state', "This project's name"]

export const SHAPE_HEADINGS = ['## CONTRACT', '## Output']

export const RULES_HEADING = '## Rules every role follows'

export const QA_CHECKOUT_STEP = '## Step 2 — Check out the branch'

export const QA_CHECKS_STEP = "## Step 3 — Run the area's checks"

export const QA_DECIDE_STEP = '## Step 5 — Decide'

export const QA_HANDOFF_STEP = '## Step 6 — Hand it to the architect'

export const QA_WRITES_BACK_STEP = '## Step 7 — When the architect writes back'

export const DEV_READY_STEP = '## Step 7 — Ready for QA'

export const DEV_WRITES_BACK_STEP = '## Changes requested'

// A ticket moves to Ready for QA, and to Ready to merge, only while no doc its
// diff touches is behind its code (DOCDRIFT-04, TICKET-39, TICKET-11).
export const DOC_DRIFT_REPORT = 'report:doc-drift'

export const MERGE_QUEUE = '## Merge queue'

export const INTAKE_MAPPING_STEP = '## Step 3 — Map it onto the core'

export const IDENTITY_HEADING = '## Ticket identity'

export const MERGE_POLICY_HEADING = '## Merge policy'

export const POLICY_FIELD = '- **Policy:**'

// The production branch is the one the project layer names; the template
// ships `production`, the default, for a team that names no other.
export const BRANCHING_MODEL_HEADING = '## Branching model'

export const PRODUCTION_BRANCH_FIELD = '- **Production branch:**'

export const DEFAULT_PRODUCTION_BRANCH = 'production'

// QA checks a ticket out detached at the remote branch, because the dev
// session's worktree holds the branch and git refuses to check one branch out
// in two worktrees; it pushes its detached HEAD back to the branch, unforced.
export const DETACHED_CHECKOUT = '--detach'

export const COMMENT_RULE = '§1.2'

export const HEAD_PUSH = 'git push origin HEAD:<branch>'

// The architect keeps the merge queue and merges: QA stops at Ready to merge
// and hands the pull request over with this line, and never moves a ticket
// to Done.
export const READY_TO_MERGE_MESSAGE = 'ready to merge, PR #'

export const DONE_MOVE = 'Ready to merge → Done'

// A hotfix is never in the merge queue: QA leaves it at Ready to merge and
// tells the architect with this line, the architect lists it in a release of
// its own, and the CI/CD session merges it into the production branch as that
// release's deploy step.
export const HOTFIX_MESSAGE = '<id> ready to merge, hotfix'

export const HOTFIX_LEFT = 'QA leaves it at Ready to merge'

export const RELEASE_STEP = '## Group a release'

export const MESSAGES_HEADING = '## Messages'

export const HOTFIX_HEADING = '## Hotfix'

// An approval counts in the lead that asked for it, or relayed by that lead
// word for word: the contract's rule 6 says so, and the release's Step 2,
// where the CI/CD session waits for the architect's relay, names that rule.
export const RELAY_RULE = 'Approval, in place or relayed by its lead.'

export const RELEASE_WORD_STEP = "## Step 2 — The owner's word for the release"

// The CI/CD session is the architect's worker: the release's step and each
// target's step, the two that need the owner's word, say it asks the owner
// nothing (TICKET-16).
export const TARGETS_STEP = '## Step 3 — Each target, in order'

export const ASKS_NOTHING = 'asks the owner nothing on its own screen'

export const RELAY_REFERENCE = '(`ticket-flow` rule 6)'

export const RELAY_ELSEWHERE = 'a relay from any other session does not count'

// The board is the source of every open ticket, its content included:
// nothing in the repository writes or mirrors one, and the general plan
// records a ticket only once it is closed. The contract and the template of
// the project layer say so where they name the board.
export const BOARD_SOURCE = 'source of every open ticket'

// Rule 8 and the roles' pointer at their model, effort and lifetime (TICKET-37).
export const MESSAGE_COST = 'Every message costs a full re-read.'

export const MODEL_SELECTION = 'docs/model-selection.md'

// Three leads, the PO, the architect and the Marketing lead, each start and
// archive only their own workers, and none archives another (TICKET-40).
export const ROLES_HEADING = '## Roles'

export const LEADS_NAMED = 'Three roles are leads'

export const NO_LEAD_ARCHIVES = 'No lead archives another lead'

// The architect tells every other lead what reached production (TICKET-41).
export const EVERY_LEAD_TOLD = 'architect to the PO and every other lead'

// QA runs in parallel, one session per ticket, except in an area whose checks
// hold an exclusive resource the project layer names (TICKET-46).
export const QA_ONE_QUEUE = 'whose QA is one queue'

// Every change the Marketing lead needs in the product reaches the PO as this
// line, never the architect (TICKET-41).
export const REQUEST_MESSAGE = 'request: <the change>'

// A session a lead started asks its lead, never the owner, a permission
// prompt included (rule 10, TICKET-42).
export const OWNER_CONTACT = 'never asks the owner on its own screen'

// A heavy gate or an exclusive resource is used only on a turn the architect
// grants, asked for, granted and released with these lines (rule 9,
// TICKET-43); the architect's section grants them.
export const TURN_MESSAGES = [
  '<id> gate turn?',
  '<id> <resource> turn?',
  'go <n>',
  'gate free',
  '<resource> free'
]

export const TURNS_HEADING = '## Turns and sessions'

// The intake asks for the heavy gates' budget and writes it to the harness
// config, whose key this is; the process template's § Turns and sessions
// holds every other answer (TICKET-50).
export const GATE_BUDGET_KEY = 'gateBudget'

export const BOARD_OPERATIONS_HEADING = '## Board operations'

export const BOARD_ADAPTER_HEADING = '## Board adapter'

// On a close or a release the architect, not the PO, records each closed
// ticket in the general plan's catalog, in one pull request, and copies no
// open ticket there; the PO does no repository work, so its CONTRACT lists
// no file it edits.
export const RECORD_STEP = '## Record the closed tickets'

export const CLOSED_CATALOG = '§ Closed Ticket Catalog'

export const ONE_PULL_REQUEST = 'one pull request per close or release'

export const EDITS = 'edits:'

// That pull request joins the architect's merge queue with no message, since
// the session that opens it merges it. No QA holds it, so the architect
// brings it current itself, and before it asks the owner for it or merges it
// it reads on the board every ticket the pull request adds a row for and
// checks each row against the ticket's board page, commenting the check on
// the pull request.
export const CATALOG_CURRENT = 'the architect brings it current itself'

export const CATALOG_BOARD_CHECK =
  'matches its board page in id, title, target version and closing pull request'

// QA brings a pull request current once, before Ready to merge. Every later
// bring-current is decided by the architect, which sends the ticket's dev
// session the first line; that session merges the base in its own worktree,
// which holds the branch, pushes it unforced and reports the head it pushed
// with the second; a code conflict goes back to the dev session (TICKET-33).
// QA is asked for no later one, and moves no ticket back from Ready to merge.
export const CONFLICT_TO_DEV = 'a code conflict goes back to the dev session'

export const BRING_CURRENT_MESSAGE = '<id> bring current'

export const CURRENT_MESSAGE = '<id> current <sha>'

export const BRING_IT_CURRENT = '## Bring it current'

export const BACK_FROM_READY = 'Ready to merge → Changes requested'

export const NO_BRING_CURRENT = {
  text: BRING_CURRENT_MESSAGE,
  why:
    'QA brings a pull request current once, before Ready to merge, and every ' +
    "later bring-current is the ticket's dev session's, so QA is asked for none"
}

// A ticket closed without delivery, superseded or withdrawn, ends in
// Dropped, apart from Closed. The contract says so in a section of its own,
// whose drop record names the ticket that superseded it; the PO decides the
// drop and sends this line, the architect moves the ticket and tells its dev
// and QA sessions, which stop on it, and the catalog records it in a table
// of its own, never among the delivered tickets.
export const DROPPED_HEADING = '## Dropped'

export const SUPERSEDED_BY = 'Superseded by:'

export const DROPPED_MESSAGE = '<id> dropped'

export const DROPPED_TABLE = '### Dropped tickets'

export const PO_DROP_STEP = '## Step 6 — Drop a ticket'

export const DROP_STEP = '## Drop a ticket'

// Every ticket carries a target version, so every ticket the flow delivers
// closes through a release: the ticket template marks the field required.
export const TARGET_VERSION_HEADING = '## Target version'

export const VERSION_REQUIRED = '**Version (required):**'

// The two sections that read the policy, the contract's rule and the
// architect's merge queue, fail closed: anything but `low-risk` is `manual`.
// They read the file from the default branch, since a pull request could
// otherwise change its own policy.
export const POLICY_FAILS_CLOSED =
  'value other than `low-risk`, a missing file, or a file that does not parse means `manual`'

export const POLICY_FROM_DEFAULT_BRANCH =
  "the default branch's copy, never from the pull request's own branch"

const droppedMention = ({ heading }) => ({
  heading,
  text: codeOf({ text: DROPPED_MESSAGE })
})

const hotfixMention = ({ heading }) => ({
  heading,
  text: codeOf({ text: HOTFIX_MESSAGE })
})

export const codeOf = ({ text }) => `\`${text}\``

// A section that must name every merge policy, each in backticks, and the
// file the project records its own in.
const policyMentions = ({ heading }) => [
  ...MERGE_POLICIES.map((policy) => ({
    heading,
    text: codeOf({ text: policy })
  })),
  { heading, text: codeOf({ text: HARNESS_CONFIG }) }
]

const policyReadMentions = ({ heading }) => [
  { heading, text: POLICY_FAILS_CLOSED },
  { heading, text: POLICY_FROM_DEFAULT_BRANCH }
]

// What the template's Policy line gives: where the policy is read, since the
// project layer records no policy of its own.
export const mergePolicySource =
  `${codeOf({ text: MERGE_POLICY_KEY })} in ` +
  codeOf({ text: HARNESS_CONFIG })

// The ticket identity a section must describe: the block the branch check
// reads, and `branchTypes`, the field a branch's prefix comes from.
const identityMentions = ({ heading }) => [
  { heading, text: codeOf({ text: 'branchTypes' }) },
  { heading, text: codeOf({ text: IDENTITY_INFO }) }
]

// What each ticket skill carries: the headings of its SKILL.md, the tables
// under some of them and the keys each table must list in its first column,
// the text a section must mention, and the files its folder holds beside
// SKILL.md, judged the same way.
export const SKILL_CONTRACTS = [
  {
    files: [
      {
        headings: [
          '## Requirement',
          '## Acceptance criteria',
          TARGET_VERSION_HEADING,
          '## Spec',
          '## Areas and subtasks',
          '## Test plan',
          '## Branch and pull request',
          '## QA evidence',
          '## Risk'
        ],
        mentions: [
          { heading: TARGET_VERSION_HEADING, text: VERSION_REQUIRED }
        ],
        name: 'ticket.template.md'
      },
      {
        headings: [
          '## Version',
          '## Tickets',
          '## Versions per target',
          '## Migrations',
          '## Changelog',
          '## Rollback',
          '## Staging evidence',
          "## Owner's go"
        ],
        name: 'release.template.md'
      }
    ],
    folder: 'ticket-flow',
    headings: [
      '## Pre-flight',
      BOARD_OPERATIONS_HEADING,
      '## States and transitions',
      DROPPED_HEADING,
      '## The architect dispatches',
      MESSAGES_HEADING,
      '## Roles',
      RULES_HEADING,
      '## Ticket identity',
      '## What a ticket carries',
      '## Ready to merge',
      '## Release stage',
      ...SHAPE_HEADINGS
    ],
    mentions: [
      { heading: '## Pre-flight', text: 'docs/process/ticket-flow.md' },
      { heading: '## Pre-flight', text: 'process-intake' },
      { heading: BOARD_OPERATIONS_HEADING, text: BOARD_SOURCE },
      { heading: DROPPED_HEADING, text: SUPERSEDED_BY },
      { heading: ROLES_HEADING, text: MODEL_SELECTION },
      { heading: ROLES_HEADING, text: LEADS_NAMED },
      { heading: ROLES_HEADING, text: NO_LEAD_ARCHIVES },
      { heading: ROLES_HEADING, text: QA_ONE_QUEUE },
      { heading: RULES_HEADING, text: MESSAGE_COST },
      hotfixMention({ heading: MESSAGES_HEADING }),
      droppedMention({ heading: MESSAGES_HEADING }),
      {
        heading: MESSAGES_HEADING,
        text: codeOf({ text: REQUEST_MESSAGE })
      },
      { heading: MESSAGES_HEADING, text: EVERY_LEAD_TOLD },
      {
        heading: MESSAGES_HEADING,
        text: codeOf({ text: BRING_CURRENT_MESSAGE })
      },
      {
        heading: MESSAGES_HEADING,
        text: codeOf({ text: CURRENT_MESSAGE })
      },
      ...TURN_MESSAGES.map((text) => ({
        heading: MESSAGES_HEADING,
        text: codeOf({ text })
      })),
      ...policyMentions({ heading: RULES_HEADING }),
      ...policyReadMentions({ heading: RULES_HEADING }),
      { heading: RULES_HEADING, text: RELAY_RULE },
      { heading: RULES_HEADING, text: OWNER_CONTACT },
      ...identityMentions({ heading: IDENTITY_HEADING })
    ],
    tables: [
      {
        header: OPERATIONS_TABLE_HEADER,
        heading: BOARD_OPERATIONS_HEADING,
        keys: OPERATIONS
      },
      {
        header: STATES_TABLE_HEADER,
        heading: '## States and transitions',
        keys: STATES
      },
      { header: ROLES_TABLE_HEADER, heading: '## Roles', keys: ROLES }
    ]
  },
  {
    folder: 'po-ticket',
    forbids: [
      {
        text: EDITS,
        why: 'the PO does no repository work: the architect records the closed ticket catalog'
      }
    ],
    headings: [PO_DROP_STEP, ...SHAPE_HEADINGS],
    mentions: [droppedMention({ heading: PO_DROP_STEP })],
    role: true
  },
  {
    folder: 'refine-ticket',
    headings: [
      MERGE_QUEUE,
      TURNS_HEADING,
      DROP_STEP,
      RECORD_STEP,
      RELEASE_STEP,
      ...SHAPE_HEADINGS
    ],
    mentions: [
      ...policyMentions({ heading: MERGE_QUEUE }),
      ...policyReadMentions({ heading: MERGE_QUEUE }),
      { heading: MERGE_QUEUE, text: RELAY_ELSEWHERE },
      { heading: MERGE_QUEUE, text: CATALOG_CURRENT },
      { heading: MERGE_QUEUE, text: CATALOG_BOARD_CHECK },
      {
        heading: MERGE_QUEUE,
        text: codeOf({ text: BRING_CURRENT_MESSAGE })
      },
      { heading: MERGE_QUEUE, text: CONFLICT_TO_DEV },
      droppedMention({ heading: DROP_STEP }),
      { heading: RECORD_STEP, text: CLOSED_CATALOG },
      { heading: RECORD_STEP, text: ONE_PULL_REQUEST },
      { heading: RECORD_STEP, text: codeOf({ text: DROPPED_TABLE }) },
      hotfixMention({ heading: RELEASE_STEP })
    ],
    role: true
  },
  {
    folder: 'dev-ticket',
    headings: [
      DEV_READY_STEP,
      DEV_WRITES_BACK_STEP,
      BRING_IT_CURRENT,
      ...SHAPE_HEADINGS
    ],
    mentions: [
      { heading: DEV_READY_STEP, text: DOC_DRIFT_REPORT },
      droppedMention({ heading: DEV_WRITES_BACK_STEP }),
      {
        heading: BRING_IT_CURRENT,
        text: codeOf({ text: CURRENT_MESSAGE })
      }
    ],
    role: true
  },
  {
    folder: 'qa-ticket',
    forbids: [
      {
        text: DONE_MOVE,
        why: 'the architect merges a ticket and moves it to Done'
      },
      {
        text: BACK_FROM_READY,
        why:
          'the architect has the dev session bring a queued pull request ' +
          'current and sends a conflict or a red check back to it'
      },
      NO_BRING_CURRENT
    ],
    headings: [
      QA_CHECKOUT_STEP,
      QA_CHECKS_STEP,
      QA_DECIDE_STEP,
      QA_HANDOFF_STEP,
      QA_WRITES_BACK_STEP,
      ...SHAPE_HEADINGS
    ],
    mentions: [
      { heading: QA_CHECKOUT_STEP, text: DETACHED_CHECKOUT },
      { heading: QA_CHECKS_STEP, text: COMMENT_RULE },
      { heading: QA_DECIDE_STEP, text: HEAD_PUSH },
      { heading: QA_DECIDE_STEP, text: DOC_DRIFT_REPORT },
      { heading: QA_HANDOFF_STEP, text: READY_TO_MERGE_MESSAGE },
      hotfixMention({ heading: QA_HANDOFF_STEP }),
      droppedMention({ heading: QA_WRITES_BACK_STEP })
    ],
    role: true
  },
  {
    folder: 'release-ticket',
    headings: [
      '## Deploy targets',
      '## Branching',
      '## Migrations',
      HOTFIX_HEADING,
      RELEASE_WORD_STEP,
      TARGETS_STEP,
      ...SHAPE_HEADINGS
    ],
    mentions: [
      { heading: RELEASE_WORD_STEP, text: RELAY_REFERENCE },
      { heading: RELEASE_WORD_STEP, text: ASKS_NOTHING },
      { heading: TARGETS_STEP, text: ASKS_NOTHING },
      { heading: '## Branching', text: 'production' },
      { heading: '## Branching', text: 'tags only' },
      { heading: HOTFIX_HEADING, text: HOTFIX_LEFT }
    ],
    role: true
  },
  {
    files: [
      {
        defaults: [
          {
            field: POLICY_FIELD,
            heading: MERGE_POLICY_HEADING,
            value: mergePolicySource
          },
          {
            field: PRODUCTION_BRANCH_FIELD,
            heading: BRANCHING_MODEL_HEADING,
            value: codeOf({ text: DEFAULT_PRODUCTION_BRANCH })
          }
        ],
        headings: [
          BOARD_ADAPTER_HEADING,
          '## States',
          '## Roles and sessions',
          '## Approvals',
          MERGE_POLICY_HEADING,
          '## Ticket identity',
          '## Branch check in CI',
          '## Deploy targets',
          TURNS_HEADING,
          BRANCHING_MODEL_HEADING,
          '## Source'
        ],
        identity: { heading: IDENTITY_HEADING },
        mentions: [
          { heading: BOARD_ADAPTER_HEADING, text: BOARD_SOURCE },
          ...policyMentions({ heading: MERGE_POLICY_HEADING })
        ],
        name: 'ticket-flow.template.md',
        tables: [
          {
            header: ADAPTER_TABLE_HEADER,
            heading: BOARD_ADAPTER_HEADING,
            keys: OPERATIONS
          },
          {
            header: STATE_NAMES_TABLE_HEADER,
            heading: '## States',
            keys: STATES
          },
          {
            header: TARGETS_TABLE_HEADER,
            heading: '## Deploy targets',
            keys: []
          }
        ]
      }
    ],
    folder: 'process-intake',
    headings: [INTAKE_MAPPING_STEP, ...SHAPE_HEADINGS],
    mentions: [
      ...policyMentions({ heading: INTAKE_MAPPING_STEP }),
      {
        heading: INTAKE_MAPPING_STEP,
        text: codeOf({ text: IDENTITY_INFO })
      },
      {
        heading: INTAKE_MAPPING_STEP,
        text: codeOf({ text: GATE_BUDGET_KEY })
      }
    ]
  }
]
