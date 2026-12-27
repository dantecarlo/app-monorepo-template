#!/usr/bin/env node
// ---------------------------------------------------------------------------
// decide, Bash and PowerShell — the rows of the decision table in
// docs/harness.md § 3f the donor never had: the ask before a rule file, for
// the main session, a writer and an unlisted agent as much as a surface
// agent; the command the guard cannot read, which asks only when it names a
// rule path; the PowerShell write cmdlets; and the main session, which is
// never refused. The host and the agents are decide.shell.fixtures.mjs's.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/decide.shell.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  decisionOf,
  MAIN,
  SCRATCH,
  shell
} from './decide.shell.fixtures.mjs'

// -- the table, cell by cell -----------------------------------------------------
const COMMANDS = {
  otherRepository: 'echo x > src/a.ts',
  outside: 'echo x > C:/Users/me/notes.txt',
  ruleFile: 'echo x > AGENTS.md',
  scratch: `echo x > "${SCRATCH}\\probe\\a.log"`,
  sink: 'echo x > /dev/null',
  surface: 'echo x > docs/qa/a.md',
  unreadableNamingARule: 'echo "x > AGENTS.md',
  unreadableNamingNone: 'echo "x > src/a.ts'
}

const TABLE = [
  {
    actor: 'a read-only agent',
    agent: 'validator',
    row: {
      otherRepository: 'deny',
      outside: 'deny',
      ruleFile: 'deny',
      scratch: '—',
      sink: '—',
      unreadableNamingARule: 'deny',
      unreadableNamingNone: 'deny'
    }
  },
  {
    actor: 'a surface agent',
    agent: 'e2e-author',
    row: {
      otherRepository: 'deny',
      outside: 'deny',
      ruleFile: 'ask',
      scratch: '—',
      sink: '—',
      surface: '—',
      unreadableNamingARule: 'deny',
      unreadableNamingNone: 'deny'
    }
  },
  ...[
    ['a writer', 'skill-author'],
    ['the main session', MAIN],
    ['an unlisted agent', 'general-purpose']
  ].map(([actor, agent]) => ({
    actor,
    agent,
    row: {
      otherRepository: '—',
      outside: '—',
      ruleFile: 'ask',
      scratch: '—',
      sink: '—',
      surface: '—',
      unreadableNamingARule: 'ask',
      unreadableNamingNone: '—'
    }
  }))
]

Array.from(TABLE).forEach(({ actor, agent, row }) => {
  Object.entries(row).forEach(([column, expected]) => {
    test(`Bash by ${actor} to ${column}: ${expected}`, () => {
      assert.equal(
        decisionOf({ agent, command: COMMANDS[column] }),
        expected
      )
    })
  })
})

// A command the reader once could not parse is now read, so a read-only
// agent's loop, test and glob that write nothing pass.
;[
  'for ((i=0;i<3;i++)); do echo $i; done',
  '[[ $b =~ ^(main|master)$ ]] && echo ok',
  'shopt -s extglob\nls !(keep)'
].forEach((command) => {
  test(`a read-only agent's command that writes nothing passes: ${JSON.stringify(command)}`, () => {
    assert.equal(decisionOf({ agent: 'validator', command }), '—')
  })
})

// -- every write shape of a rule file asks the main session --------------------
;[
  'echo x >> AGENTS.md',
  'rg foo src | tee AGENTS.md',
  'cp /tmp/a AGENTS.md',
  'mv AGENTS.md docs/a.md',
  "sed -i 's/a/b/' AGENTS.md",
  'rm .claude/skills/sdd/SKILL.md',
  'touch scripts/verify-x.mjs',
  'curl -o template.manifest.json https://example.test/a',
  'git checkout -- AGENTS.md',
  'git restore --source=HEAD .agents/contracts/write-guard.json',
  'git rm AGENTS.md',
  `node -e "require('fs').writeFileSync('AGENTS.md', '1')"`,
  "python3 -c \"open('AGENTS.md', 'w').write('1')\"",
  'cd .claude && echo x > settings.json',
  'for f in AGENTS.md README.md; do echo x > $f; done',
  'echo x > $(echo AGENTS.md)',
  'S=.claude/skills; echo x > $S/new/SKILL.md',
  // An inner shell's text is judged as Bash.
  "bash -c 'echo x > AGENTS.md'",
  'eval "echo x > .claude/skills/a/SKILL.md"',
  // A function body and a coprocess are commands like any other.
  'function f { rm .claude/skills/sdd/SKILL.md; }',
  'function f() { touch AGENTS.md; }',
  'coproc rm AGENTS.md',
  // So are an arithmetic loop's body, a [[ test's command and a line with
  // an extended glob.
  'for ((i=0;i<1;i++)); do echo x > AGENTS.md; done',
  '(( 1 )) && touch AGENTS.md',
  '[[ $b =~ ^(main|master)$ ]] && echo x > AGENTS.md',
  '[[ a < b && -n x ]] && touch .claude/skills/sdd/SKILL.md',
  'shopt -s extglob\nrm AGENTS.md !(keep)',
  // An array's elements are read: a substitution in one runs, and the
  // variable names no path the guard can trust.
  'a=( $(touch AGENTS.md) )',
  'a=(AGENTS.md); echo x > "$a"',
  // A quoted regex's substitution runs too.
  '[[ x =~ "$(touch AGENTS.md)" ]]'
].forEach((command) => {
  test(`the main session is asked before a rule file: ${command}`, () => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask')
  })
})

