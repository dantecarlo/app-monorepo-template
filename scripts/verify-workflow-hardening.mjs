#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-workflow-hardening — every workflow runs with the least it needs.
//
// A workflow is code that runs with the repository's token, and every project
// made from this template inherits its workflows. The gate reads every
// workflow under .github/workflows/ and refuses five things:
//
//   1. an action not pinned to a full commit SHA: the check of
//      verify-workflow-pins, run here through its own gate, so the two can
//      never disagree on what a pin is;
//   2. a workflow with no top-level `permissions:`, or one that grants a
//      write scope there, where it would reach every job;
//   3. a job with no `permissions:` of its own; a block, top-level or a
//      job's, that is `read-all` or `write-all`, grants every scope at once,
//      or holds a value that is not `read`, `write` or `none`, is refused too;
//   4. a `pull_request_target` workflow that checks out the pull request's
//      head: its `actions/checkout` names the head's ref, SHA, fork or
//      `refs/pull/`, or a run: script runs `gh pr checkout` or fetches a pull
//      ref. That event runs with the base repository's token and secrets, so
//      the author's code would run with them;
//   5. a `${{ github.event.* }}` or `${{ github.head_ref }}` expression
//      written inside a run: script, where Actions pastes the value into the
//      shell before it runs. Every field of the event is treated as written
//      by its sender: no list of safe fields is kept, since one goes stale as
//      events gain fields, and a value passed through env: costs nothing.
//
// The workflow is read by its block structure (workflow-yaml.detect.mjs):
// keys, list items, block scalars (a run: | script is text, never keys) and
// flow collections, even over lines. A line that is none of them is refused,
// never guessed at.
//
// Usage:
//   node scripts/verify-workflow-hardening.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineGate, reportGate } from './gate/gate.mjs'
import {
  collectContext,
  gate as pinsGate,
  usesOf
} from './verify-workflow-pins.mjs'
import {
  childOf,
  entriesOf,
  jobsOf,
  readWorkflow,
  scriptsOf,
  stepsOf,
  triggersOf,
  valueOf
} from './workflow-yaml.detect.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT_FLAG = '--root'
const NOT_FOUND = -1
const WORKFLOWS = '.github/workflows'

const PERMISSIONS = 'permissions'
const SCOPE_VALUES = new Set(['read', 'write', 'none'])
const WRITE = 'write'
const BLANKET = new Set(['read-all', 'write-all'])
const NO_SCOPES = '{}'

const TARGET_EVENT = 'pull_request_target'
const CHECKOUT = /^actions\/checkout(?:@|$)/iu
const CHECKOUT_INPUTS = new Set(['ref', 'repository'])
const HEAD_REF =
  /github\s*\.\s*event\s*\.\s*pull_request\s*\.\s*(?:head\b|merge_commit_sha\b)|github\s*\.\s*head_ref\b|refs\/pull\//iu
const HEAD_FETCH =
  /\bgh\s+pr\s+checkout\b|\brefs\/pull\/|\bpull\/[^/\s]+\/(?:head|merge)\b/iu

