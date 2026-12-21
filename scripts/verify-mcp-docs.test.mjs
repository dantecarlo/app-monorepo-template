#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for `pnpm verify:mcp-docs`. The template's block is what the
// updater wrote, so these cases are the only evidence the gate can go red.
//
// Each case builds a throwaway tree in the OS temp directory (a catalog,
// docs/mcp.md with a block rendered the way the updater renders it, the docs
// the catalog names, and a .mcp.json when the case needs one) and drives
// the gate's own collector over it. Each case asserts the number of
// findings and what they say. The checks then run the gate as a process,
// prove it makes no network request, and re-run every red case against a
// blinded gate.
//
// Usage:
//   node --test scripts/verify-mcp-docs.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { runCases } from './gate/cases.mjs'
import { blindGate } from './gate/gate.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import {
  BLOCK_START,
  MCP_CATALOG_PATH,
  MCP_CONFIG_PATH,
  MCP_DOC_PATH,
  PROJECT_CAPABILITY,
  renderBlock
} from './mcp-docs.detect.mjs'
import { collectContext, gate } from './verify-mcp-docs.mjs'

const GATE = join(
  dirname(fileURLToPath(import.meta.url)),
  'verify-mcp-docs.mjs'
)
const FAILED = 1
const PASSED = 0

const OLD_VERSION = '0.0.1'
const OLD_DATE = '2025-01-01'
// Written out, never imported: the gate's own constant would hide a wrong
// one.
const LAUNCHER = 'scripts/mcp/launch.mjs'

const EXPO = {
  area: 'mobile',
  capability: 'mobile-expo',
  docs: [MCP_DOC_PATH],
  entry: 'bin/expo-mcp.mjs',
  name: 'expo',
  packageName: 'expo-mcp',
  version: '0.2.4'
}
const NEXT = {
  area: 'web',
  capability: 'web-next',
  docs: [MCP_DOC_PATH],
  entry: 'dist/index.js',
  name: 'next-devtools',
  packageName: 'next-devtools-mcp',
  version: '0.4.0'
}
const METRO = {
  area: 'mobile',
  capability: 'mobile-expo',
  docs: [MCP_DOC_PATH],
  entry: 'dist/bin/metro-mcp.js',
  name: 'metro',
  packageName: 'metro-mcp',
  version: '0.15.0'
}

const SHADCN = {
  area: 'web',
  capability: 'ui-kit-shadcn',
  docs: [MCP_DOC_PATH],
  entry: 'dist/index.js',
  name: 'shadcn',
  packageName: 'shadcn',
  serverArgs: ['mcp'],
  version: '4.23.0'
}

// Two shared pins as the catalog holds them, and the capability and the
// command the updater writes for one, written out.
const CONTEXT7_PIN = {
  entry: 'dist/index.js',
  name: 'context7',
  package: '@upstash/context7-mcp',
  version: '4.7.3'
}
const LOTTIE_PIN = {
  entry: 'dist/index.mjs',
  name: 'lottiefiles-creator',
  package: '@lottiefiles/creator-mcp',
  version: '0.2.3'
}
const SHARED_CAPABILITY = 'shared'

const directOf = ({ entry, packageName }) =>
  `node_modules/${packageName}/${entry}`

const sharedServerOf = ({ pin }) => ({
  capability: SHARED_CAPABILITY,
  command: `node ${directOf({ entry: pin.entry, packageName: pin.package })}`,
  name: pin.name,
  packageName: pin.package,
  version: pin.version
})

const entryOf = ({
  area,
  args,
  capability,
  command = 'node',
  docs,
  entry,
  name,
  packageName,
  serverArgs,
  version
}) => ({
  area,
  args: args ?? [LAUNCHER, name],
  capability,
  command,
  docs,
  entry,
  name,
  package: packageName,
  ...(serverArgs === undefined ? {} : { serverArgs }),
  version
})

const commandOf = ({ name }) => `node ${LAUNCHER} ${name}`

const launched = ({ name }) => ({
  args: [LAUNCHER, name],
  command: 'node'
})

// What expo-mcp needs after its name in .mcp.json: it exits 1 without a
// dev server URL, which .mcp.json expands when the client starts it.
const EXPO_DEV_SERVER = [
  '--dev-server-url',
  '${EXPO_DEV_SERVER_URL:-http://localhost:8081}'
]

