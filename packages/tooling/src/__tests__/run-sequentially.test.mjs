import assert from 'node:assert/strict'
import { test } from 'node:test'

import { runSequentially } from '../run-sequentially.mjs'

const settleAfter = ({ milliseconds, value }) =>
  new Promise((resolve) => setTimeout(() => resolve(value), milliseconds))

test('items run one at a time, in order, and resolve in item order', async () => {
  const events = []
  const results = await runSequentially({
    items: [30, 20, 10],
    run: async ({ index, item }) => {
      events.push(`start ${index}`)
      const value = await settleAfter({ milliseconds: item, value: item * 2 })
      events.push(`end ${index}`)
      return value
    }
  })
  assert.deepEqual(results, [60, 40, 20])
  assert.deepEqual(events, [
    'start 0',
    'end 0',
    'start 1',
    'end 1',
    'start 2',
    'end 2'
  ])
})

test('the first failure rejects and starts no later item', async () => {
  const started = []
  const failure = new Error('second failed')
  await assert.rejects(
    runSequentially({
      items: ['a', 'b', 'c'],
      run: async ({ item }) => {
        started.push(item)
        if (item === 'b') throw failure
        return item
      }
    }),
    failure
  )
  assert.deepEqual(started, ['a', 'b'])
})

test('no items resolve to no results', async () => {
  assert.deepEqual(
    await runSequentially({ items: [], run: async () => 'never' }),
    []
  )
})
