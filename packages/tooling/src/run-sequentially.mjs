// ---------------------------------------------------------------------------
// Runs an async step for each item, one at a time and in order: the next item
// starts only after the previous one settled. The one way a sequence of awaits
// is written with no loop statement (harness/lint-rules LINT-05).
// ---------------------------------------------------------------------------

/**
 * Awaits `run({ item, index })` for each item in turn; resolves to the results
 * in item order, and rejects with the first failure, starting no later item.
 */
export const runSequentially = async ({ items, run }) => {
  const results = []
  await items.reduce(
    (previous, item, index) =>
      previous.then(async () => {
        results.push(await run({ index, item }))
      }),
    Promise.resolve()
  )
  return results
}
