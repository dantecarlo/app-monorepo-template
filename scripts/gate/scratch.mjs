// ---------------------------------------------------------------------------
// Scratch trees for companion suites. `withScratchTree` builds `files`
// under a fresh directory in the OS temp directory, hands its root to `use`,
// and removes it before returning, or, when `use` returns a promise, once
// that promise settles, with no `force`: it created the root, so a root
// already gone is an error. Every caller of an exported cases
// list, a blinded re-run included, leaves the temp directory as it found it.
// Given an `origin`, the root is a git checkout whose origin remote is that
// URL, as a clone of it is: it holds no commit, so nothing in it is
// read-only.
// ---------------------------------------------------------------------------

import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { gitFreeEnv } from '../git-free-env.mjs'

const git = ({ args, root }) =>
  execFileSync('git', ['-C', root, ...args], {
    env: gitFreeEnv(),
    stdio: 'ignore'
  })

const isPromise = ({ value }) =>
  value !== null &&
  typeof value === 'object' &&
  typeof value.then === 'function'

// What `run` returns; when it throws, the root goes before the error does.
const runOrRemove = ({ remove, run }) => {
  try {
    return run()
  } catch (error) {
    remove()
    throw error
  }
}

export const withScratchTree = ({ files, origin, prefix, use }) => {
  const root = mkdtempSync(resolve(tmpdir(), prefix))
  const remove = () => rmSync(root, { recursive: true })
  const build = () => {
    Object.entries(files).forEach(([name, text]) => {
      const target = join(root, name)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, text)
    })
    if (origin !== undefined) {
      git({ args: ['init', '-q'], root })
      git({ args: ['remote', 'add', 'origin', origin], root })
    }
    return use({ root })
  }
  const used = runOrRemove({ remove, run: build })
  // An async `use` keeps the root until its promise settles.
  if (isPromise({ value: used })) return used.finally(remove)
  remove()
  return used
}
