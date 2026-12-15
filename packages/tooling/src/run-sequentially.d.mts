/**
 * Awaits `run({ item, index })` for each item in turn; resolves to the results
 * in item order, and rejects with the first failure, starting no later item.
 */
export declare const runSequentially: <TItem, TResult>(params: {
  items: readonly TItem[]
  run: (step: { index: number; item: TItem }) => Promise<TResult>
}) => Promise<TResult[]>
