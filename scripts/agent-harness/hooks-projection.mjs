// ---------------------------------------------------------------------------
// hooks-projection — reads `.agents/hooks.json`, the neutral source of the
// runtime hooks, and renders each runtime's wiring of them:
//
//   - Claude Code: `.claude/settings.json`, whose PreToolUse hooks run the
//     write guard (scripts/agent-harness/write-guard/claude-hook.mjs) and the
//     no-force hook (scripts/agent-harness/no-force/claude-hook.mjs) and
//     whose SessionStart hooks run the process reaper
//     (scripts/agent-harness/reaper/session-start.mjs). A PreToolUse hook
//     names the tools it runs on in its matcher; a SessionStart hook may
//     leave the matcher out, and then runs on every start, resume, clear and
//     compaction.
//   - Codex CLI 0.174.0: `.codex/hooks.json`, for each PreToolUse hook with
//     a `codex` entry ({ matcher, script }) in Codex's tool names. Codex runs
//     a project hook through a shell from the session folder, which may sit
//     below the checkout's root, and gives it no variable naming that root;
//     so the command asks git for it, imports the script from there and
//     calls its `main`, and exits 2, which Codex reads as a refusal, when
//     any of that fails. Nothing inside its double quotes is expanded by a
//     POSIX shell, cmd or PowerShell.
//   - OpenCode 2.4.5: `.opencode/plugins/<name>.js`, for each PreToolUse
//     hook with an `opencode` entry ({ plugin }): one line that re-exports
//     the plugin module, since OpenCode loads only `.js` and `.ts` files
//     from that folder and the guards are `.mjs`.
//
// The process reaper is wired for Claude Code only. docs/harness.md § 3k
// says what each runtime's adapter holds and what it does not see.
//
// Every output is a projection like the agent files: the generator writes
// it and `pnpm agent-harness:projection-check` fails a hand edit. A
// project's own Claude Code permissions go in the git-ignored
// `.claude/settings.local.json`, and its own OpenCode plugin in a folder of
// `.opencode/plugins/`, which the check does not compare.
// ---------------------------------------------------------------------------

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const HOOKS_SOURCE = '.agents/hooks.json'
export const CLAUDE_SETTINGS = '.claude/settings.json'
export const CODEX_HOOKS = '.codex/hooks.json'
export const OPENCODE_PLUGINS_DIRECTORY = '.opencode/plugins'

const SETTINGS_SCHEMA =
  'https://json.schemastore.org/claude-code-settings.json'
const JSON_INDENT = 2
// docs/model-selection.md; a project overrides it in .claude/settings.local.json.
const OUTPUT_STYLE = 'Concise'

// The schema is CLOSED, as the agent sources' is: exactly these keys, each
// required, but the events of MATCHER_OPTIONAL may leave the matcher out,
// and the RUNTIME_KEYS are optional, on a PreToolUse hook only.
const HOOK_KEYS = ['event', 'matcher', 'name', 'script', 'timeout']
const PRE_TOOL_USE = 'PreToolUse'
const EVENTS = [PRE_TOOL_USE, 'SessionStart']
const MATCHER_OPTIONAL = ['SessionStart']
const CODEX = 'codex'
const OPENCODE = 'opencode'
const RUNTIME_KEYS = Object.freeze({
  [CODEX]: ['matcher', 'script'],
  [OPENCODE]: ['plugin']
})
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
// A repository-relative script under scripts/, with nothing a quoted shell
// argument would end on and no `..` segment.
const SCRIPT = /^scripts\/(?:[\w.-]+\/)*[\w.-]+\.mjs$/u
const PARENT_SEGMENT = /(?:^|\/)\.\.(?:\/|$)/u

const isObject = ({ value }) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isScript = ({ value }) =>
  typeof value === 'string' &&
  SCRIPT.test(value) &&
  !PARENT_SEGMENT.test(value)

const isMatcher = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''

// The problem of one runtime's entry of a PreToolUse hook, or null.
const runtimeProblemOf = ({ entry, runtime }) => {
  const keys = RUNTIME_KEYS[runtime]
  if (
    !isObject({ value: entry }) ||
    Object.keys(entry).sort().join() !== keys.join()
  ) {
    return `${runtime} must be an object of exactly ${keys.join(', ')}`
  }
  if (runtime === CODEX && !isMatcher({ value: entry.matcher })) {
    return `${CODEX} matcher must name the Codex tools it runs on`
  }
  const script = runtime === CODEX ? entry.script : entry.plugin
  return isScript({ value: script })
    ? null
    : `${runtime} script ${script} must be a .mjs file under scripts/`
}

const runtimesProblemOf = ({ hook }) => {
  for (const runtime of Object.keys(RUNTIME_KEYS)) {
    if (hook[runtime] === undefined) continue
    if (hook.event !== PRE_TOOL_USE) {
      return `${runtime} is wired for a ${PRE_TOOL_USE} hook only`
    }
    const problem = runtimeProblemOf({ entry: hook[runtime], runtime })
    if (problem !== null) return problem
  }
  return null
}

