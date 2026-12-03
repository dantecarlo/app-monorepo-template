// @ts-check
// ---------------------------------------------------------------------------
// screen-templates-catalog — holds docs/architecture/screen-templates.md to
// the templates of both apps (decision 0004, TMPL-01).
//
// A template is a folder under `apps/<app>/src/components/templates/`. Its
// parts are the components its `index.ts` exports, by their exported name;
// its props are the members of every interface its `<Name>.type.ts` declares
// with a name ending in `Props`. The catalog holds one row per template and
// app, `| \`Name\` | app | parts | props |`, each list in backticks.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const CATALOG_PATH = 'docs/architecture/screen-templates.md'
export const APPS = Object.freeze(['mobile', 'web'])

const TEMPLATES_DIR = (app) => `apps/${app}/src/components/templates`
const ROW_RE =
  /^\|\s*`(?<name>\w+)`\s*\|\s*(?<app>\w+)\s*\|(?<parts>[^|]*)\|(?<props>[^|]*)\|\s*$/u
const TICKED_RE = /`(\w+)`/gu
const COMPONENT_EXPORT_RE =
  /^export \{ (?<local>\w+)(?: as (?<exported>\w+))? \} from '[^']+\.component'$/gmu
const PROPS_INTERFACE_RE =
  /^export interface \w+Props\b[^{]*\{\n(?<body>[\s\S]*?)^\}/gmu
const MEMBER_RE = /^ {2}(\w+)\??:/gmu

const ticked = (cell) =>
  [...cell.matchAll(TICKED_RE)].map((match) => match[1])
const sorted = (list) => [...new Set(list)].sort()

// The rows of the catalog, keyed `app/Name`.
export const parseCatalog = ({ markdown }) => {
  const rows = new Map()
  for (const line of markdown.replace(/\r\n/gu, '\n').split('\n')) {
    const groups = ROW_RE.exec(line)?.groups
    if (!groups || !APPS.includes(groups.app)) continue
    rows.set(`${groups.app}/${groups.name}`, {
      parts: sorted(ticked(groups.parts)),
      props: sorted(ticked(groups.props))
    })
  }
  return rows
}

// The parts and props of one template, read from its index and type file.
export const describeTemplate = ({ index, types }) => ({
  parts: sorted(
    [...index.replace(/\r\n/gu, '\n').matchAll(COMPONENT_EXPORT_RE)].map(
      ({ groups }) => groups?.exported ?? groups?.local ?? ''
    )
  ),
  props: sorted(
    [
      ...types.replace(/\r\n/gu, '\n').matchAll(PROPS_INTERFACE_RE)
    ].flatMap(({ groups }) =>
      [...(groups?.body ?? '').matchAll(MEMBER_RE)].map(
        (match) => match[1]
      )
    )
  )
})

// Every template of both apps under `root`, keyed `app/Name`.
export const readTemplates = ({ root }) => {
  const templates = new Map()
  for (const app of APPS) {
    const dir = join(root, TEMPLATES_DIR(app))
    if (!existsSync(dir)) continue
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const folder = join(dir, entry.name)
      templates.set(
        `${app}/${entry.name}`,
        describeTemplate({
          index: readFileSync(join(folder, 'index.ts'), 'utf8'),
          types: readFileSync(
            join(folder, `${entry.name}.type.ts`),
            'utf8'
          )
        })
      )
    }
  }
  return templates
}

const differences = ({ actual, listed }) => [
  ...actual
    .filter((name) => !listed.includes(name))
    .map((name) => `+${name}`),
  ...listed
    .filter((name) => !actual.includes(name))
    .map((name) => `-${name}`)
]

// One line per template the catalog misses, lists wrongly or keeps after the
// template is gone: `+` marks a name the code has and the row lacks.
export const checkCatalog = ({ catalog, templates }) => {
  const findings = []
  for (const [key, actual] of templates) {
    const row = catalog.get(key)
    if (!row) {
      findings.push(`${key}: no row in ${CATALOG_PATH}`)
      continue
    }
    for (const field of ['parts', 'props']) {
      const diff = differences({
        actual: actual[field],
        listed: row[field]
      })
      if (diff.length > 0)
        findings.push(`${key}: ${field} ${diff.join(' ')}`)
    }
  }
  // A row of an app the project does not have, or no longer has, is not
  // judged: a project /init made without that app keeps the core rows.
  const apps = new Set(
    [...templates.keys()].map((key) => key.split('/')[0])
  )
  for (const key of catalog.keys()) {
    if (apps.has(key.split('/')[0]) && !templates.has(key))
      findings.push(`${key}: a row with no template`)
  }
  return findings
}
