// The alias every package's tests import its own `src` through, and that
// folder.
export const SOURCE_ALIAS = '@'
export const SOURCE_FOLDER = 'src'

// The v8 coverage every package reports: the barrels left out, the reporters
// and the folder they write to.
export const COVERAGE_EXCLUDE = ['src/**/index.ts']
export const COVERAGE_PROVIDER = 'v8'
export const COVERAGE_REPORTERS = ['text-summary', 'json-summary', 'lcov']
export const COVERAGE_DIRECTORY = './coverage'

export const TEST_ENVIRONMENT = 'node'
