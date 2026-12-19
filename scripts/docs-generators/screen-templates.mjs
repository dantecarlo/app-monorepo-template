// @ts-check
// ---------------------------------------------------------------------------
// screen-templates — the generator of the catalog tables of
// docs/architecture/screen-templates.md (TMPL-01, UIC-02).
//
// A template is a folder under `apps/<app>/src/templates/`, and
// its parts are the components its `index.ts` exports. The TypeScript
// compiler reads each app with its own tsconfig, so an alias, an
// intersection, `extends` or `Pick` resolves to the props it really takes.
// A prop declared under `packages/ui-contracts/src/` is the contract's; any
// other is one the app adds on its own platform.
//
// Each template gets one block, `screen-templates/<Template>`: a row per
// part with the contract's props and, per app found, the props only that
// app adds. A part whose props take nothing from the contract, or whose
// contract differs between the apps, is a finding.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'

import {
  layerById,
  readArchitecture
} from '../../eslint-local-rules/architecture.detect.mjs'
import {
  APPS,
  BARREL,
  CONTRACTS_FOLDER,
  MIN_COLUMN,
  NONE,
  POSIX_SEPARATOR,
  SCREEN_TEMPLATES_DOCUMENT,
  SCREEN_TEMPLATES_ID,
  TSCONFIG
} from './screen-templates.constant.mjs'
export {
  APPS,
  SCREEN_TEMPLATES_DOCUMENT,
  SCREEN_TEMPLATES_ID
} from './screen-templates.constant.mjs'

// The folder of the templates layer, read from this repository's layer
// contract (decision 32): the generator keeps no folder name of its own.
const templatesFolder = `src/${
  layerById({
    contract: readArchitecture({
      root: fileURLToPath(new URL('../..', import.meta.url))
    }),
    id: 'templates'
  })?.folder
}`

const toPosix = ({ path }) => path.split(sep).join(POSIX_SEPARATOR)

// ---------------------------------------------------------------------------
// Reading the templates of one app
// ---------------------------------------------------------------------------

const parsedConfigOf = ({ configPath }) => {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(
          ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
        )
      }
    }
  )
  if (!parsed) throw new Error(`${configPath} could not be read`)
  return parsed
}

// The template folders of an app, by name.
const templateFoldersOf = ({ dir }) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter(
          (entry) =>
            entry.isDirectory() &&
            existsSync(join(dir, entry.name, BARREL))
        )
        .map((entry) => entry.name)
        .sort()
    : []

// The props of one part, split into the contract's and the app's own.
const propsOfPart = ({ checker, contractsDir, symbol }) => {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
  if (!declaration) return null
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)
  const [signature] = type.getCallSignatures()
  if (!signature) return null
  const [param] = signature.getParameters()
  const props = param
    ? checker.getPropertiesOfType(
        checker.getTypeOfSymbolAtLocation(param, declaration)
      )
    : []
  const isContract = ({ prop }) =>
    (prop.getDeclarations() ?? []).some((node) =>
      toPosix({ path: resolve(node.getSourceFile().fileName) }).startsWith(
        contractsDir
      )
    )
  return {
    contract: props
      .filter((prop) => isContract({ prop }))
      .map((prop) => prop.getName())
      .sort(),
    own: props
      .filter((prop) => !isContract({ prop }))
      .map((prop) => prop.getName())
      .sort()
  }
}

// Every template of one app: its parts, each with its props.
export const readAppTemplates = ({ app, root }) => {
  const appDir = join(root, 'apps', app)
  const templatesDir = join(appDir, templatesFolder)
  const names = templateFoldersOf({ dir: templatesDir })
  if (names.length === 0) return new Map()
  const parsed = parsedConfigOf({ configPath: join(appDir, TSCONFIG) })
  const barrels = names.map((name) => join(templatesDir, name, BARREL))
  const program = ts.createProgram({
    options: { ...parsed.options, incremental: false, noEmit: true },
    rootNames: barrels
  })
  const checker = program.getTypeChecker()
  const contractsDir = toPosix({ path: resolve(root, CONTRACTS_FOLDER) })
  const templates = new Map()
  names.forEach((name, index) => {
    const source = program.getSourceFile(barrels[index])
    const moduleSymbol = source && checker.getSymbolAtLocation(source)
    if (!moduleSymbol)
      throw new Error(`${barrels[index]} could not be read`)
    const parts = checker
      .getExportsOfModule(moduleSymbol)
      .flatMap((exported) => {
        const symbol =
          exported.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(exported)
            : exported
        if (!(symbol.flags & ts.SymbolFlags.Value)) return []
        const props = propsOfPart({ checker, contractsDir, symbol })
        return props ? [[exported.getName(), props]] : []
      })
    templates.set(name, new Map(parts))
  })
  return templates
}