const problemOf = ({ hook }) => {
  if (!isObject({ value: hook })) return 'a hook must be an object'
  const keys = Object.keys(hook).sort()
  const unknown = keys.filter(
    (key) => !HOOK_KEYS.includes(key) && !Object.hasOwn(RUNTIME_KEYS, key)
  )
  if (unknown.length > 0) return `unknown key ${unknown.join(', ')}`
  const matcherOptional = MATCHER_OPTIONAL.includes(hook.event)
  const missing = HOOK_KEYS.filter(
    (key) =>
      hook[key] === undefined && !(key === 'matcher' && matcherOptional)
  )
  if (missing.length > 0) return `missing ${missing.join(', ')}`
  if (!NAME.test(hook.name)) return `name ${hook.name} is not kebab-case`
  if (!EVENTS.includes(hook.event)) {
    return `event ${hook.event} is not one of ${EVENTS.join(', ')}`
  }
  if (hook.matcher !== undefined && !isMatcher({ value: hook.matcher })) {
    return matcherOptional
      ? 'a matcher, when given, must not be blank'
      : 'matcher must name the tools it runs on'
  }
  if (!isScript({ value: hook.script })) {
    return `script ${hook.script} must be a .mjs file under scripts/`
  }
  if (!Number.isInteger(hook.timeout) || hook.timeout <= 0) {
    return `timeout ${hook.timeout} must be a positive whole number of seconds`
  }
  return runtimesProblemOf({ hook })
}

/**
 * The hooks of `.agents/hooks.json`, or null when the checkout has none.
 * A source that does not parse, or a hook outside the closed schema, throws
 * naming the file, so the generator writes nothing from it.
 */
export const readHookSource = ({ root }) => {
  const path = join(root, HOOKS_SOURCE)
  if (!existsSync(path)) return null
  let parsed
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`${HOOKS_SOURCE} does not parse: ${error.message}`)
  }
  const hooks = parsed?.hooks
  if (!Array.isArray(hooks) || hooks.length === 0) {
    throw new Error(`${HOOKS_SOURCE} holds no non-empty "hooks" list`)
  }
  hooks.forEach((hook, index) => {
    const problem = problemOf({ hook })
    if (problem !== null) {
      throw new Error(`${HOOKS_SOURCE} hooks[${index}]: ${problem}`)
    }
  })
  return hooks
}

// `${CLAUDE_PROJECT_DIR}` is Claude Code's own variable for the checkout the
// session started in, so the hook runs from the main checkout whatever the
// working directory of the call; the quotes hold a path with spaces.
const commandOf = ({ script }) => `node "\${CLAUDE_PROJECT_DIR}/${script}"`

export const renderClaudeSettings = ({ hooks }) => {
  const byEvent = {}
  hooks.forEach(({ event, matcher, script, timeout }) => {
    byEvent[event] ??= []
    const hooks = [{ type: 'command', command: commandOf({ script }), timeout }]
    byEvent[event].push(matcher === undefined ? { hooks } : { matcher, hooks })
  })
  return `${JSON.stringify(
    { $schema: SETTINGS_SCHEMA, outputStyle: OUTPUT_STYLE, hooks: byEvent },
    null,
    JSON_INDENT
  )}\n`
}

// Codex blocks a call on exit 2 with the reason on stderr.
const CODEX_REFUSAL_EXIT = 2

// The Codex command of `script`: git names the checkout's root, the
// adapter is imported from there and its `main` runs; a failure on the way
// prints its reason and exits CODEX_REFUSAL_EXIT. Spelled with single
// quotes inside the double ones, and none of the characters a shell expands
// there.
const codexCommandOf = ({ script }) =>
  'node -e "Promise.resolve()' +
  ".then(()=>import(require('node:url').pathToFileURL(" +
  "require('node:child_process').execFileSync('git'," +
  "['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim()" +
  `+'/${script}').href))` +
  '.then((hook)=>hook.main())' +
  ".catch((error)=>{process.stderr.write('The agent-harness hook " +
  `${script} cannot start, so it refuses this call: '` +
  '+String(error&&error.message||error));' +
  `process.exit(${CODEX_REFUSAL_EXIT})})"`

export const renderCodexHooks = ({ hooks }) =>
  `${JSON.stringify(
    {
      hooks: {
        [PRE_TOOL_USE]: hooks
          .filter(({ codex }) => codex !== undefined)
          .map(({ codex, timeout }) => ({
            matcher: codex.matcher,
            hooks: [
              {
                type: 'command',
                command: codexCommandOf({ script: codex.script }),
                timeout
              }
            ]
          }))
      }
    },
    null,
    JSON_INDENT
  )}\n`

// From `.opencode/plugins/` up to the checkout's root.
const PLUGIN_TO_ROOT = '../..'

const renderOpenCodePlugin = ({ plugin }) =>
  `// Generated by scripts/agent-harness/generate.mjs from ${HOOKS_SOURCE}.\n` +
  `export { default } from '${PLUGIN_TO_ROOT}/${plugin}'\n`

export const renderHooksProjection = ({ root }) => {
  const hooks = readHookSource({ root })
  if (hooks === null) return new Map()
  const rendered = new Map([
    [CLAUDE_SETTINGS, renderClaudeSettings({ hooks })]
  ])
  if (hooks.some(({ codex }) => codex !== undefined)) {
    rendered.set(CODEX_HOOKS, renderCodexHooks({ hooks }))
  }
  hooks
    .filter(({ opencode }) => opencode !== undefined)
    .forEach(({ name, opencode }) => {
      rendered.set(
        `${OPENCODE_PLUGINS_DIRECTORY}/${name}.js`,
        renderOpenCodePlugin({ plugin: opencode.plugin })
      )
    })
  return rendered
}
