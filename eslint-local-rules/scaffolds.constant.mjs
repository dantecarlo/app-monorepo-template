// ---------------------------------------------------------------------------
// What ./scaffolds.cases.mjs reads of the scaffolding skills (harness/lint-rules
// LINT-13): their fences, the file each one names, and the sample names that
// fill their placeholders.
// ---------------------------------------------------------------------------

// The skills that write code.
export const SCAFFOLD_SKILLS = [
  'component',
  'feature',
  'lib',
  'mock',
  'modify',
  'screen',
  'service',
  'store',
  'test'
]

// A fence of code, whatever spelling of the language it opens with: a
// fragment that is no whole file is fenced as `text`.
export const SCAFFOLD_FENCE =
  /^[ \t]*```(?:[cm]?[jt]sx?|javascript|typescript)\b[^\r\n]*\r?\n(?<body>[\s\S]*?)^[ \t]*```[ \t]*\r?$/gmu

// The first line of a fence: a comment holding the path of its file, alone.
export const SCAFFOLD_PATH =
  /^[ \t]*\/\/ (?<path>(?:apps|packages)\/[^\s]+\.tsx?)[ \t]*\r?\n/u

// The fixture app a scaffold is linted in: the one with the framework of the
// app it names.
export const SCAFFOLD_APPS = {
  'apps/mobile/': 'apps/fixture-expo/',
  'apps/web/': 'apps/fixture-next/',
  'apps/{app}/': 'apps/fixture/'
}

// A name for every placeholder of the skills.
export const SCAFFOLD_NAMES = {
  app: 'fixture',
  Component: 'RecordList',
  Domain: 'Record',
  domain: 'record',
  DOMAIN: 'RECORD',
  Entity: 'Record',
  FEATURE_NAME: 'RECORDS',
  featureName: 'records',
  Item: 'Entry',
  name: 'sample',
  Name: 'Sample',
  NAME: 'SAMPLE',
  path: 'components/ui/Sample',
  project: 'fixture',
  route: 'sample',
  Screen: 'Sample'
}