// The row the updater writes for a server: a catalog server's pin and
// command, or the `command` a .mcp.json server runs, with an old latest.
const rowOf = ({ server }) => ({
  capability: server.capability,
  checked: server.packageName === null ? null : OLD_DATE,
  command: server.command ?? commandOf(server),
  latest: server.packageName === null ? null : OLD_VERSION,
  name: server.name,
  packageName: server.packageName,
  published: server.packageName === null ? null : OLD_DATE,
  version: server.version ?? null
})

const docOf = ({ eol = '\n', rows }) =>
  ['# MCP servers', '', ...renderBlock({ rows }), ''].join(eol)

// `catalogText` and `configText` replace the file built from the entries:
// `null` leaves the catalog out, a string is written as it is. `shared` is
// the catalog's shared list, written as it is.
const treeOf = ({
  catalog,
  catalogText,
  config,
  configText,
  doc,
  shared
}) => {
  const catalogFile =
    catalogText === undefined
      ? JSON.stringify({
          servers: catalog.map(entryOf),
          ...(shared === undefined ? {} : { shared })
        })
      : catalogText
  const configFile =
    configText ?? (config ? JSON.stringify(config) : undefined)
  return {
    ...(catalogFile === null ? {} : { [MCP_CATALOG_PATH]: catalogFile }),
    [MCP_DOC_PATH]: doc,
    ...(configFile === undefined ? {} : { [MCP_CONFIG_PATH]: configFile })
  }
}

const walk = ({
  catalog = [EXPO, NEXT],
  catalogText,
  config,
  configText,
  doc,
  shared
}) =>
  withScratchTree({
    files: treeOf({
      catalog,
      catalogText,
      config,
      configText,
      doc:
        doc ??
        docOf({ rows: [EXPO, NEXT].map((server) => rowOf({ server })) }),
      shared
    }),
    prefix: 'mcp-docs-verify-',
    use: ({ root }) => collectContext({ root })
  })

const runGate = ({
  catalog = [EXPO, NEXT],
  doc = docOf({ rows: [EXPO, NEXT].map((server) => rowOf({ server })) })
}) =>
  withScratchTree({
    files: treeOf({ catalog, doc }),
    prefix: 'mcp-docs-verify-run-',
    use: ({ root }) =>
      spawnSync(process.execPath, [GATE, '--root', root], {
        encoding: 'utf8'
      })
  })

const handEdited = ({ edit }) =>
  edit({
    doc: docOf({ rows: [EXPO, NEXT].map((server) => rowOf({ server })) })
  })

const ACME_CONFIG = {
  mcpServers: {
    acme: { args: ['-y', 'acme-mcp@latest'], command: 'npx' },
    local: { args: ['tools/server.js'], command: 'node' }
  }
}

const NOT_EXACT =
  'which is not an exact version: a catalog version is one release, such ' +
  'as 1\\.2\\.3, never a range, `latest` or a tag'

