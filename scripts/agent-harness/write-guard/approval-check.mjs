#!/usr/bin/env node
// ---------------------------------------------------------------------------
// approval-check — the one-file check of an approval record: whether the
// write guard would honour it, and what it grants. It reads the record the
// way the guard does (approvals.mjs), with the policy of the checkout this
// script runs from, and the proposal of the record's change.
//
// It prints what the record grants and exits 0, or prints why it grants
// nothing and exits 1. It writes nothing.
//
// Usage:
//   pnpm write-guard:approval openspec/changes/<change>/approval.json
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { APPROVAL_PLACEHOLDER, recordAt } from './approvals.mjs'
import { liveHost } from './paths.mjs'
import {
  APPROVALS_MODE,
  approvalsModeOf,
  assertPolicy,
  loadGuardFiles,
  POLICY_FILE
} from './policy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const OWN_ROOT = resolve(HERE, '..', '..', '..')
const NAME = 'write-guard:approval'
const USAGE = `Usage: pnpm ${NAME} ${APPROVAL_PLACEHOLDER}`
const RECORD_PATH =
  /^(?<root>.+)\/openspec\/changes\/(?<change>[^/]+)\/approval\.json$/iu
const ARCHIVE_FOLDER = 'archive'
const NOT_COVERED =
  'NOT covered: a file a policy entry marks approvable: false, an ' +
  'approval record, a .git, a user-level file and a folder written whole ' +
  'still ask, and so does a checkout other than this one.'

// Where the record sits: its checkout and its change, or why it grants
// nothing wherever it is.
const placeOf = ({ host, path }) => {
  const absolute = resolve(process.cwd(), path).replaceAll('\\', '/')
  const match = RECORD_PATH.exec(absolute)
  if (
    match === null ||
    match.groups.change.toLowerCase() === ARCHIVE_FOLDER
  ) {
    return {
      problem:
        `it is not ${APPROVAL_PLACEHOLDER} of an open change, the only ` +
        'record that grants; an archived change grants nothing'
    }
  }
  const { change, root } = match.groups
  return host.isCheckout({ dir: root })
    ? { change, root }
    : { problem: `${root} is no checkout, so its records grant nothing` }
}

const verdictOf = ({ path }) => {
  const { policy } = loadGuardFiles({ root: OWN_ROOT })
  try {
    assertPolicy({ policy })
  } catch (error) {
    return { problem: error.message }
  }
  if (approvalsModeOf({ policy }) !== APPROVALS_MODE.build) {
    return {
      problem:
        `approvals are off: the approvals of ${POLICY_FILE} is not build, ` +
        'so no record grants and every rule-file write asks the owner'
    }
  }
  const host = liveHost({ ownRoot: OWN_ROOT })
  const place = placeOf({ host, path })
  if (place.problem !== undefined) return place
  return (
    recordAt({ ...place, host, policy }) ?? {
      problem: 'there is no such record'
    }
  )
}

const main = () => {
  const args = process.argv.slice(2)
  if (args.length !== 1) {
    process.stderr.write(`${USAGE}\n`)
    process.exitCode = 1
    return
  }
  const [path] = args
  const { grants, problem } = verdictOf({ path })
  if (problem !== undefined) {
    process.stderr.write(
      `${NAME}: GRANTS NOTHING — ${path}: ${problem}.\n`
    )
    process.exitCode = 1
    return
  }
  process.stdout.write(
    `${NAME}: GRANTS — ${path} lets the write guard skip asking about ` +
      `${grants.join(', ')}, while its change stays open. ${NOT_COVERED}\n`
  )
}

main()