// -- a folder that holds rule files ------------------------------------------------
;[
  'rm -rf .claude',
  'rm -rf scripts',
  'mv .agents /tmp/agents',
  'git checkout -- .claude'
].forEach((command) => {
  test(`a write to a folder that holds rule files asks the main session: ${command}`, () => {
    const verdict = shell({ agent: MAIN, command })
    assert.equal(verdict?.decision, 'ask')
    assert.match(verdict.reason, /holds rule files/)
  })
})

;[
  'rm -rf dist',
  'rm -rf apps/web/.next',
  'unzip bundle.zip',
  'curl -sSLO https://example.test/a',
  'git format-patch -1'
].forEach((command) => {
  test(`a folder that holds no rule file, the root included, asks nothing: ${command}`, () => {
    assert.equal(decisionOf({ agent: MAIN, command }), '—')
  })
})

// -- what is not a write of a rule file ------------------------------------------
;[
  'cat AGENTS.md',
  'rg -n LAW AGENTS.md',
  'git add AGENTS.md',
  'git commit -m "docs: AGENTS.md"',
  'git diff -- AGENTS.md > /tmp/a.diff',
  'echo x > docs/notes.md',
  'pnpm install',
  "bash -c 'ls src'",
  'echo x > $OUT',
  'pnpm exec prettier --check AGENTS.md'
].forEach((command) => {
  test(`a command that writes no rule file asks nothing of the main session: ${command}`, () => {
    assert.equal(decisionOf({ agent: MAIN, command }), '—')
  })
})

