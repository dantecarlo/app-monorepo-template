export const SPEC_ROOT = 'openspec/specs/'

export const CHANGE_ROOT = 'openspec/changes/'

export const ARCHIVE_DIR = 'archive'

export const SPEC_FILE = 'spec.md'

export const SECTION = /^## (?<title>.+?)\s*$/u

export const REQUIREMENT = /^### Requirement: (?<id>\S+) — (?<name>\S.*?)\s*$/u

export const SCENARIO = /^#### Scenario: (?<name>\S.*?)\s*$/u

export const STEP = /^- \*\*(?<keyword>GIVEN|WHEN|THEN|AND)\*\* \S/u

export const TEST_LINE = /^- \*\*Test:\*\* (?<value>.*?)\s*$/u

export const TEST_REFERENCE = /^`(?<path>[^`]+)`(?: › "(?<title>.+)")?$/u

export const NOT_COVERED = /^Not covered — \S/u

export const GOVERNS = /^> \*\*Governs:\*\* (?<value>.+)$/u

export const GOVERNS_SEPARATOR = ', '

export const PREFIX_LINE = /^> \*\*ID prefix:\*\* `(?<prefix>[^`]+)`\s*$/u

export const PREFIX_SHAPE = /^[A-Z][A-Z0-9]*$/u

export const BACKTICKED = /`[^`]+`/u

export const STATUS_LINE = /^> \*\*Status:\*\* (?<status>\S.*?)\s*$/u

export const TASK_LINE = /^- \[(?<mark>[ x])\] (?<body>.*)$/u

export const TASK_BODY =
  /^T\d+ — \S.*? · Requirements: (?<requirements>\S.*?) · Commit: (?<commit>\S+)$/u

export const SHA = /^[0-9a-f]{7,40}$/u

export const CHANGE_NAME = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/u

export const REASON = /^\*\*Reason:\*\* \S/u

export const SPEC_SECTIONS = ['Purpose', 'Requirements']

export const PROPOSAL_SECTIONS = [
  'Why',
  'What changes',
  'Out of scope',
  'Affected specs'
]

export const DELTA_SECTIONS = {
  added: 'ADDED Requirements',
  modified: 'MODIFIED Requirements',
  removed: 'REMOVED Requirements'
}

export const OPEN_STATUS = 'open'
