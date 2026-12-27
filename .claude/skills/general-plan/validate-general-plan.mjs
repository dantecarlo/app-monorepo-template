#!/usr/bin/env node
// ---------------------------------------------------------------------------
// validate-general-plan — structural gate for a project's docs/GENERAL_PLAN.md.
//
// Asserts the handoff-grade plan is well-formed:
//
//   - YAML frontmatter present with required fields: project, last_updated, status
//   - every REQUIRED template section heading is present
//   - the DONE section is non-empty (has content before the next heading)
//   - the PENDING section is non-empty
//   - a "Needs from user" / "NEEDS FROM OWNER" section exists
//
// A project has a ticket flow when process/ticket-flow.md sits beside the
// plan, in its docs/ folder. Its board is then the source of every open
// ticket, and the plan names none, so three more checks run, on the text
// outside HTML comments:
//
//   - a "## Closed Ticket Catalog" section, where the architect records each
//     ticket once it closes or is dropped; its "### Dropped tickets" table is
//     not required
//   - that section holds the catalog table, CATALOG_HEADER below
//   - the PENDING section names process/ticket-flow.md, its pointer to the
//     board
//
// A project with no ticket flow keeps its done and pending lists, and none of
// the three runs. A plan checked out with CRLF line endings reads as LF.
//
// Prints a PASS/FAIL line per check. Exits 1 on any failure, 0 on success.
//
// Usage:
//   node validate-general-plan.mjs docs/GENERAL_PLAN.md
// ---------------------------------------------------------------------------

import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import {
  BOARD_POINTER,
  CATALOG_HEADER,
  CATALOG_HEADING,
  HTML_COMMENT,
  NOT_FOUND,
  REQUIRED_FIELDS,
  REQUIRED_SECTIONS,
  TICKET_FLOW_MARK
} from './validate-general-plan.constant.mjs'

const target = process.argv[2]

if (!target) {
  console.error('validate-general-plan: FAIL — no path argument.')
  console.error('Usage: node validate-general-plan.mjs <path-to-GENERAL_PLAN.md>')
  process.exit(1)
}

const absPath = resolve(process.cwd(), target)

// A Windows checkout ends each line in CRLF; every check below reads LF.
const readPlan = ({ path }) => {
  try {
    return readFileSync(path, 'utf8').replace(/\r\n/gu, '\n')
  } catch {
    console.error(`validate-general-plan: FAIL — cannot read file: ${target}`)
    return process.exit(1)
  }
}

const raw = readPlan({ path: absPath })

const results = []
const check = ({ name, ok, detail }) => {
  results.push({ name, ok, detail })
}

// ---------------------------------------------------------------------------
// Frontmatter — must be a leading --- ... --- block with required keys.
// ---------------------------------------------------------------------------

const frontmatterMatch = raw.match(/^---\n([\s\S]*?)\n---/)
const frontmatter = frontmatterMatch ? frontmatterMatch[1] : ''

check({
  name: 'Frontmatter block present',
  ok: Boolean(frontmatterMatch),
  detail: frontmatterMatch ? '' : 'no leading --- ... --- block found'
})

REQUIRED_FIELDS.forEach((field) => {
  const fieldRegex = new RegExp(`^${field}\\s*:\\s*\\S+`, 'm')
  const present = fieldRegex.test(frontmatter)
  check({
    name: `Frontmatter field "${field}" present and non-empty`,
    ok: present,
    detail: present ? '' : `missing or empty "${field}:" in frontmatter`
  })
})

// ---------------------------------------------------------------------------
// Required section headings — REQUIRED_SECTIONS holds each one's keyword.
// ---------------------------------------------------------------------------

REQUIRED_SECTIONS.forEach(({ alt, label, pattern }) => {
  const present = pattern.test(raw) || (alt ? alt.test(raw) : false)
  check({
    name: `Section "${label}" present`,
    ok: present,
    detail: present ? '' : `no heading matched for "${label}"`
  })
})

// ---------------------------------------------------------------------------
// Non-empty section bodies — the heading must be followed by real content
// before the next "## " heading (ignoring HTML-comment guidance and blanks).
// ---------------------------------------------------------------------------

