// The catalog of screen templates against the templates of both apps
// (./screen-templates-catalog.mjs, TMPL-01): the repository case reads the
// real catalog and folders; the other two feed a synthetic template.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, test } from 'node:test'

import {
  CATALOG_PATH,
  checkCatalog,
  describeTemplate,
  parseCatalog,
  readTemplates
} from './screen-templates-catalog.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))

const INFO_INDEX =
  "export { InfoTemplate } from '@/components/templates/InfoTemplate/InfoTemplate.component'\n"
const INFO_TYPES = [
  'export interface IInfoTemplateProps {',
  '  backLabel: string',
  '  title: string',
  '}',
  ''
].join('\n')
const INFO_CATALOG = [
  '| Template | App | Parts | Props |',
  '| --- | --- | --- | --- |',
  '| `InfoTemplate` | web | `InfoTemplate` | `backLabel`, `title` |'
].join('\n')

describe('screen-templates catalog', () => {
  test('every template of both apps has a row that matches its type file', () => {
    const catalog = parseCatalog({
      markdown: readFileSync(join(REPO_ROOT, CATALOG_PATH), 'utf8')
    })
    const templates = readTemplates({ root: REPO_ROOT })

    assert.ok(templates.size > 0, 'no template was found')
    assert.deepEqual(checkCatalog({ catalog, templates }), [])
  })

  test('a template missing from the catalog is named', () => {
    const templates = new Map([
      [
        'web/InfoTemplate',
        describeTemplate({ index: INFO_INDEX, types: INFO_TYPES })
      ],
      [
        'web/ListTemplate',
        describeTemplate({
          index:
            "export { ListTemplate } from '@/components/templates/ListTemplate/ListTemplate.component'\n",
          types:
            'export interface IListTemplateProps {\n  items: string[]\n}\n'
        })
      ]
    ])

    assert.deepEqual(
      checkCatalog({
        catalog: parseCatalog({ markdown: INFO_CATALOG }),
        templates
      }),
      [`web/ListTemplate: no row in ${CATALOG_PATH}`]
    )
  })

  test('a prop that differs from the catalog row is named', () => {
    const templates = new Map([
      [
        'web/InfoTemplate',
        describeTemplate({
          index: INFO_INDEX,
          types: INFO_TYPES.replace(
            '  title: string',
            '  footnote?: string\n  title: string'
          )
        })
      ]
    ])

    assert.deepEqual(
      checkCatalog({
        catalog: parseCatalog({ markdown: INFO_CATALOG }),
        templates
      }),
      ['web/InfoTemplate: props +footnote']
    )
  })

  test('a row of an app the project does not have is not judged', () => {
    const templates = new Map([
      [
        'mobile/InfoTemplate',
        describeTemplate({ index: INFO_INDEX, types: INFO_TYPES })
      ]
    ])
    const catalog = parseCatalog({
      markdown: `${INFO_CATALOG}\n| \`InfoTemplate\` | mobile | \`InfoTemplate\` | \`backLabel\`, \`title\` |`
    })

    assert.deepEqual(checkCatalog({ catalog, templates }), [])
  })
})