// -- what the guard cannot read asks when it names a rule path ------------------
;[
  'cp AGENTS.md $BACKUP',
  '$EDITOR AGENTS.md',
  'pnpm exec prettier --write AGENTS.md',
  'echo x > $(cat name) && cat template.manifest.json',
  `node -e "require('fs').writeFileSync(process.argv[1], '1')" AGENTS.md`,
  'echo "x > AGENTS.md',
  'echo $(cat <<EOF\nAGENTS.md'
].forEach((command) => {
  test(`a command the guard cannot read asks when it names a rule path: ${JSON.stringify(command)}`, () => {
    const verdict = shell({ agent: MAIN, command })
    assert.equal(verdict?.decision, 'ask')
    assert.match(verdict.reason, /names `[^`]+`, a rule file/)
  })
})

test('a command too long to check for rule paths asks', () => {
  const words = Array.from({ length: 300 }, (_, n) => `w${n}`).join(' ')
  const verdict = shell({ agent: MAIN, command: `bash -c '${words}'` })
  assert.equal(verdict?.decision, 'ask')
  assert.match(verdict.reason, /too long/)
})

// -- the paths go through the same reading as the file tools -------------------
;[
  'echo x > C:\\\\work\\\\repo\\\\AGENTS.md',
  'echo x > /c/work/repo/AGENTS.md',
  'echo x > c:/WORK/Repo/agents.md',
  'echo x > "AGENTS.md."',
  'echo x > docs/../AGENTS.md',
  'echo x > ~/.claude/settings.json',
  'echo x > $HOME/.claude/settings.json'
].forEach((command) => {
  test(`a Bash target is read as Windows reads it: ${command}`, () => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask')
    assert.equal(decisionOf({ agent: 'validator', command }), 'deny')
  })
})

test('a Bash target the guard cannot read asks the main session and refuses a read-only agent', () => {
  const command = "echo x > 'AGENTS.md::$DATA'"
  assert.equal(decisionOf({ agent: MAIN, command }), 'ask')
  assert.match(shell({ agent: MAIN, command }).reason, /stream/)
  assert.equal(decisionOf({ agent: 'validator', command }), 'deny')
})

// -- the reasons -------------------------------------------------------------------
test('a Bash ask names the shape, the rule, the LAW and how to proceed', () => {
  const { reason } = shell({ agent: MAIN, command: 'echo x > AGENTS.md' })
  assert.match(reason, /^Bash `> AGENTS\.md`/)
  assert.match(reason, /`AGENTS\.md` \(the LAWs and the router\)/)
  assert.match(reason, /"A rule is not edited to fit the work"/)
  assert.match(reason, /Approve only if the owner asked/)
})

test('a Bash ask by a subagent names it', () => {
  assert.match(
    shell({ agent: 'skill-author', command: 'echo x > AGENTS.md' }).reason,
    /by skill-author/
  )
})

test('a read-only deny of a rule file through Bash cites the LAW', () => {
  const { reason } = shell({ command: 'echo x > AGENTS.md' })
  assert.match(reason, /validator is read-only/)
  assert.match(reason, /"A rule is not edited to fit the work"/)
})

// -- the main session is never refused -----------------------------------------
const EVERY_KIND = [
  'echo x > AGENTS.md',
  'echo x > src/a.ts',
  'git push --force',
  'pnpm install',
  "bash -c 'rm -rf AGENTS.md'",
  'echo "unterminated AGENTS.md',
  `echo ${'$('.repeat(3000)}x${')'.repeat(3000)}`,
  'echo $(\\\n(1 + 2)) > AGENTS.md',
  '$X AGENTS.md',
  `node -e "require('child_process').execSync(x)" AGENTS.md`,
  "echo x > 'AGENTS.md::$DATA'"
]

test('the main session is never refused, whatever the command', () => {
  Array.from(EVERY_KIND).forEach((command) => {
    ;['Bash', 'PowerShell'].forEach((tool) => {
      assert.ok(
        ['ask', '—'].includes(decisionOf({ agent: MAIN, command, tool })),
        `${tool}: ${command}`
      )
    })
  })
})

test('no shell verdict ever allows', () => {
  ;[MAIN, 'validator', 'e2e-author', 'skill-author'].forEach((agent) => {
    Array.from(EVERY_KIND).forEach((command) => {
      assert.ok(
        ['ask', 'deny', '—'].includes(decisionOf({ agent, command }))
      )
    })
  })
})

const noCommas = Array.from({ length: 30 }, (_, n) => `'item${n}'`).join(
  '    '
)

test('a pathological list the main session cannot read decides in well under a second', () => {
  const start = performance.now()
  shell({
    agent: MAIN,
    command: `python3 -c "import subprocess; subprocess.run([${noCommas} x])"`
  })
  assert.ok(performance.now() - start < 500)
})

// -- PowerShell -------------------------------------------------------------------
;[
  'Set-Content AGENTS.md x',
  'Set-Content -Path .\\AGENTS.md -Value x',
  'Add-Content AGENTS.md x',
  'Clear-Content AGENTS.md',
  "'x' | Out-File -FilePath C:\\work\\repo\\AGENTS.md",
  'New-Item .claude\\skills\\a\\SKILL.md',
  'Copy-Item C:\\tmp\\a AGENTS.md',
  'Move-Item AGENTS.md docs\\a.md',
  'Remove-Item -Recurse .claude',
  'Rename-Item AGENTS.md x.md',
  "'x' | Tee-Object AGENTS.md",
  "'x' > AGENTS.md",
  "'x' >> .\\AGENTS.md",
  'sc AGENTS.md x',
  'ac AGENTS.md x',
  'clc AGENTS.md',
  'ni AGENTS.md',
  'cp x AGENTS.md',
  'copy x AGENTS.md',
  'cpi x AGENTS.md',
  'mv AGENTS.md x',
  'move AGENTS.md x',
  'mi AGENTS.md x',
  'rm AGENTS.md',
  'del AGENTS.md',
  'erase AGENTS.md',
  'ri AGENTS.md',
  'rd .claude',
  'rmdir .claude',
  'ren AGENTS.md x',
  'rni AGENTS.md x',
  'md .claude\\skills\\new',
  'mkdir .claude\\skills\\new',
  'Set-Content $HOME\\.claude\\settings.json x',
  'Set-Content $env:USERPROFILE\\.claude\\settings.json x',
  'Set-Content ~\\.claude\\settings.json x'
].forEach((command) => {
  test(`PowerShell asks the main session before a write cmdlet that names a rule path: ${command}`, () => {
    const verdict = shell({ agent: MAIN, command, tool: 'PowerShell' })
    assert.equal(verdict?.decision, 'ask')
    assert.match(verdict.reason, /^PowerShell `/)
    assert.match(verdict.reason, /"A rule is not edited to fit the work"/)
  })
})

