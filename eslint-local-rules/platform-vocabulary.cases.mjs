// ---------------------------------------------------------------------------
// The platform vocabularies of the literal family (harness/literals LIT-18),
// run by ./index.test.mjs through `registerPlatformVocabularyCases`: every
// token a vocabulary passes is one its platform's own reference names, read
// from the installed packages rather than copied: React's DOM types for the
// HTML attributes, axe-core's HTML autofill terms, React Native's types for
// its TextInput, and Next.js's segment config schema for the exports it
// reads statically. HTML's `rel`
// has no typed union in either reference, and the ARIA vocabulary is read
// from aria-query itself, so neither is pinned here.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { describe, test } from 'node:test'

import ts from 'typescript'

import { SEGMENT_CONFIG } from './constant-rules.constant.mjs'
import { PLATFORM_VOCABULARY } from './literal.constant.mjs'

const ROOT = join(import.meta.dirname, '..')

const packageDirOf = ({ app, name }) =>
  dirname(createRequire(join(ROOT, 'apps', app, 'package.json')).resolve(`${name}/package.json`))

const reactTypes = join(packageDirOf({ app: 'web', name: '@types/react' }), 'index.d.ts')
const textInputTypes = join(
  packageDirOf({ app: 'mobile', name: 'react-native' }),
  'types_generated/Libraries/Components/TextInput/TextInput.flow.d.ts'
)

// The type aliases and property signatures of a declaration file, by name.
const declarationsOf = ({ path }) => {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
  const aliases = new Map()
  const properties = new Map()
  const visit = ({ node }) => {
    if (ts.isTypeAliasDeclaration(node)) aliases.set(node.name.text, node.type)
    if (ts.isPropertySignature(node) && node.type && ts.isIdentifier(node.name)) {
      properties.set(node.name.text, [...(properties.get(node.name.text) ?? []), node.type])
    }
    ts.forEachChild(node, (child) => visit({ node: child }))
  }
  visit({ node: source })
  return { aliases, properties }
}

// Every string literal a type names, through unions, parentheses and the
// aliases of the same file it refers to.
const literalsOf = ({ aliases, seen = new Set(), type }) => {
  if (ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal)) return [type.literal.text]
  if (ts.isUnionTypeNode(type)) {
    return type.types.flatMap((member) => literalsOf({ aliases, seen, type: member }))
  }
  if (ts.isParenthesizedTypeNode(type)) return literalsOf({ aliases, seen, type: type.type })
  if (ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName)) {
    const name = type.typeName.text
    if (seen.has(name) || !aliases.has(name)) return []
    return literalsOf({ aliases, seen: new Set([...seen, name]), type: aliases.get(name) })
  }
  return []
}

const react = declarationsOf({ path: reactTypes })
const textInput = declarationsOf({ path: textInputTypes })

const aliasLiterals = ({ declarations, name }) =>
  literalsOf({ aliases: declarations.aliases, type: declarations.aliases.get(name) })

const propertyLiterals = ({ declarations, name }) =>
  (declarations.properties.get(name) ?? []).flatMap((type) =>
    literalsOf({ aliases: declarations.aliases, type })
  )

// The HTML autofill terms, as axe-core holds them for jsx-a11y's own
// autocomplete-valid rule: React's types name only part of HTML's list.
const autofillTerms = () =>
  Object.values(
    createRequire(createRequire(import.meta.url).resolve('eslint-plugin-jsx-a11y'))('axe-core')
      .commons.text.autocomplete
  ).flat()

// The reference of every vocabulary but `rel`.
const references = {
  autoCapitalize: () => aliasLiterals({ declarations: textInput, name: 'AutoCapitalize' }),
  autoComplete: autofillTerms,
  enterKeyHint: () => propertyLiterals({ declarations: react, name: 'enterKeyHint' }),
  inputMode: () => propertyLiterals({ declarations: react, name: 'inputMode' }),
  keyboardType: () => aliasLiterals({ declarations: textInput, name: 'KeyboardTypeOptions' }),
  returnKeyType: () => aliasLiterals({ declarations: textInput, name: 'ReturnKeyTypeOptions' }),
  target: () => aliasLiterals({ declarations: react, name: 'HTMLAttributeAnchorTarget' }),
  textContentType: () => aliasLiterals({ declarations: textInput, name: 'TextContentType' }),
  type: () => aliasLiterals({ declarations: react, name: 'HTMLInputTypeAttribute' })
}

const UNTYPED_VOCABULARIES = new Set(['rel'])

const segmentConfigKeys = () =>
  createRequire(join(ROOT, 'apps/web/package.json'))(
    'next/dist/build/segment-config/app/app-segment-config.js'
  ).AppSegmentConfigSchemaKeys

export const registerPlatformVocabularyCases = () => {
  describe('the platform vocabularies', () => {
    test("every platform vocabulary is that platform's own", () => {
      assert.deepEqual(
        Object.keys(PLATFORM_VOCABULARY).filter(
          (name) => !UNTYPED_VOCABULARIES.has(name) && !Object.hasOwn(references, name)
        ),
        []
      )
      const foreign = Object.entries(references).flatMap(([name, read]) => {
        const reference = new Set(read())
        assert.ok(reference.size > 0, `the reference of ${name} names no token`)
        return PLATFORM_VOCABULARY[name]
          .filter((token) => !reference.has(token))
          .map((token) => `${name}: ${token}`)
      })
      assert.deepEqual(foreign, [])
      // LINT-06's segment config is Next's schema itself, not a list of
      // exemptions: a name Next adds or drops fails here.
      assert.deepEqual([...SEGMENT_CONFIG].sort(), [...segmentConfigKeys()].sort())
    })
  })
}
