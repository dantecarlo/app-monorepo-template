import { EMPTY_TEXT } from '@app/core'

import {
  CLOSING_STATEMENT,
  FILE_LIST_SEPARATOR,
  FORCED_STANDARD_STRINGS,
  KEEP_GROUP_ONE,
  LEADING_BEGIN_PATTERN,
  LINE_BREAK,
  MIGRATION_FILE_PATTERN,
  MIGRATION_TAG_STEM,
  migrationsPreludeBlock,
  migrationsPreludeBody,
  OPENING_STATEMENT,
  PGTAP_FILE_REFUSAL,
  PRELUDE_TAG_STEM,
  PSQL_META_COMMAND,
  RESET_ALL,
  sharedVersionRefusal,
  sqlTextArray,
  STANDARD_STRINGS_MENTION,
  STATEMENT_END,
  TAG_COUNTER_SEPARATOR,
  TRAILING_COMMIT_PATTERN,
  TRANSACTION_CONTROL,
  transactionControlRefusal,
  UNICODE_IDENTIFIER
} from '#src/pgTapBundle.constant'
import type {
  IBranchMigration,
  IBranchMigrationsParams,
  IBundlePgTapFilesParams
} from '#src/pgTapBundle.type'
import { toPgTapCode } from '#src/pgTapCode.helper'
import { SQL_DOLLAR, SQL_QUOTE } from '#src/sqlCode.constant'
import type { ISqlFile } from '#src/sqlFile.type'
import { testDbMessage } from '#src/testDbMessage.constant'

const withoutWrapper = ({ sql }: { sql: string }): string =>
  LEADING_BEGIN_PATTERN.test(sql) && TRAILING_COMMIT_PATTERN.test(sql)
    ? sql
        .replace(LEADING_BEGIN_PATTERN, KEEP_GROUP_ONE)
        .replace(TRAILING_COMMIT_PATTERN, KEEP_GROUP_ONE)
    : sql

// `$<stem>$`, or `$<stem>_<n>$` with the smallest n, that `fits` accepts.
const toDollarTag = ({
  attempt = 0,
  fits,
  stem
}: {
  attempt?: number
  fits: ({ tag }: { tag: string }) => boolean
  stem: string
}): string => {
  const suffix =
    attempt === 0 ? EMPTY_TEXT : `${TAG_COUNTER_SEPARATOR}${attempt}`
  const tag = `${SQL_DOLLAR}${stem}${suffix}${SQL_DOLLAR}`
  return fits({ tag })
    ? tag
    : toDollarTag({ attempt: attempt + 1, fits, stem })
}

// Postgres ends a dollar-quoted text at the first `tag` after the opening one, so a text
// quoted with `tag` holds none, and none starts where its end meets the closing tag.
const closesAfter = ({
  tag,
  text
}: {
  tag: string
  text: string
}): boolean => `${text}${tag}`.indexOf(tag) === text.length

const toSqlLiteral = ({ text }: { text: string }): string =>
  `${SQL_QUOTE}${text.replaceAll(SQL_QUOTE, SQL_QUOTE + SQL_QUOTE)}${SQL_QUOTE}`

// Throws, naming the files, when two migrations share a version: the ledger records one.
const assertUniqueVersions = ({
  branch
}: {
  branch: IBranchMigration[]
}): void => {
  const sharing = branch
    .map(({ version }) =>
      branch.filter((migration) => migration.version === version)
    )
    .find((migrations) => migrations.length > 1)
  if (sharing) {
    throw new Error(
      testDbMessage.ranNothing({
        reason: sharedVersionRefusal({ version: sharing[0]?.version }),
        subject: sharing.map(({ file }) => file).join(FILE_LIST_SEPARATOR)
      })
    )
  }
}

/**
 * The checkout's migrations as the Supabase CLI applies them: in name order, the files
 * named `<version>_<name>.sql` only, each with the version and the name the ledger
 * records, and each without the `begin` and `commit` that wrap a whole file. A `commit`
 * left inside one stays, for Postgres to refuse. It throws, naming them, when two files
 * share a version.
 */
export const toBranchMigrations = ({
  migrations
}: IBranchMigrationsParams): IBranchMigration[] => {
  const branch = [...migrations]
    .sort((left, right) =>
      left.name < right.name ? -1 : Number(left.name > right.name)
    )
    .flatMap(({ name: file, sql }) => {
      const groups = MIGRATION_FILE_PATTERN.exec(file)?.groups
      return groups
        ? [
            {
              file,
              name: groups.name,
              sql: withoutWrapper({ sql }),
              version: groups.version
            }
          ]
        : []
    })
  assertUniqueVersions({ branch })
  return branch
}

