// What validate-general-plan.mjs requires of a plan.

export const REQUIRED_FIELDS = ['project', 'last_updated', 'status']

// Each section by a stable keyword of its heading, so small title edits
// (emoji, casing, trailing words) do not break the gate.
export const REQUIRED_SECTIONS = [
  { label: 'Header & Snapshot', pattern: /^##?\s+.*\bsnapshot\b/im, alt: /general plan/im },
  { label: 'Status Snapshot', pattern: /^##\s+status snapshot/im },
  { label: 'Product Vision & Scope', pattern: /^##\s+.*\b(vision|scope)\b/im },
  { label: 'Current Stack & Architecture', pattern: /^##\s+.*\b(stack|architecture)\b/im },
  { label: 'What\'s DONE', pattern: /^##\s+.*\bdone\b/im },
  { label: 'What\'s PENDING', pattern: /^##\s+.*\bpending\b/im },
  { label: 'Needs from user / owner', pattern: /^##\s+.*\bneeds from\b/im },
  { label: 'Path to Launch', pattern: /^##\s+.*\blaunch\b/im },
  { label: 'Technical Details, Conventions & Gotchas', pattern: /^##\s+.*\bgotchas\b/im },
  { label: 'Risks & Open Decisions', pattern: /^##\s+.*\brisks?\b/im }
]

export const BOARD_POINTER = 'process/ticket-flow.md'

export const CATALOG_HEADING = '## Closed Ticket Catalog'

export const CATALOG_HEADER = ['Ticket', 'Title', 'Type', 'Version', 'Closed', 'Pull request']

export const TICKET_FLOW_MARK = '(ticket flow)'

export const NOT_FOUND = -1

export const HTML_COMMENT = /<!--[\s\S]*?-->/gu