const EXPRESSION = /\$\{\{(?<inner>.*?)\}\}/gu
const UNTRUSTED =
  /\bgithub\s*(?:\.\s*event\b|\[\s*['"]event['"]\s*\]|\.\s*head_ref\b|\[\s*['"]head_ref['"]\s*\])/u

// ---------------------------------------------------------------------------
// The checks.
// ---------------------------------------------------------------------------

const judgePermissions = ({ node, owner, path, workflowLevel }) => {
  const where = `${path}:${node.line}: ${owner}'s permissions:`
  const value = valueOf({ node })
  if (BLANKET.has(value)) {
    return [
      `${where} ${value} grants every scope at once; list each scope it needs`
    ]
  }
  if (value === NO_SCOPES) return []
  const entries = entriesOf({ node })
  if (entries === null || (value === '' && entries.length === 0)) {
    return [
      `${where} holds no scope the gate can read; list each scope as ` +
        `<scope>: read, write or none, or write permissions: ${NO_SCOPES}`
    ]
  }
  return entries.flatMap(({ key, line, nested, value: grant }) => {
    if (nested || !SCOPE_VALUES.has(grant)) {
      return [
        `${path}:${line}: permissions: ${key}: ${grant} is not read, write or none`
      ]
    }
    if (workflowLevel && grant === WRITE) {
      return [
        `${path}:${line}: the workflow grants ${key}: write to every job; ` +
          'grant it on the job that needs it'
      ]
    }
    return []
  })
}

const permissionFindings = ({ path, root }) => {
  const top = childOf({ key: PERMISSIONS, node: root })
  const workflow = top
    ? judgePermissions({
        node: top,
        owner: 'the workflow',
        path,
        workflowLevel: true
      })
    : [
        `${path}: the workflow declares no top-level permissions:, so a job ` +
          "with none of its own gets the repository's default token; write " +
          `permissions: ${NO_SCOPES} and grant each job its scopes`
      ]
  const jobs = jobsOf({ root }).flatMap((job) => {
    const own = childOf({ key: PERMISSIONS, node: job })
    return own
      ? judgePermissions({
          node: own,
          owner: `job ${job.key}`,
          path,
          workflowLevel: false
        })
      : [
          `${path}:${job.line}: job ${job.key} declares no permissions: of ` +
            `its own; list the scopes it needs, or permissions: ${NO_SCOPES}`
        ]
  })
  return [...workflow, ...jobs]
}

const headCheckoutFindings = ({ path, root }) => {
  if (!triggersOf({ root }).includes(TARGET_EVENT)) return []
  const steps = jobsOf({ root }).flatMap((job) => stepsOf({ job }))
  const checkouts = steps
    .filter((step) => {
      const uses = childOf({ key: 'uses', node: step })
      return uses !== null && CHECKOUT.test(valueOf({ node: uses }))
    })
    .flatMap((step) => {
      const inputs = childOf({ key: 'with', node: step })
      return (inputs ? (entriesOf({ node: inputs }) ?? []) : [])
        .filter(
          ({ key, value }) =>
            CHECKOUT_INPUTS.has(key) && HEAD_REF.test(value)
        )
        .map(
          ({ key, line, value }) =>
            `${path}:${line}: a ${TARGET_EVENT} workflow checks out the pull ` +
            `request's head (${key}: ${value}), so the author's code runs ` +
            "with the base repository's token and secrets"
        )
    })
  const fetches = scriptsOf({ node: root }).flatMap((lines) =>
    lines
      .filter(({ text }) => HEAD_FETCH.test(text))
      .map(
        ({ line, text }) =>
          `${path}:${line}: a ${TARGET_EVENT} workflow fetches the pull ` +
          `request's head in a run: script (${text.trim()}), so the ` +
          "author's code runs with the base repository's token and secrets"
      )
  )
  return [...checkouts, ...fetches]
}

const injectionFindings = ({ path, root }) =>
  scriptsOf({ node: root }).flatMap((lines) =>
    lines.flatMap(({ line, text }) =>
      [...text.matchAll(EXPRESSION)]
        .filter(({ groups }) => UNTRUSTED.test(groups.inner))
        .map(
          ([expression]) =>
            `${path}:${line}: run: interpolates ${expression}, which the ` +
            'sender of the event writes, into a shell script; pass it ' +
            'through env: and read the variable'
        )
    )
  )

const asFindings = ({ details, path }) =>
  details.map((detail) => ({ detail, path }))

export const gate = defineGate({
  claims:
    `every workflow under ${WORKFLOWS}/ (.yml or .yaml) pins every uses: to ` +
    'a full commit SHA (the check of verify-workflow-pins); declares a ' +
    'top-level permissions: that grants no write scope, and a permissions: ' +
    'on every job, each a block of scopes at read, write or none, or {}, ' +
    'never read-all or write-all; checks out no pull request head in a ' +
    'pull_request_target workflow, by an actions/checkout ref or ' +
    'repository, gh pr checkout or a fetched pull ref; and writes no ' +
    '${{ github.event.* }} or ${{ github.head_ref }} inside a run: script. ' +
    'A line the gate cannot read as a key, a list item, a block scalar or ' +
    'a flow collection is refused.',
  id: 'verify-workflow-hardening',
  notCovered:
    'whether a scope a job lists is one it needs, or a scope name GitHub ' +
    'knows, which GitHub itself refuses when it parses the workflow; ' +
    'untrusted values reaching a script another way: a step or job output, ' +
    'an input of workflow_dispatch read as inputs.*, an env: value a script ' +
    'passes to eval, the script: of actions/github-script, an expression ' +
    'split over lines; a workflow_run or issue_comment workflow that checks ' +
    'out a pull request; a head fetched by an action other than ' +
    'actions/checkout, or an expression spelled with brackets; YAML ' +
    'anchors, aliases and merge keys, whose values the gate reads as ' +
    'written; the action.yml of a composite action and the actions a ' +
    'pinned action runs in turn; and a workflow shown in a doc.',
  run: ({ workflows }) => [
    ...pinsGate.run({ workflows }),
    ...workflows.flatMap(({ path, text }) => {
      const { root, unread } = readWorkflow({ text })
      return [
        ...unread.map(({ line, text: source }) => ({
          detail:
            `${path}:${line}: "${source}" is not a key, a list item, a ` +
            'block scalar or a flow collection the gate can read; write ' +
            'it in block style',
          line,
          path
        })),
        ...asFindings({
          details: [
            ...permissionFindings({ path, root }),
            ...headCheckoutFindings({ path, root }),
            ...injectionFindings({ path, root })
          ],
          path
        })
      ]
    })
  ]
})

const readRoot = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  return index === NOT_FOUND
    ? resolve(HERE, '..')
    : resolve(process.argv[index + 1])
}

const main = () => {
  const context = collectContext({ root: readRoot() })
  const count = ({ of }) =>
    context.workflows.reduce((total, { text }) => total + of({ text }), 0)
  const jobs = count({
    of: ({ text }) => jobsOf(readWorkflow({ text })).length
  })
  const scripts = count({
    of: ({ text }) =>
      scriptsOf({ node: readWorkflow({ text }).root }).length
  })
  const uses = count({ of: ({ text }) => usesOf({ text }).length })

  reportGate({
    context,
    denominator:
      `${context.workflows.length} workflow file(s), ${jobs} job(s), ` +
      `${uses} uses: line(s) and ${scripts} run: script(s) under ${WORKFLOWS}`,
    gate
  })
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) ===
    resolve(HERE, 'verify-workflow-hardening.mjs')
) {
  main()
}
