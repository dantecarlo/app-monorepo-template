import { spawn } from 'node:child_process'

import { signalProcessTree, TREE_SPAWN_OPTIONS } from '@app/tooling/process-tree'

const PORT = 3000
const BASE_URL = `http://localhost:${PORT}`
const MAX_RETRIES = 30
const RETRY_INTERVAL_MS = 1000
// The root layout writes data-theme on <html>; a Next error page does not.
const KNOWN_MARKER = 'data-theme='
const IS_WINDOWS = process.platform === 'win32'
const START_ARGS = ['--filter', '@app/web', 'start']
const SERVER_OPTIONS = { ...TREE_SPAWN_OPTIONS, stdio: ['ignore', 'inherit', 'inherit'] }

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const pollUntilReady = async ({ attempt = 1 } = {}) => {
  try {
    const res = await fetch(BASE_URL)
    if (res.status === 200) return res
    // non-200 (e.g. 503 during Next.js startup) — keep retrying
  } catch {
    // server not yet accepting connections
  }
  if (attempt >= MAX_RETRIES) {
    throw new Error(`Server at ${BASE_URL} did not respond with HTTP 200 after ${MAX_RETRIES} attempts`)
  }
  await sleep(RETRY_INTERVAL_MS)
  return pollUntilReady({ attempt: attempt + 1 })
}

// Windows ships pnpm as `pnpm.cmd`, which only a shell can start; the command is
// one fixed string, so nothing from outside reaches the shell.
const server = IS_WINDOWS
  ? spawn(['pnpm', ...START_ARGS].join(' '), { ...SERVER_OPTIONS, shell: true })
  : spawn('pnpm', START_ARGS, { ...SERVER_OPTIONS, shell: false })

const run = { cleanedUp: false, exitCode: 0 }

// The whole tree goes: `pnpm`, the Windows shell and the `next start` they
// started. A tree that survives would answer the next run's poll.
const cleanup = () => {
  if (run.cleanedUp || server.exitCode !== null) return
  run.cleanedUp = true
  if (!signalProcessTree({ child: server, signal: 'SIGTERM', wait: true })) {
    console.error(`[smoke-web-render] FAIL: could not stop the server tree (pid ${server.pid})`)
    run.exitCode = 1
  }
}

process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)

server.on('error', (err) => {
  console.error('[smoke-web-render] Failed to start server:', err.message)
  process.exit(1)
})

try {
  console.log('[smoke-web-render] Waiting for server to be ready...')
  const res = await pollUntilReady()

  const body = await res.text()
  if (!body.includes(KNOWN_MARKER)) {
    console.error(
      `[smoke-web-render] FAIL: HTTP 200 but expected marker "${KNOWN_MARKER}" not found in response body`
    )
    run.exitCode = 1
  } else {
    console.log('[smoke-web-render] OK: HTTP 200 and marker present')
  }
} catch (err) {
  console.error(`[smoke-web-render] FAIL: ${err.message}`)
  run.exitCode = 1
} finally {
  cleanup()
}

process.exit(run.exitCode)