export const cases = [
  {
    context: () => walk({}),
    expected: 0,
    name: 'a block the updater wrote passes, whatever versions it holds'
  },
  {
    context: () =>
      walk({
        doc: docOf({
          eol: '\r\n',
          rows: [EXPO, NEXT].map((server) => rowOf({ server }))
        })
      }),
    expected: 0,
    name: 'a block checked out with CRLF line endings passes'
  },
  {
    context: () =>
      walk({
        config: ACME_CONFIG,
        doc: docOf({
          rows: [
            {
              capability: PROJECT_CAPABILITY,
              command: 'npx -y acme-mcp@latest',
              name: 'acme',
              packageName: 'acme-mcp'
            },
            EXPO,
            {
              capability: PROJECT_CAPABILITY,
              command: 'node tools/server.js',
              name: 'local',
              packageName: null
            },
            NEXT
          ].map((server) => rowOf({ server }))
        })
      }),
    expected: 0,
    name: 'a .mcp.json server the block lists passes, on npm or not'
  },
  {
    context: () =>
      walk({
        config: {
          mcpServers: {
            expo: launched({ name: 'expo' }),
            'next-devtools': launched({ name: 'next-devtools' })
          }
        }
      }),
    expected: 0,
    name: 'a .mcp.json catalog server that runs the launcher passes'
  },
  {
    context: () =>
      walk({
        config: {
          mcpServers: {
            expo: { args: ['-y', 'expo-mcp'], command: 'npx' },
            'next-devtools': launched({ name: 'expo' })
          }
        },
        doc: docOf({
          rows: [
            { ...EXPO, command: 'npx -y expo-mcp' },
            {
              ...NEXT,
              command: commandOf({ name: 'expo' }),
              packageName: 'expo-mcp',
              version: null
            }
          ].map((server) => rowOf({ server }))
        })
      }),
    expected: 2,
    name: 'a .mcp.json catalog server that does not run the launcher is refused',
    patterns: [
      /^\.mcp\.json: expo runs npx -y expo-mcp; a catalog server runs `node scripts\/mcp\/launch\.mjs expo`, which starts it by its area \(decision 61\)$/u,
      /^\.mcp\.json: next-devtools runs node scripts\/mcp\/launch\.mjs expo; a catalog server runs `node scripts\/mcp\/launch\.mjs next-devtools`, which starts it by its area \(decision 61\)$/u
    ]
  },
  {
    context: () =>
      walk({
        config: {
          mcpServers: {
            expo: {
              args: [LAUNCHER, 'expo', ...EXPO_DEV_SERVER],
              command: 'node'
            },
            'next-devtools': launched({ name: 'next-devtools' })
          }
        },
        doc: docOf({
          rows: [
            {
              ...EXPO,
              command: [commandOf(EXPO), ...EXPO_DEV_SERVER].join(' ')
            },
            NEXT
          ].map((server) => rowOf({ server }))
        })
      }),
    expected: 0,
    name: 'a .mcp.json catalog server that passes its own args after the name passes'
  },
  {
    context: () =>
      walk({
        config: {
          mcpServers: {
            bare: { args: [LAUNCHER], command: 'node' },
            docs: launched({ name: 'gone' }),
            extra: { args: [LAUNCHER, 'expo', 42], command: 'node' }
          }
        },
        doc: docOf({
          rows: [
            {
              capability: PROJECT_CAPABILITY,
              command: `node ${LAUNCHER}`,
              name: 'bare',
              packageName: null
            },
            {
              capability: PROJECT_CAPABILITY,
              command: commandOf({ name: 'gone' }),
              name: 'docs',
              packageName: null
            },
            EXPO,
            {
              capability: PROJECT_CAPABILITY,
              command: `${commandOf({ name: 'expo' })} 42`,
              name: 'extra',
              packageName: 'expo-mcp'
            },
            NEXT
          ].map((server) => rowOf({ server }))
        })
      }),
    expected: 3,
    name: 'a .mcp.json launcher entry that names no catalog server is refused',
    patterns: [
      /^\.mcp\.json: bare runs node scripts\/mcp\/launch\.mjs; the launcher takes the name of one catalog server first, and it has none$/u,
      /^\.mcp\.json: docs runs node scripts\/mcp\/launch\.mjs gone; the launcher takes the name of one catalog server first, and gone is none$/u,
      /^\.mcp\.json: extra runs node scripts\/mcp\/launch\.mjs expo 42; every argument after the server's name is a string the launcher passes on to the server$/u
    ]
  },
  {
    context: () => walk({ catalog: [EXPO, METRO, NEXT] }),
    expected: 1,
    name: 'a catalog server missing from the block fails',
    patterns: [
      /metro is in the catalog but not in the block — run `pnpm mcp:docs`/u
    ]
  },
  {
    context: () => walk({ catalog: [EXPO] }),
    expected: 1,
    name: 'a block server the catalog no longer has fails',
    patterns: [
      /next-devtools is in the block but neither in the catalog nor in \.mcp\.json/u
    ]
  },
  {
    context: () => walk({ config: ACME_CONFIG }),
    expected: 2,
    name: 'a .mcp.json server missing from the block fails',
    patterns: [/acme is in \.mcp\.json but not in the block/u]
  },
  {
    context: () =>
      walk({
        catalog: [{ ...EXPO, packageName: '@expo/mcp' }, NEXT]
      }),
    expected: 1,
    name: 'a package that differs from the catalog fails',
    patterns: [
      /expo: the block names the package expo-mcp, the catalog and \.mcp\.json name @expo\/mcp/u
    ]
  },
  {
    context: () =>
      walk({ catalog: [{ ...EXPO, version: '0.2.5' }, NEXT] }),
    expected: 1,
    name: 'a block whose pinned version differs from the catalog fails',
    patterns: [
      /expo: the block names the pinned version 0\.2\.4, the catalog and \.mcp\.json name 0\.2\.5 — run `pnpm mcp:docs`/u
    ]
  },
  {
    context: () =>
      walk({
        doc: docOf({
          rows: [{ ...EXPO, command: `node ${directOf(EXPO)}` }, NEXT].map(
            (server) => rowOf({ server })
          )
        })
      }),
    expected: 1,
    name: 'a block whose command differs from the catalog fails',
    patterns: [
      /expo: the block names the command node node_modules\/expo-mcp\/bin\/expo-mcp\.mjs, the catalog and \.mcp\.json name node scripts\/mcp\/launch\.mjs expo — run `pnpm mcp:docs`/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [{ ...EXPO, capability: 'mobile-rn' }, NEXT]
      }),
    expected: 1,
    name: 'a capability that differs from the catalog fails',
    patterns: [
      /expo: the block names the capability mobile-expo, the catalog and \.mcp\.json name mobile-rn/u
    ]
  },
  {
    context: () =>
      walk({
        doc: handEdited({
          edit: ({ doc }) => doc.replace(`| ${OLD_VERSION} `, '| 9.9.9 ')
        })
      }),
    expected: 1,
    name: 'a version edited by hand fails',
    patterns: [
      /the generated block of docs\/mcp\.md was edited by hand: its lines do not match the digest .*run `pnpm mcp:docs`/u
    ]
  },
  {
    context: () =>
      walk({
        doc: handEdited({
          edit: ({ doc }) =>
            doc.replace(
              '\n| Server',
              '\nNote: expo is flaky on Windows.\n| Server'
            )
        })
      }),
    expected: 1,
    name: 'a line added by hand inside the block fails',
    patterns: [/was edited by hand/u]
  },
  {
    context: () =>
      walk({
        doc: [
          '# MCP servers',
          '',
          BLOCK_START,
          '<!-- mcp-docs:end -->'
        ].join('\n')
      }),
    expected: 1,
    name: 'a block the updater never wrote fails',
    patterns: [/has no digest: `pnpm mcp:docs` never wrote it/u]
  },
  {
    context: () => walk({ doc: '# MCP servers\n\nNo block here.\n' }),
    expected: 1,
    name: 'a doc without the generated block fails',
    patterns: [/docs\/mcp\.md has no "<!-- mcp-docs:start/u]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, args: ['-y', 'expo-mcp'], command: 'npx' },
          NEXT
        ]
      }),
    expected: 1,
    name: 'a catalog entry that runs npx is refused',
    patterns: [
      /expo runs npx -y expo-mcp; a catalog command never goes through npx: it is `node scripts\/mcp\/launch\.mjs expo`, which runs node_modules\/expo-mcp\/bin\/expo-mcp\.mjs \(decision 61\)$/u
    ]
  },
  {
    context: () =>
      walk({ catalog: [{ ...EXPO, version: undefined }, NEXT] }),
    expected: 1,
    name: 'a catalog entry with no version is refused',
    patterns: [/mcp-servers\.json: expo has no version$/u]
  },
  {
    context: () => walk({ catalog: [{ ...EXPO, area: undefined }, NEXT] }),
    expected: 1,
    name: 'a catalog entry with no area is refused',
    patterns: [/mcp-servers\.json: expo has no area$/u]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, area: 'desktop' },
          { ...NEXT, area: 'Web' }
        ]
      }),
    expected: 2,
    name: 'a catalog area other than web or mobile is refused',
    patterns: [
      /mcp-servers\.json: expo names the area desktop, which is not one of web, mobile$/u,
      /mcp-servers\.json: next-devtools names the area Web, which is not one of web, mobile$/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, version: '^0.2.4' },
          { ...METRO, version: 'latest' },
          { ...NEXT, version: 'next' }
        ],
        doc: docOf({
          rows: [EXPO, METRO, NEXT].map((server) => rowOf({ server }))
        })
      }),
    expected: 3,
    name: 'a catalog version that is a range, latest or a tag is refused',
    patterns: [
      new RegExp(`expo pins \\^0\\.2\\.4, ${NOT_EXACT}`, 'u'),
      new RegExp(`metro pins latest, ${NOT_EXACT}`, 'u'),
      new RegExp(`next-devtools pins next, ${NOT_EXACT}`, 'u')
    ]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, args: [directOf(EXPO)] },
          { ...NEXT, args: [LAUNCHER, 'expo'] }
        ]
      }),
    expected: 2,
    name: 'a catalog entry whose args do not run the launcher with its own name is refused',
    patterns: [
      /expo runs node node_modules\/expo-mcp\/bin\/expo-mcp\.mjs; a catalog command is `node scripts\/mcp\/launch\.mjs expo`: the launcher reads its entry and its server args from the catalog \(decision 61\)$/u,
      /next-devtools runs node scripts\/mcp\/launch\.mjs expo; a catalog command is `node scripts\/mcp\/launch\.mjs next-devtools`: the launcher reads its entry and its server args from the catalog \(decision 61\)$/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [{ ...EXPO, entry: '../other/index.js' }, NEXT]
      }),
    expected: 1,
    name: 'a catalog entry whose entry leaves its package is refused',
    patterns: [
      /expo names the entry \.\.\/other\/index\.js, which is not a relative path inside its package/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, entry: 'dist' },
          { ...NEXT, entry: 'bin/server' }
        ]
      }),
    expected: 2,
    name: 'a catalog entry whose entry is not a .js, .mjs or .cjs file is refused',
    patterns: [
      /mcp-servers\.json: expo names the entry dist, which is not a \.js, \.mjs or \.cjs file: the launcher imports a file, never a directory$/u,
      /mcp-servers\.json: next-devtools names the entry bin\/server, which is not a \.js, \.mjs or \.cjs file: the launcher imports a file, never a directory$/u
    ]
  },
  {
    context: () => walk({ catalog: [{ ...EXPO, command: 'pnpm' }, NEXT] }),
    expected: 1,
    name: 'a catalog npm server whose command is not node is refused',
    patterns: [
      /expo runs pnpm scripts\/mcp\/launch\.mjs expo; the command of an npm server is `node` \(decision 61\)/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [EXPO, NEXT, SHADCN],
        doc: docOf({
          rows: [EXPO, NEXT, SHADCN].map((server) => rowOf({ server }))
        })
      }),
    expected: 0,
    name: 'a catalog entry with its own server args passes'
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, serverArgs: 'mcp' },
          { ...NEXT, serverArgs: ['--stdio', ''] }
        ]
      }),
    expected: 2,
    name: 'a catalog entry whose server args are not a list of words is refused',
    patterns: [
      /mcp-servers\.json: expo has serverArgs that are not a list of non-empty strings$/u,
      /mcp-servers\.json: next-devtools has serverArgs that are not a list of non-empty strings$/u
    ]
  },
  {
    context: () =>
      walk({
        catalog: [{ ...EXPO, docs: ['docs/gone.md'] }, NEXT]
      }),
    expected: 1,
    name: 'a catalog doc that does not exist is refused',
    patterns: [/expo names the doc docs\/gone\.md, which does not exist/u]
  },
  {
    context: () => walk({ catalogText: null }),
    expected: 1,
    name: 'a missing catalog is refused',
    patterns: [/^\.agents\/contracts\/mcp-servers\.json is missing$/u]
  },
  {
    context: () => walk({ catalogText: '{ "servers": [' }),
    expected: 1,
    name: 'a catalog that is not JSON is refused',
    patterns: [
      /^\.agents\/contracts\/mcp-servers\.json is not valid JSON: /u
    ]
  },
  {
    context: () => walk({ catalogText: '{ "servers": {} }' }),
    expected: 1,
    name: 'a catalog with no servers array is refused',
    patterns: [/mcp-servers\.json has no "servers" array$/u]
  },
  {
    context: () =>
      walk({
        catalogText: JSON.stringify({ servers: ['expo', entryOf(NEXT)] })
      }),
    expected: 1,
    name: 'a catalog entry that is not an object is refused',
    patterns: [/mcp-servers\.json: entry 0 is not an object$/u]
  },
  {
    context: () =>
      walk({
        catalog: [
          { ...EXPO, capability: undefined, entry: undefined },
          NEXT
        ]
      }),
    expected: 1,
    name: 'a catalog entry without its fields is refused',
    patterns: [/mcp-servers\.json: expo has no capability, entry$/u]
  },
  {
    context: () =>
      walk({
        catalog: [{ ...EXPO, packageName: 'Expo MCP' }, NEXT]
      }),
    expected: 1,
    name: 'a catalog package that is not an npm name is refused',
    patterns: [/expo names Expo MCP, which is not an npm package name$/u]
  },
  {
    context: () => walk({ catalog: [{ ...EXPO, docs: undefined }, NEXT] }),
    expected: 1,
    name: 'a catalog entry with no docs list is refused',
    patterns: [/expo has no docs list \(an empty list is allowed\)$/u]
  },
  {
    context: () => walk({ catalog: [EXPO, EXPO, NEXT] }),
    expected: 1,
    name: 'a server listed twice in the catalog is refused',
    patterns: [/mcp-servers\.json: expo is listed more than once$/u]
  },
  {
    context: () => walk({ configText: '{ "mcpServers": {' }),
    expected: 1,
    name: 'a .mcp.json that is not JSON is refused',
    patterns: [/^\.mcp\.json is not valid JSON: /u]
  },
  {
    context: () => walk({ configText: '{ "servers": {} }' }),
    expected: 1,
    name: 'a .mcp.json with no mcpServers object is refused',
    patterns: [/^\.mcp\.json has no "mcpServers" object$/u]
  },
  {
    context: () =>
      walk({
        doc: docOf({
          rows: [
            ...[EXPO, NEXT].map((server) => rowOf({ server })),
            ...[CONTEXT7_PIN, LOTTIE_PIN]
              .map((pin) => sharedServerOf({ pin }))
              .map((server) => rowOf({ server }))
          ]
        }),
        shared: [CONTEXT7_PIN, LOTTIE_PIN]
      }),
    expected: 0,
    name: 'a shared pin the block lists passes'
  },
  {
    context: () => walk({ shared: { context7: CONTEXT7_PIN } }),
    expected: 1,
    name: 'a shared list that is not an array is refused',
    patterns: [/mcp-servers\.json: "shared" is not a list$/u]
  },
  {
    context: () =>
      walk({
        shared: [
          'context7',
          { name: LOTTIE_PIN.name, package: LOTTIE_PIN.package }
        ]
      }),
    expected: 2,
    name: 'a shared entry that is not an object, or that lacks a field, is refused',
    patterns: [
      /mcp-servers\.json: shared entry 0 is not an object$/u,
      /mcp-servers\.json: the shared pin lottiefiles-creator has no version, entry$/u
    ]
  },
  {
    context: () =>
      walk({
        shared: [
          {
            ...CONTEXT7_PIN,
            url: 'http://127.0.0.1:3710/servers/context7/mcp'
          },
          { ...LOTTIE_PIN, port: 3710 }
        ]
      }),
    expected: 2,
    name: 'a shared pin with a field beyond name, package, version and entry is refused',
    patterns: [
      /the shared pin context7 has the field url; .*ATL_MCP_SHARED_ORIGIN/u,
      /the shared pin lottiefiles-creator has the field port; .*ATL_MCP_SHARED_ORIGIN/u
    ]
  },
  {
    context: () =>
      walk({
        shared: [
          { ...CONTEXT7_PIN, name: 'Context 7' },
          { ...LOTTIE_PIN, package: 'Not A Name' },
          { ...CONTEXT7_PIN, version: '^4.7.3' },
          { ...CONTEXT7_PIN, entry: '../other/index.js', name: 'docs-a' },
          { ...CONTEXT7_PIN, entry: 'dist', name: 'docs-b' }
        ]
      }),
    expected: 5,
    name: 'a shared pin whose name, package, version or entry is malformed is refused',
    patterns: [
      /the shared pin Context 7 names itself Context 7, which is not lower-case words joined by hyphens$/u,
      /the shared pin lottiefiles-creator names Not A Name, which is not an npm package name$/u,
      /the shared pin context7 pins \^4\.7\.3, which is not an exact version/u,
      /the shared pin docs-a names the entry \.\.\/other\/index\.js, which is not a relative path inside its package$/u,
      /the shared pin docs-b names the entry dist, which is not a \.js, \.mjs or \.cjs file/u
    ]
  },
  {
    context: () =>
      walk({
        shared: [
          { ...CONTEXT7_PIN, name: 'expo' },
          { ...LOTTIE_PIN, package: 'next-devtools-mcp' },
          CONTEXT7_PIN,
          CONTEXT7_PIN,
          { ...CONTEXT7_PIN, name: 'docs-c' }
        ]
      }),
    expected: 4,
    name: "a shared pin named like a catalog server, pinning a catalog server's package or listed twice is refused",
    patterns: [
      /the shared pin expo is also a catalog server/u,
      /the shared pin lottiefiles-creator pins next-devtools-mcp, which the catalog server next-devtools already pins/u,
      /the shared pin context7 is listed more than once$/u,
      /the shared pin docs-c pins @upstash\/context7-mcp, which the shared pin context7 already pins$/u
    ]
  },
  {
    context: () =>
      walk({
        config: {
          mcpServers: {
            context7: {
              type: 'http',
              url: 'http://127.0.0.1:3710/servers/context7/mcp'
            }
          }
        },
        doc: docOf({
          rows: [
            ...[EXPO, NEXT].map((server) => rowOf({ server })),
            rowOf({ server: sharedServerOf({ pin: CONTEXT7_PIN }) })
          ]
        }),
        shared: [CONTEXT7_PIN]
      }),
    expected: 1,
    name: 'a .mcp.json server named like a shared pin is refused',
    patterns: [
      /^\.mcp\.json: context7 is the name of a shared pin of \.agents\/contracts\/mcp-servers\.json; .*overrides the user-level one/u
    ]
  },
  {
    context: () => walk({ shared: [CONTEXT7_PIN] }),
    expected: 1,
    name: 'a shared pin missing from the block fails',
    patterns: [
      /^context7 is in the catalog but not in the block — run `pnpm mcp:docs`$/u
    ]
  },
  {
    context: () =>
      walk({
        doc: docOf({
          rows: [
            ...[EXPO, NEXT].map((server) => rowOf({ server })),
            rowOf({
              server: sharedServerOf({
                pin: { ...CONTEXT7_PIN, version: '4.7.2' }
              })
            })
          ]
        }),
        shared: [CONTEXT7_PIN]
      }),
    expected: 1,
    name: 'a shared pin whose row differs from the catalog fails',
    patterns: [
      /^context7: the block names the pinned version 4\.7\.2, the catalog and \.mcp\.json name 4\.7\.3/u
    ]
  }
]