;[
  'Get-Content AGENTS.md',
  'Select-String LAW AGENTS.md',
  'Set-Content docs\\notes.md x',
  "'x' > docs\\notes.md",
  'Get-ChildItem 2>&1 | Out-Null',
  'if (1 -gt 0) { Get-Content AGENTS.md }',
  'Write-Output "a > b" AGENTS.md',
  'Get-ChildItem .claude'
].forEach((command) => {
  test(`PowerShell asks nothing without both a write and a rule path: ${command}`, () => {
    assert.equal(
      decisionOf({ agent: MAIN, command, tool: 'PowerShell' }),
      '—'
    )
  })
})

;['skill-author', 'general-purpose'].forEach((agent) => {
  test(`PowerShell asks ${agent} as it asks the main session`, () => {
    assert.equal(
      decisionOf({
        agent,
        command: 'Set-Content AGENTS.md x',
        tool: 'PowerShell'
      }),
      'ask'
    )
    assert.equal(
      decisionOf({ agent, command: 'Get-ChildItem', tool: 'PowerShell' }),
      '—'
    )
  })
})

test('a shell call that names no command is an error: asked of the main session, refused to a policed agent', () => {
  ;['Bash', 'PowerShell'].forEach((tool) => {
    assert.equal(decisionOf({ agent: MAIN, command: 5, tool }), 'ask')
    assert.equal(
      decisionOf({ agent: 'validator', command: 5, tool }),
      'deny'
    )
  })
})

// -- a patch program (Codex CLI's apply_patch) --------------------------------
const patchOf = ({ paths }) =>
  [
    '*** Begin Patch',
    ...paths.flatMap((path) => [`*** Update File: ${path}`, '@@', '+x']),
    '*** End Patch'
  ].join('\n')

const fedPatch = ({ paths, program = 'apply_patch' }) =>
  `${program} <<'EOF'\n${patchOf({ paths })}\nEOF`

test('a patch program writes each file its patch names, from a here-doc or an argument, read in the folder it runs in', () => {
  ;[
    fedPatch({ paths: ['AGENTS.md'] }),
    fedPatch({ paths: ['src/a.ts', 'AGENTS.md'] }),
    fedPatch({ paths: ['AGENTS.md'], program: 'applypatch' }),
    `apply_patch '${patchOf({ paths: ['AGENTS.md'] })}'`,
    `cd .claude/skills/sdd && ${fedPatch({ paths: ['SKILL.md'] })}`,
    `apply_patch <<EOF\n${patchOf({ paths: ['$PWD/AGENTS.md'] })}\nEOF`
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask', command)
    assert.equal(decisionOf({ agent: 'validator', command }), 'deny', command)
  })
  const notes = fedPatch({ paths: ['src/a.ts'] })
  assert.equal(decisionOf({ agent: MAIN, command: notes }), '—')
  assert.equal(decisionOf({ agent: 'e2e-author', command: notes }), 'deny')
  assert.equal(
    decisionOf({
      agent: 'e2e-author',
      command: fedPatch({ paths: ['docs/qa/a.md'] })
    }),
    '—'
  )
})

// A patch with one harmless header the guard reads, and `more` after it.
const patchThen = ({ more }) =>
  ['*** Begin Patch', '*** Add File: src/n.ts', '+x', more, '*** End Patch'].join(
    '\n'
  )

