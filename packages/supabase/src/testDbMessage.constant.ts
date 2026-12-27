import {
  ARGUMENT_SEPARATOR,
  SUPABASE_COMMAND,
  TEST_DB_TARGET_SETTING
} from '#src/testDbRun.constant'

// Every line test:db writes, each built from what it names.
export const testDbMessage = {
  cliCouldNotStart: ({ error }: { error: string }): string =>
    `test:db: the Supabase CLI could not start: ${error}`,
  command: ({
    args,
    target
  }: {
    args: string[]
    target: string
  }): string =>
    `${[SUPABASE_COMMAND, ...args].join(ARGUMENT_SEPARATOR)} (target ${target})`,
  dryRun: ({ command, dir }: { command: string; dir: string }): string =>
    `test:db: dry run, nothing ran; it would run ${command}, and the bundle stays in ${dir}`,
  noTestRuns: ({ target }: { target: string }): string =>
    `test:db: no database test runs: ${TEST_DB_TARGET_SETTING} is ${target}`,
  ranNothing: ({
    reason,
    subject
  }: {
    reason: string
    subject: string
  }): string => `test:db ran nothing: ${subject} ${reason}`,
  running: ({ command }: { command: string }): string =>
    `test:db: ${command}`,
  unknownTarget: ({
    listed,
    target
  }: {
    listed: string
    target: unknown
  }): string =>
    `test:db ran nothing: ${TEST_DB_TARGET_SETTING} is ${JSON.stringify(target)}; it takes ${listed}`
}