const detailsOf = ({ findings }) =>
  findings.map((finding) => finding.detail ?? finding).join('\n')

// The tests register only while this file is the entry point, as under
// `node --test`, so another script can import cases without running them.
const register = import.meta.main ? test : () => undefined

cases.forEach(({ context, expected, name, patterns = [] }) =>
  register(name, () => {
    const details = detailsOf({ findings: gate.run(context()) })
    assert.equal(
      details === '' ? 0 : details.split('\n').length,
      expected,
      details
    )
    patterns.forEach((pattern) =>
      assert.ok(
        details.split('\n').some((line) => pattern.test(line)),
        `${pattern} matches no finding:\n${details}`
      )
    )
  })
)

register(
  'the gate exits 1 and names the server the block is missing',
  () => {
    const result = runGate({ catalog: [EXPO, METRO, NEXT] })
    assert.equal(result.status, FAILED, result.stderr)
    assert.match(result.stderr, /verify-mcp-docs: 1 problem/u)
    assert.match(
      result.stderr,
      /metro is in the catalog but not in the block/u
    )
  }
)

register(
  'the gate exits 0 over a block the updater wrote and states what it judged',
  () => {
    const result = runGate({
      doc: docOf({ rows: [EXPO, NEXT].map((server) => rowOf({ server })) })
    })
    assert.equal(result.status, PASSED, result.stderr)
    assert.match(
      result.stdout,
      /verify-mcp-docs: PASS — 2 server\(s\) of the catalog and \.mcp\.json against 2 row\(s\) of the generated block/u
    )
  }
)

register('the gate makes no network request', () => {
  const realFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = () => {
    calls.push('fetch')
    throw new Error('the gate reached fetch')
  }
  try {
    cases.forEach(({ context }) => gate.run(context()))
  } finally {
    globalThis.fetch = realFetch
  }
  assert.deepEqual(calls, [])
})

register('every case fails against a blinded gate', () => {
  const red = cases.filter(({ expected }) => expected > 0)
  const failures = runCases({ cases: red, gate: blindGate({ gate }) })
  assert.equal(failures.length, red.length)
})