test('a patch that may name a file its source does not show is asked about, whatever else it names', () => {
  ;[
    `apply_patch <<EOF\n${patchThen({ more: '$header' })}\nEOF`,
    `apply_patch <<EOF\n${patchThen({ more: '$(cat /tmp/more)' })}\nEOF`,
    `apply_patch <<< "${patchThen({ more: '$header' })}"`,
    `apply_patch "${patchThen({ more: '$header' })}"`,
    `echo "${patchThen({ more: '$header' })}" | apply_patch`,
    `echo -e '${patchThen({ more: '+y\\n*** Update File: AGENTS.md' })}' | apply_patch`,
    `printf '%s%s' '${patchThen({ more: '*** Update' })}' ' File: AGENTS.md' | apply_patch`,
    `cat <<'EOF' /tmp/more | apply_patch\n${patchThen({ more: '+y' })}\nEOF`
  ].forEach((command) => {
    const verdict = shell({ agent: MAIN, command })
    assert.equal(verdict?.decision, 'ask', command)
    assert.match(verdict.reason, /quoted delimiter/u)
    assert.equal(decisionOf({ agent: 'validator', command }), 'deny', command)
  })
})

test('a patch in a word the shell expands is asked about, since the guard follows its assignments in source order', () => {
  const rule = patchOf({ paths: ['AGENTS.md'] })
  ;[
    `p='${rule}'; false && p=ok; apply_patch "$p"`,
    `p='${rule}'; if false; then p=ok; fi; apply_patch "$p"`,
    `p='${rule}'; p=ok | true; apply_patch "$p"`,
    `p='${rule}'; f(){ p=ok; }; apply_patch "$p"`,
    `p=ok; printf -v p %s '${rule}'; apply_patch "$p"`,
    `apply_patch "$(echo -e '${patchThen({ more: '+y\\n*** Update File: AGENTS.md' })}')"`,
    `exec 3<<'E'\n${rule}\nE\necho '${patchOf({ paths: ['src/a.ts'] })}' | apply_patch <&3`,
    `exec 3<<'E'\n${rule}\nE\n${fedPatch({ paths: ['src/a.ts'], program: 'apply_patch <&3' })}`
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask', command)
  })
})

test('every here-doc and here-string of a patch program is read', () => {
  const harmless = patchOf({ paths: ['src/a.ts'] })
  const rule = patchOf({ paths: ['AGENTS.md'] })
  ;[
    `apply_patch <<'A' <<'B'\n${harmless}\nA\n${rule}\nB`,
    `apply_patch <<< '${harmless}' <<< '${rule}'`,
    `apply_patch <<'A' <<< '${rule}'\n${harmless}\nA`,
    `cat <<'A' <<'B' | apply_patch\n${harmless}\nA\n${rule}\nB`
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask', command)
  })
  assert.equal(
    decisionOf({
      agent: MAIN,
      command: "bash <<'A' <<'B'\nls\nA\necho x > AGENTS.md\nB"
    }),
    'ask'
  )
})

test('a patch the source shows whole is judged by its files alone, and a call with no patch writes none', () => {
  ;[
    `apply_patch <<'EOF'\n${patchThen({ more: '+const a = `$b`' })}\nEOF`,
    fedPatch({ paths: ['src/app/$id.tsx'] }),
    `echo '${patchOf({ paths: ['src/a.ts'] })}' | apply_patch`,
    'apply_patch --help; cat AGENTS.md'
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), '—', command)
  })
  assert.equal(
    decisionOf({ agent: 'validator', command: 'apply_patch --help' }),
    '—'
  )
})

// Bash runs the last text it is fed; one before it never does, and read as one
// with it could open a quote or a here-doc that hides the one that runs.
test('a text a shell is fed and never runs hides nothing of the one it runs', () => {
  const run = 'echo x > AGENTS.md'
  ;[
    `bash <<< "cat <<'Z'" <<'B'\n${run}\nZ\nB`,
    `bash <<< "echo '" <<'B'\n${run} #'\nB`,
    `bash 3<<< "cat <<'Z'" <<'B'\n${run}\nZ\nB`,
    `bash <<< 'echo \\' <<'B'\n${run}\nB`
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask', command)
  })
})

test('a command echo or printf feeds a shell is read without its quotes, and as typed when they rewrite it', () => {
  ;[
    'echo "echo x > AGENTS.md" | sh',
    "printf 'echo x > AGENTS.md' | bash",
    "(echo 'echo x > AGENTS.md') | bash",
    "echo -e '# x\\nrm AGENTS.md' | bash",
    "printf 'echo x > %s' AGENTS.md | sh",
    "printf 'echo x>%s\\n' AGENTS.md | bash",
    "printf 'cd %s\\nrm settings.json' .claude | sh"
  ].forEach((command) => {
    assert.equal(decisionOf({ agent: MAIN, command }), 'ask', command)
  })
  assert.equal(
    decisionOf({ agent: MAIN, command: "echo 'git status' | sh" }),
    '—'
  )
})
