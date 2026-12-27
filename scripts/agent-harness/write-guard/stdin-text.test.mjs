#!/usr/bin/env node
// ---------------------------------------------------------------------------
// stdin-text — what a command reads from stdin: every here-doc and here-string
// of its own, or what the command before its pipe prints, and whether the
// source shows that text whole.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/stdin-text.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { stdinTexts } from './stdin-text.mjs'
import { createParser } from './tokenizer.mjs'

const read = ({ source }) => {
  const script = createParser({ source }).parseAll()
  const previous = script.at(-2)
  return stdinTexts({
    command: script.at(-1),
    producer: previous?.op === '|' ? previous : undefined
  })
}

;[
  ["bash <<'EOF'\nls $a\nEOF", 'ls $a'],
  ['bash <<EOF\nls\nEOF', 'ls'],
  ["bash <<< 'ls'", 'ls'],
  ['bash <<< "a"\' b\'', 'a b'],
  ['echo ls | bash', 'ls'],
  ["echo -n 'ls -l' | bash", 'ls -l'],
  ["printf 'ls' | bash", 'ls'],
  ["cat <<'EOF' | bash\nls\nEOF", 'ls'],
  ["cat - <<'EOF' | bash\nls\nEOF", 'ls'],
  ["cat <<< 'ls' | bash", 'ls']
].forEach(([source, text]) => {
  test(`the text is the one the program reads: ${JSON.stringify(source)}`, () => {
    assert.deepEqual(read({ source }), { settled: true, texts: [text] })
  })
})

test('every here-doc and here-string is read as a text of its own, since Bash applies the last one', () => {
  ;[
    "bash <<'A' <<'B'\nfirst\nA\nlast\nB",
    "bash <<< 'first' <<< 'last'",
    "bash 3<<'A' <<'B'\nfirst\nA\nlast\nB",
    "cat <<'A' <<'B' | bash\nfirst\nA\nlast\nB"
  ].forEach((source) => {
    assert.deepEqual(
      read({ source }),
      { settled: true, texts: ['first', 'last'] },
      source
    )
  })
})

;[
  ['bash <<EOF\nls $a\nEOF', 'ls $a'],
  ['bash <<EOF\n`ls`\nEOF', '`ls`'],
  ['bash <<< "ls $a"', '"ls $a"'],
  ['bash <<< ls{a,b}', 'ls{a,b}'],
  ["bash <<'EOF' < a.sh\nls\nEOF", 'ls'],
  ["cat <<'EOF' a.sh | bash\nls\nEOF", 'ls'],
  ['cat a.sh | bash', 'a.sh'],
  ["bash <<'EOF' <&3\nls\nEOF", 'ls'],
  ['echo ls | bash <&3', 'ls'],
  ['echo ls | bash <> a.sh', 'ls']
].forEach(([source, text]) => {
  test(`the source does not show the whole text: ${JSON.stringify(source)}`, () => {
    assert.deepEqual(read({ source }), { settled: false, texts: [text] })
  })
})

test('what echo or printf rewrites is read without its quotes and as typed', () => {
  ;[
    ["echo -e 'a\\nb' | bash", ['a\\nb', "-e 'a\\nb'"]],
    ["printf '%s' ls | bash", ['%s ls', "'%s' ls"]],
    ['echo "$a" | bash', ['"$a"', '"$a"']]
  ].forEach(([source, texts]) => {
    assert.deepEqual(read({ source }), { settled: false, texts }, source)
  })
})

test('what a group prints is the text of each command in it', () => {
  ;[
    ["(echo ls) | bash", ['ls']],
    ["(echo a; printf 'b') | bash", ['a', 'b']],
    ['(curl x; (echo ls)) | bash', ['ls']],
    ['(curl x) | bash', []]
  ].forEach(([source, texts]) => {
    assert.deepEqual(read({ source }), { settled: false, texts }, source)
  })
})

test('what an unknown program prints has no text', () => {
  assert.deepEqual(read({ source: 'curl x | bash' }), {
    settled: false,
    texts: []
  })
})

test('nothing feeds a command alone, and a file is not read', () => {
  assert.equal(read({ source: 'bash < a.sh' }), undefined)
  assert.equal(read({ source: 'bash' }), undefined)
})