// ---------------------------------------------------------------------------
// The blocks
// ---------------------------------------------------------------------------

const ticked = ({ names }) =>
  names.length === 0 ? NONE : names.map((name) => `\`${name}\``).join(', ')

// A Markdown table with its columns padded, as Prettier writes one.
export const formatTable = ({ header, rows }) => {
  const widths = header.map((_, column) =>
    Math.max(
      MIN_COLUMN,
      ...[header, ...rows].map((row) => row[column].length)
    )
  )
  const line = ({ row }) =>
    `| ${row.map((cell, column) => cell.padEnd(widths[column])).join(' | ')} |`
  return [
    line({ row: header }),
    `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`,
    ...rows.map((row) => line({ row }))
  ].join('\n')
}

const sameList = ({ one, other }) => one.join() === other.join()

// The table row of one part of a template and its findings.
const partOf = ({ apps, name, part }) => {
  const found = apps.map(({ app, parts }) => ({
    app,
    props: parts.get(part)
  }))
  const contracts = found.filter(({ props }) => props)
  const [first, ...others] = contracts
  return {
    findings: [
      ...contracts
        .filter(({ props }) => props.contract.length === 0)
        .map(
          ({ app }) =>
            `${app}/${name}.${part}: its props take nothing from a contract of @app/ui-contracts`
        ),
      ...others
        .filter(
          ({ props }) =>
            !sameList({ one: first.props.contract, other: props.contract })
        )
        .map(
          ({ app }) =>
            `${name}.${part}: ${first.app} and ${app} take different contracts`
        )
    ],
    row: [
      `\`${part}\``,
      ticked({ names: first?.props.contract ?? [] }),
      ...found.map(({ props }) =>
        props ? ticked({ names: props.own }) : NONE
      )
    ]
  }
}

// The block of one template and its findings, from the parts each app has.
const blockOf = ({ apps, name }) => {
  const partNames = [
    ...new Set(apps.flatMap(({ parts }) => [...parts.keys()]))
  ].sort()
  const read = partNames.map((part) => partOf({ apps, name, part }))
  const header = [
    'Part',
    'Props (the contract)',
    ...apps.map(({ app }) => `Only on ${app}`)
  ]
  return {
    findings: read.flatMap(({ findings }) => findings),
    text: formatTable({ header, rows: read.map(({ row }) => row) })
  }
}

// The blocks of every template of the apps it reads, and the findings: the
// apps it is given, every app present under `root` when it is given none.
export const generateScreenTemplates = ({ apps: read = APPS, root }) => {
  const apps = read
    .filter((app) => existsSync(join(root, 'apps', app)))
    .map((app) => ({ app, templates: readAppTemplates({ app, root }) }))
  const names = [
    ...new Set(apps.flatMap(({ templates }) => [...templates.keys()]))
  ].sort()
  const built = names.map((name) => ({
    ...blockOf({
      apps: apps.map(({ app, templates }) => ({
        app,
        parts: templates.get(name) ?? new Map()
      })),
      name
    }),
    name
  }))
  return {
    blocks: new Map(
      built.map(({ name, text }) => [
        `${SCREEN_TEMPLATES_ID}/${name}`,
        text
      ])
    ),
    findings: built.flatMap(({ findings }) => findings)
  }
}

export const screenTemplatesGenerator = Object.freeze({
  documents: [SCREEN_TEMPLATES_DOCUMENT],
  generate: generateScreenTemplates,
  id: SCREEN_TEMPLATES_ID
})
