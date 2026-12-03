// ---------------------------------------------------------------------------
// Asks the TypeScript compiler whether snippets of a package compile.
//
// A test that proves a call does NOT compile cannot write the call in its own
// source: the package's typecheck would fail, and a suppression comment is a
// skipped check (AGENTS.md, the LAW "A check is never forced or skipped").
// This helper compiles each snippet as a file of the package instead, under
// the package's own tsconfig and with the TypeScript the package itself
// resolves, so `#src/*` and every other import resolve as the package's code
// does, and returns the compiler's messages per snippet.
// ---------------------------------------------------------------------------

import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const BACKSLASH = /\\/gu

const TRAILING_SLASH = /\/$/u

const SNIPPET_PREFIX = 'src/typeErrorsSnippet'

const SNIPPET_EXTENSION = '.ts'

const LINE_FEED = '\n'

const TSCONFIG = 'tsconfig.json'

const PACKAGE_JSON = 'package.json'

const COMPILER = 'typescript'

// The TypeScript the package resolves from its own folder: two packages of
// one workspace may resolve two versions, and a snippet compiles as its
// package does.
const compilerOf = ({ root }) =>
  createRequire(`${root}/${PACKAGE_JSON}`)(COMPILER)

// The compiler names files by absolute paths with forward slashes on every
// platform, and a snippet is found by the name the compiler asks for.
const toCompilerPath = ({ path }) =>
  resolve(path).replace(BACKSLASH, '/').replace(TRAILING_SLASH, '')

/**
 * The compiler's messages for each snippet, keyed as `snippets` is, each one
 * compiled as a file under `packageDir/src` with `packageDir/tsconfig.json`
 * and the TypeScript `packageDir` resolves. A snippet that compiles has none.
 */
export const typeErrorsOf = ({ packageDir, snippets }) => {
  const root = toCompilerPath({ path: packageDir })
  const ts = compilerOf({ root })
  const { config } = ts.readConfigFile(
    `${root}/${TSCONFIG}`,
    ts.sys.readFile
  )
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root)
  const files = Object.entries(snippets).map(([name, text], index) => ({
    name,
    path: `${root}/${SNIPPET_PREFIX}${index}${SNIPPET_EXTENSION}`,
    text
  }))
  const textByPath = new Map(files.map(({ path, text }) => [path, text]))
  const host = ts.createCompilerHost(options)
  const { fileExists, getSourceFile, readFile } = host
  host.fileExists = (path) => textByPath.has(path) || fileExists(path)
  host.readFile = (path) => textByPath.get(path) ?? readFile(path)
  host.getSourceFile = (path, languageVersion, ...rest) => {
    const text = textByPath.get(path)
    return text === undefined
      ? getSourceFile(path, languageVersion, ...rest)
      : ts.createSourceFile(path, text, languageVersion)
  }
  const program = ts.createProgram(
    files.map(({ path }) => path),
    options,
    host
  )
  return Object.fromEntries(
    files.map(({ name, path }) => [
      name,
      ts
        .getPreEmitDiagnostics(program, program.getSourceFile(path))
        .map(({ messageText }) =>
          ts.flattenDiagnosticMessageText(messageText, LINE_FEED)
        )
    ])
  )
}