const sectionBodyHasContent = ({ headingPattern }) => {
  const lines = raw.split('\n')
  const start = lines.findIndex((line) => headingPattern.test(line))
  if (start === -1) return false
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => /^##\s+/.test(line))
  return (end === -1 ? rest : rest.slice(0, end)).some((line) => {
    const trimmed = line.trim()
    if (trimmed === '') return false
    if (trimmed.startsWith('<!--') || trimmed.startsWith('-->') || trimmed.startsWith('<!')) return false
    // A table separator alone is not content; anything else counts.
    return !/^\|[\s|:-]+\|$/.test(trimmed)
  })
}

const doneHasContent = sectionBodyHasContent({ headingPattern: /^##\s+.*\bdone\b/i })
check({
  name: 'DONE section is non-empty',
  ok: doneHasContent,
  detail: doneHasContent ? '' : 'no content between the DONE heading and the next section'
})

const pendingHasContent = sectionBodyHasContent({ headingPattern: /^##\s+.*\bpending\b/i })
check({
  name: 'PENDING section is non-empty',
  ok: pendingHasContent,
  detail: pendingHasContent ? '' : 'no content between the PENDING heading and the next section'
})

// ---------------------------------------------------------------------------
// Ticket flow — the board owns every open ticket, so the plan records closed
// tickets in its catalog and points its pending work at the board.
// ---------------------------------------------------------------------------

const ticketFlowLayer = resolve(dirname(absPath), 'process', 'ticket-flow.md')

const hasTicketFlow = existsSync(ticketFlowLayer) && statSync(ticketFlowLayer).isFile()

// The lines under the first heading the pattern matches, up to the next
// "## " heading, from the plan's text with its HTML comments removed; null
// when no heading matches.
const uncommentedSection = ({ headingPattern }) => {
  const lines = raw.replace(HTML_COMMENT, '').split('\n')
  const start = lines.findIndex((line) => headingPattern.test(line))
  if (start === NOT_FOUND) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => /^##\s+/.test(line))
  return end === NOT_FOUND ? rest : rest.slice(0, end)
}

const cellsOf = ({ line }) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())

const isCatalogHeader = ({ line }) => {
  const cells = cellsOf({ line })
  return (
    line.trim().startsWith('|') &&
    cells.length === CATALOG_HEADER.length &&
    cells.every((cell, index) => cell === CATALOG_HEADER[index])
  )
}

if (hasTicketFlow) {
  const catalog = uncommentedSection({ headingPattern: /^##\s+closed ticket catalog\b/i })
  check({
    name: `Section "Closed Ticket Catalog" present ${TICKET_FLOW_MARK}`,
    ok: catalog !== null,
    detail:
      catalog !== null
        ? ''
        : `${BOARD_POINTER} exists beside the plan, so it owes a ${CATALOG_HEADING} section`
  })

  if (catalog !== null) {
    const hasTable = catalog.some((line) => isCatalogHeader({ line }))
    check({
      name: `Closed Ticket Catalog holds its table ${TICKET_FLOW_MARK}`,
      ok: hasTable,
      detail: hasTable ? '' : `no table | ${CATALOG_HEADER.join(' | ')} | under ${CATALOG_HEADING}`
    })
  }

  const pending = uncommentedSection({ headingPattern: /^##\s+.*\bpending\b/i }) ?? []
  const pointsAtBoard = pending.some((line) => line.includes(BOARD_POINTER))
  check({
    name: `PENDING section points at the board ${TICKET_FLOW_MARK}`,
    ok: pointsAtBoard,
    detail: pointsAtBoard
      ? ''
      : `the board holds every open ticket, so PENDING names ${BOARD_POINTER} instead of listing one`
  })
}

// ---------------------------------------------------------------------------
// Report.
// ---------------------------------------------------------------------------

results.forEach(({ name, ok, detail }) => {
  if (ok) {
    console.log(`PASS — ${name}`)
  } else {
    console.error(`FAIL — ${name}${detail ? ` (${detail})` : ''}`)
  }
})

const failed = results.filter((r) => !r.ok)

if (failed.length === 0) {
  console.log(`\nvalidate-general-plan: OK — ${results.length} checks passed for ${target}`)
  process.exit(0)
}

console.error(`\nvalidate-general-plan: FAIL — ${failed.length} of ${results.length} checks failed.`)
process.exit(1)
