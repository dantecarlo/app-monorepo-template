import {
  CLOSING_STATEMENT,
  FILE_LIST_SEPARATOR,
  FORCED_STANDARD_STRINGS,
  KEEP_GROUP_ONE,
  LEADING_BEGIN_PATTERN,
  LINE_BREAK,
  MIGRATION_FILE_PATTERN,
  MIGRATION_LEDGER,
  MIGRATION_TAG_STEM,
  OPENING_STATEMENT,
  PRELUDE_TAG_STEM,
  PSQL_META_COMMAND,
  RESET_ALL,
  SQL_LIST_SEPARATOR,
  STANDARD_STRINGS_MENTION,
  STATEMENT_END,
  TAG_COUNTER_SEPARATOR,
  TRAILING_COMMIT_PATTERN,
  TRANSACTION_CONTROL,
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
  const suffix = attempt === 0 ? '' : `${TAG_COUNTER_SEPARATOR}${attempt}`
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

const toSqlTextArray = ({ items }: { items: string[] }): string =>
  `array[${items.join(SQL_LIST_SEPARATOR)}]::text[]`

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
      `test:db ran nothing: ${sharing.map(({ file }) => file).join(FILE_LIST_SEPARATOR)} share version ${sharing[0]?.version}`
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
    toSqlTextArray({
      items: branch.map((migration) =>
        toSqlLiteral({ text: pick(migration) })
      )
    })
  const bodies = toSqlTextArray({
    items: texts.map((text) => `${migrationTag}${text}${migrationTag}`)
  })

  const body = `
declare
  migration_files constant text[] := ${literals({ pick: ({ file }) => file })};
  migration_versions constant text[] := ${literals({ pick: ({ version }) => version })};
  migration_names constant text[] := ${literals({ pick: ({ name }) => name })};
  migration_bodies constant text[] := ${bodies};
  has_ledger constant boolean := to_regclass('${MIGRATION_LEDGER}') is not null;
  conflicts text;
  database_only text;
begin
  if has_ledger then
    select string_agg(format('%s: the database holds version %s as %L', checkout.file_name, checkout.migration_version, ledger.name), '; ' order by checkout.file_name)
      into conflicts
      from unnest(migration_files, migration_versions, migration_names) as checkout(file_name, migration_version, migration_name)
      join ${MIGRATION_LEDGER} as ledger on ledger.version = checkout.migration_version
      where ledger.name is distinct from checkout.migration_name;
    if conflicts is not null then
      raise exception 'test:db applied no migration: %', conflicts;
    end if;
    select string_agg(ledger.version || '_' || coalesce(ledger.name, ''), ', ' order by ledger.version)
      into database_only
      from ${MIGRATION_LEDGER} as ledger
      where not ledger.version = any(migration_versions);
    if database_only is not null then
      raise notice 'test:db: the database holds migrations this checkout has no file for: %', database_only;
    end if;
  end if;
  for migration_index in 1 .. coalesce(array_length(migration_files, 1), 0) loop
    if has_ledger then
      if exists (select from ${MIGRATION_LEDGER} as ledger where ledger.version = migration_versions[migration_index]) then
        continue;
      end if;
    end if;
    raise notice 'test:db: applying % inside the rolled-back transaction', migration_files[migration_index];
    begin
      execute migration_bodies[migration_index];
    exception when others then
      raise exception 'migration % failed inside the rolled-back transaction: %', migration_files[migration_index], sqlerrm using errcode = sqlstate;
    end;
  end loop;
end
`
  const preludeTag = toDollarTag({
    fits: ({ tag }) => !body.includes(tag),
    stem: PRELUDE_TAG_STEM
  })

  return `-- test:db: the checkout's migrations that this database's ledger lacks, applied inside
-- this file's transaction and rolled back with it (packages/supabase/docs/database.md).
do ${preludeTag}${body}${preludeTag};`
}

// The offset just past a pgTAP file's opening `begin;`. It throws, naming the file, when
// the file cannot be split, holds a psql meta-command, could turn
// standard_conforming_strings off, does not open with a plain `begin;`, does not end with
// `rollback;`, or controls its transaction anywhere in between.
const toOpeningEnd = ({ name, sql }: ISqlFile): number => {
  const refuse = ({ reason }: { reason: string }): Error =>
    new Error(`test:db ran nothing: ${name} ${reason}`)
  const standardStrings =
    'names standard_conforming_strings, calls set_config or runs reset all, which could undo the standard_conforming_strings = on that test:db sets to read it'
  const pgTap = toPgTapCode({ sql })
  if (pgTap === null) {
    throw refuse({
      reason:
        'holds a quote, a dollar sign or a comment test:db cannot pair, so it cannot tell its statements apart'
    })
  }
  const { code, searchable } = pgTap
  if (code.includes(PSQL_META_COMMAND)) {
    throw refuse({
      reason:
        'holds a psql meta-command, which can run SQL test:db cannot check'
    })
  }
  if (STANDARD_STRINGS_MENTION.test(searchable)) {
    throw refuse({ reason: standardStrings })
  }
  if (UNICODE_IDENTIFIER.test(searchable)) {
    throw refuse({
      reason:
        'quotes an identifier with U&"...", whose escapes could spell a name test:db refuses'
    })
  }

  const statements = code
    .split(STATEMENT_END)
    .map((statement) => statement.trim())
  // The text after the last `;`, which a file that ends with `rollback;` leaves blank.
  const trailing = statements.pop()
  const [opening = '', ...rest] = statements
  if (!OPENING_STATEMENT.test(opening)) {
    throw refuse({
      reason:
        'does not open with begin;, so the migrations would run outside its transaction'
    })
  }
  const closing = rest.pop() ?? ''
  if (trailing !== '' || !CLOSING_STATEMENT.test(closing)) {
    throw refuse({
      reason:
        'does not end with rollback;, so the migrations it applies would persist'
    })
  }
  rest.forEach((statement) => {
    if (RESET_ALL.test(statement))
      throw refuse({ reason: standardStrings })
    const control = TRANSACTION_CONTROL.find(({ pattern }) =>
      pattern.test(statement)
    )
    if (control) {
      throw refuse({
        reason: `runs ${control.name} inside its transaction, where only its first begin; and its last rollback; may control it`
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
