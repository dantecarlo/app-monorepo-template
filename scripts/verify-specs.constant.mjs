import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const TEST_PATH = 'pkg/__tests__/unit.test.ts'

export const TEST_TEXT = "test('does the thing', () => {})"

export const SPEC_PATH = 'openspec/specs/pkg/spec.md'

export const VENDOR_GOVERNS = '> **Governs:** `pkg/vendor.ts`'

export const TASKS =
  '- [x] T1 — build it · Requirements: PKG-01 · Commit: 1a2b3c4\n' +
  '- [ ] T2 — finish it · Requirements: none · Commit: —\n'

export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const PROPOSAL =
  '# Proposal: a change\n' +
  '\n' +
  '> **Status:** open\n' +
  '\n' +
  '## Why\n' +
  '## What changes\n' +
  '## Out of scope\n' +
  '## Affected specs'

export const CHANGE_FILES = {
  proposal: 'proposal.md',
  tasks: 'tasks.md',
  verifyReport: 'verify-report.md'
}
