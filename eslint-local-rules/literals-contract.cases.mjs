// ---------------------------------------------------------------------------
// The cases of the literals contract's one reader (./literals-contract.detect.mjs;
// harness/literals LIT-27), run by ./index.test.mjs through
// `registerLiteralsContractCases`.
//
// The reader judges the repository's own contract, a root that holds none,
// and planted contract texts; it reads no other file.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { LITERAL_KIND } from './literal.constant.mjs'
import {
  LITERALS_CONTRACT_FILE,
  parseLiteralsContract,
  readLiteralsContract
} from './literals-contract.detect.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))

const WHOLE = {
  catalogs: 'packages/i18n/src/locales',
  copyLayer: 'ui',
  homes: { [LITERAL_KIND.ROUTE_PATH]: 'lib/routing/routes.constant.ts' },
  sharedKeyRoots: { brand: 'the marks', helper: 'shared text' },
  tokenSource: 'packages/tokens/src',
  translatorHook: 'useAppTranslator',
  translatorSeam: '@/lib/i18n/'
}

const parsed = ({ contract }) =>
  parseLiteralsContract({ text: JSON.stringify(contract) })

export const registerLiteralsContractCases = () => {
  describe('the literals contract (harness/literals LIT-27)', () => {
    test("reads the template's literals contract", () => {
      const { contract, findings } = readLiteralsContract({ root: REPO_ROOT })
      assert.deepEqual(findings, [])
      assert.equal(
        contract.homes[LITERAL_KIND.ROUTE_PATH],
        'lib/routing/routes.constant.ts'
      )
      assert.equal(contract.tokenSource, 'packages/tokens/src')
      assert.equal(contract.translatorSeam, '@/lib/i18n/')
      assert.equal(contract.translatorHook, 'useAppTranslator')
      assert.equal(contract.copyLayer, 'ui')
      assert.deepEqual(Object.keys(contract.sharedKeyRoots).sort(), [
        'brand',
        'helper'
      ])
    })

    test('a whole contract reads with no finding', () => {
      assert.deepEqual(parsed({ contract: WHOLE }), {
        contract: WHOLE,
        findings: []
      })
    })

    test('fails closed on a root that holds no literals contract', () => {
      const { contract, findings } = readLiteralsContract({
        root: join(REPO_ROOT, 'eslint-local-rules', '__no_contract_here__')
      })
      assert.equal(contract, null)
      assert.equal(findings.length, 1)
      assert.match(findings[0], new RegExp(LITERALS_CONTRACT_FILE, 'u'))
    })

    test('fails closed on a literals contract that is no JSON object', () => {
      const { contract, findings } = parseLiteralsContract({ text: '[1, 2' })
      assert.equal(contract, null)
      assert.match(findings[0], /not a JSON object/u)
    })

    test('fails closed on a literals contract that lacks a field', () => {
      const { tokenSource, ...lacking } = WHOLE
      assert.ok(tokenSource)
      const { contract, findings } = parsed({ contract: lacking })
      assert.equal(contract, null)
      assert.deepEqual(findings, [
        `${LITERALS_CONTRACT_FILE}: lacks the field tokenSource`
      ])
    })

    test('fails closed on a literals contract that names an unknown kind', () => {
      const { contract, findings } = parsed({
        contract: { ...WHOLE, homes: { 'colour-name': 'lib/colour.constant.ts' } }
      })
      assert.equal(contract, null)
      assert.deepEqual(findings, [
        `${LITERALS_CONTRACT_FILE}: homes names colour-name, a kind the classifier does not have`
      ])
    })

    test('fails closed on a field the literals contract does not know', () => {
      const { contract, findings } = parsed({
        contract: { ...WHOLE, exempt: ['apps/web/src/app'] }
      })
      assert.equal(contract, null)
      assert.deepEqual(findings, [
        `${LITERALS_CONTRACT_FILE}: holds the field exempt, which it does not know`
      ])
    })

    test('fails closed on a field of the wrong shape', () => {
      const { contract, findings } = parsed({
        contract: { ...WHOLE, homes: [], translatorSeam: '' }
      })
      assert.equal(contract, null)
      assert.deepEqual(findings, [
        `${LITERALS_CONTRACT_FILE}: homes is not an object of kinds to files`,
        `${LITERALS_CONTRACT_FILE}: translatorSeam is not a non-empty text`
      ])
    })
  })
}
