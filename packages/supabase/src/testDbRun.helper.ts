import { bundlePgTapFiles } from '#src/pgTapBundle.helper'
import type { ISqlFile } from '#src/sqlFile.type'
import { testDbMessage } from '#src/testDbMessage.constant'
import {
  DEFAULT_TEST_DB_TARGET,
  EXIT_FAILURE,
  EXIT_SUCCESS,
  LAST_LIST_SEPARATOR,
  LIST_SEPARATOR,
  SUPABASE_TEST_DB_ARGS,
  TEST_DB_TARGET,
  TEST_DB_TARGET_FLAG
} from '#src/testDbRun.constant'
import type {
  IRunTestDbParams,
  ITestDbIo,
  TestDbTargetType
} from '#src/testDbRun.type'

const targets: readonly string[] = Object.values(TEST_DB_TARGET)

const isTestDbTarget = (value: unknown): value is TestDbTargetType =>
  typeof value === 'string' && targets.includes(value)

const listTargets = (): string =>
  `${targets.slice(0, -1).join(LIST_SEPARATOR)}${LAST_LIST_SEPARATOR}${targets.at(-1)}`

const messageOf = ({ error }: { error: unknown }): string =>
  error instanceof Error ? error.message : String(error)

// The bundled pgTAP files, or null once the reason they cannot be bundled is logged.
const bundleOrNull = ({ io }: { io: ITestDbIo }): ISqlFile[] | null => {
  try {
    return bundlePgTapFiles({
      migrations: io.readMigrations(),
      tests: io.readTests()
    })
  } catch (error) {
    io.logError({ line: messageOf({ error }) })
    return null
  }
}

/**
 * test:db: reads the target from `config.testDbTarget` (linked when unset), bundles the
 * pgTAP files with the checkout's migrations (`bundlePgTapFiles`) and runs
 * `supabase test db --linked` or `--local` over the bundle, removing it afterwards, and
 * returns the CLI's exit status. `off` runs nothing and returns 0; an unknown target, a
 * pgTAP file that cannot be bundled or a CLI that cannot start runs nothing more and
 * returns 1. A dry run writes the bundle, names it and the command, and runs nothing.
 */
export const runTestDb = ({ dryRun, io }: IRunTestDbParams): number => {
  const configured = io.readTarget()
  const target =
    configured === undefined ? DEFAULT_TEST_DB_TARGET : configured
  if (!isTestDbTarget(target)) {
    io.logError({
      line: testDbMessage.unknownTarget({ listed: listTargets(), target })
    })
    return EXIT_FAILURE
  }
  if (target === TEST_DB_TARGET.OFF) {
    io.log({
      line: testDbMessage.noTestRuns({ target })
    })
    return EXIT_SUCCESS
  }

  const files = bundleOrNull({ io })
  if (files === null) return EXIT_FAILURE

  const dir = io.writeBundle({ files })
  const args = [...SUPABASE_TEST_DB_ARGS, TEST_DB_TARGET_FLAG[target], dir]
  const command = testDbMessage.command({ args, target })
  if (dryRun) {
    io.log({
      line: testDbMessage.dryRun({ command, dir })
    })
    return EXIT_SUCCESS
  }

  io.log({ line: testDbMessage.running({ command }) })
  try {
    const { error, status } = io.runSupabase({ args })
    if (error !== undefined) {
      io.logError({
        line: testDbMessage.cliCouldNotStart({ error })
      })
      return EXIT_FAILURE
    }
    return status ?? EXIT_FAILURE
  } finally {
    io.removeBundle({ dir })
  }
}
