// A migration file as the Supabase CLI reads it: `<version>_<name>.sql`. The CLI skips
// any other file of the migrations folder, in `db push` as here.
export const MIGRATION_FILE_PATTERN = /^(?<version>\d+)_(?<name>.*)\.sql$/u

// Whitespace and comments only, as they may come before a file's first statement or after
// its last one.
const COMMENTS_ONLY = String.raw`(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*`

// A `begin` before any other statement, after comments only (group 1).
export const LEADING_BEGIN_PATTERN = new RegExp(
  String.raw`^(${COMMENTS_ONLY})begin(?:\s+(?:transaction|work))?\s*;`,
  'i'
)
// A `commit` after every other statement, before comments only (group 1).
export const TRAILING_COMMIT_PATTERN = new RegExp(
  String.raw`\b(?:commit|end)(?:\s+(?:transaction|work))?\s*;(${COMMENTS_ONLY})$`,
  'i'
)
export const KEEP_GROUP_ONE = '$1'

// A pgTAP file's first and last statements, read from its top-level code.
export const OPENING_STATEMENT = /^begin(?:\s+(?:transaction|work))?$/i
export const CLOSING_STATEMENT = /^rollback(?:\s+(?:transaction|work))?$/i
export const STATEMENT_END = ';'
// psql reads a backslash outside quotes as a meta-command (`\i`, `\set`, `\gexec`).
export const PSQL_META_COMMAND = '\\'

// test:db sets this right after a pgTAP file's `begin;`, so the file and the migrations
// read strings as `src/pgTapCode.helper.ts` reads them, whatever the database's default.
export const FORCED_STANDARD_STRINGS =
  'set local standard_conforming_strings = on;'
// What could turn it off again inside the file: naming it, calling `set_config`, or
// `reset all`. A mention inside a comment or a string is not code, and stays allowed.
export const STANDARD_STRINGS_MENTION =
  /standard_conforming_strings|\bset_config\b/i
export const RESET_ALL = /^reset\s+all\b/i
// A `U&"..."` identifier: its `\XXXX` escapes, or the escape character `UESCAPE` sets,
// could spell a refused name the searches above never see, so every one is refused.
export const UNICODE_IDENTIFIER = /\b[Uu]&"/

// The statements that would end, split or reshape the transaction that holds the
// migrations, most specific first. A savepoint, its release and `rollback to` a savepoint
// keep that transaction, so they stay allowed.
export const TRANSACTION_CONTROL = [
  { name: 'commit prepared', pattern: /^commit\s+prepared\b/i },
  { name: 'rollback prepared', pattern: /^rollback\s+prepared\b/i },
  { name: 'prepare transaction', pattern: /^prepare\s+transaction\b/i },
  { name: 'start transaction', pattern: /^start\s+transaction\b/i },
  { name: 'set transaction', pattern: /^set\s+transaction\b/i },
  { name: 'commit', pattern: /^commit\b/i },
  { name: 'end', pattern: /^end\b/i },
  { name: 'abort', pattern: /^abort\b/i },
  { name: 'begin', pattern: /^begin\b/i },
  {
    name: 'rollback',
    pattern: /^rollback\b(?!(?:\s+(?:transaction|work))?\s+to\b)/i
  }
]

// The stems of the dollar-quote tags of the `do` block that applies the branch's
// migrations and of the migration texts inside it. A tag is `$<stem>$`, or
// `$<stem>_<n>$` with the smallest n that no migration text holds, so no text can end
// the quote around it or the block.
export const PRELUDE_TAG_STEM = 'test_db_branch_migrations'
export const MIGRATION_TAG_STEM = 'test_db_migration'
export const TAG_COUNTER_SEPARATOR = '_'

// The table where the Supabase CLI records each migration it applied.
export const MIGRATION_LEDGER = 'supabase_migrations.schema_migrations'

export const SQL_LIST_SEPARATOR = ', '
export const LINE_BREAK = '\n'

// Joins the files two migrations share a version in, in an error message.
export const FILE_LIST_SEPARATOR = ' and '

// The SQL text array of items already quoted as SQL literals.
export const sqlTextArray = ({ items }: { items: string[] }): string =>
  `array[${items.join(SQL_LIST_SEPARATOR)}]::text[]`

// The body of the `do` block that applies the branch's migrations, each list a SQL text
// array of the same length (buildBranchMigrationsPrelude).
export const migrationsPreludeBody = ({
  bodies,
  files,
  names,
  versions
}: {
  bodies: string
  files: string
  names: string
  versions: string
}): string => `
declare
  migration_files constant text[] := ${files};
  migration_versions constant text[] := ${versions};
  migration_names constant text[] := ${names};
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

// The `do` block itself, quoted with a tag its body does not hold.
export const migrationsPreludeBlock = ({
  body,
  tag
}: {
  body: string
  tag: string
}): string => `-- test:db: the checkout's migrations that this database's ledger lacks, applied inside
-- this file's transaction and rolled back with it (packages/supabase/docs/database.md).
do ${tag}${body}${tag};`

// Why test:db refuses a pgTAP file, each read after the file's name.
export const PGTAP_FILE_REFUSAL = {
  META_COMMAND:
    'holds a psql meta-command, which can run SQL test:db cannot check',
  NO_CLOSING_ROLLBACK:
    'does not end with rollback;, so the migrations it applies would persist',
  NO_OPENING_BEGIN:
    'does not open with begin;, so the migrations would run outside its transaction',
  STANDARD_STRINGS:
    'names standard_conforming_strings, calls set_config or runs reset all, which could undo the standard_conforming_strings = on that test:db sets to read it',
  UNICODE_IDENTIFIER:
    'quotes an identifier with U&"...", whose escapes could spell a name test:db refuses',
  UNPAIRED:
    'holds a quote, a dollar sign or a comment test:db cannot pair, so it cannot tell its statements apart'
} as const

// The refusal of a pgTAP file that controls its transaction past its edges.
export const transactionControlRefusal = ({
  control
}: {
  control: string
}): string =>
  `runs ${control} inside its transaction, where only its first begin; and its last rollback; may control it`

// The refusal of migrations that share a version, after the files' names.
export const sharedVersionRefusal = ({
  version
}: {
  version: string | undefined
}): string => `share version ${version}`