/**
 * The `do` block that applies, inside the transaction it runs in, every migration of the
 * checkout whose version the database's ledger lacks, in name order, each through a
 * PL/pgSQL `execute`, where Postgres refuses a statement that would end the transaction.
 * It raises before applying any when the ledger holds a file's version under another
 * name or under none, raises naming the first migration that fails, notes the versions the ledger holds
 * that the checkout has no file for, and applies every migration when there is no ledger.
 * Each text is dollar-quoted with a tag no migration holds, so none can end its quote or
 * the block.
 */
export const buildBranchMigrationsPrelude = ({
  migrations
}: IBranchMigrationsParams): string => {
  const branch = toBranchMigrations({ migrations })
  const texts = branch.map(({ sql }) => sql)
  const migrationTag = toDollarTag({
    fits: ({ tag }) => texts.every((text) => closesAfter({ tag, text })),
    stem: MIGRATION_TAG_STEM
  })
  const literals = ({
    pick
  }: {
    pick: (migration: IBranchMigration) => string
  }): string =>
    sqlTextArray({
      items: branch.map((migration) =>
        toSqlLiteral({ text: pick(migration) })
      )
    })
  const bodies = sqlTextArray({
    items: texts.map((text) => `${migrationTag}${text}${migrationTag}`)
  })

  const body = migrationsPreludeBody({
    bodies,
    files: literals({ pick: ({ file }) => file }),
    names: literals({ pick: ({ name }) => name }),
    versions: literals({ pick: ({ version }) => version })
  })
  const preludeTag = toDollarTag({
    fits: ({ tag }) => !body.includes(tag),
    stem: PRELUDE_TAG_STEM
  })

  return migrationsPreludeBlock({ body, tag: preludeTag })
}

// The offset just past a pgTAP file's opening `begin;`. It throws, naming the file, when
// the file cannot be split, holds a psql meta-command, could turn
// standard_conforming_strings off, does not open with a plain `begin;`, does not end with
// `rollback;`, or controls its transaction anywhere in between.
const toOpeningEnd = ({ name, sql }: ISqlFile): number => {
  const refuse = ({ reason }: { reason: string }): Error =>
    new Error(testDbMessage.ranNothing({ reason, subject: name }))
  const pgTap = toPgTapCode({ sql })
  if (pgTap === null) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.UNPAIRED })
  }
  const { code, searchable } = pgTap
  if (code.includes(PSQL_META_COMMAND)) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.META_COMMAND })
  }
  if (STANDARD_STRINGS_MENTION.test(searchable)) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.STANDARD_STRINGS })
  }
  if (UNICODE_IDENTIFIER.test(searchable)) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.UNICODE_IDENTIFIER })
  }

  const statements = code
    .split(STATEMENT_END)
    .map((statement) => statement.trim())
  // The text after the last `;`, which a file that ends with `rollback;` leaves blank.
  const trailing = statements.pop()
  const [opening = EMPTY_TEXT, ...rest] = statements
  if (!OPENING_STATEMENT.test(opening)) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.NO_OPENING_BEGIN })
  }
  const closing = rest.pop() ?? EMPTY_TEXT
  if (trailing !== EMPTY_TEXT || !CLOSING_STATEMENT.test(closing)) {
    throw refuse({ reason: PGTAP_FILE_REFUSAL.NO_CLOSING_ROLLBACK })
  }
  rest.forEach((statement) => {
    if (RESET_ALL.test(statement))
      throw refuse({ reason: PGTAP_FILE_REFUSAL.STANDARD_STRINGS })
    const control = TRANSACTION_CONTROL.find(({ pattern }) =>
      pattern.test(statement)
    )
    if (control) {
      throw refuse({
        reason: transactionControlRefusal({ control: control.name })
      })
    }
  })
  return code.indexOf(STATEMENT_END) + 1
}

/**
 * Every pgTAP file with `set local standard_conforming_strings = on;` and the block of
 * `buildBranchMigrationsPrelude` right after its opening `begin;`, so the file's
 * `rollback;` takes the migrations with it. Read as Postgres splits it (`toPgTapCode`), a
 * file must open with a plain `begin;`, end with `rollback;`, hold no other statement
 * that controls the transaction (a savepoint excepted), no psql meta-command, and nothing
 * that could turn standard_conforming_strings off; it throws, naming the file, otherwise.
 */
export const bundlePgTapFiles = ({
  migrations,
  tests
}: IBundlePgTapFilesParams): ISqlFile[] => {
  const prelude = buildBranchMigrationsPrelude({ migrations })

  return tests.map(({ name, sql }) => {
    const openingEnd = toOpeningEnd({ name, sql })
    return {
      name,
      sql: `${sql.slice(0, openingEnd)}${LINE_BREAK}${LINE_BREAK}${FORCED_STANDARD_STRINGS}${LINE_BREAK}${LINE_BREAK}${prelude}${sql.slice(openingEnd)}`
    }
  })
}
