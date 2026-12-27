// @ts-check
// ---------------------------------------------------------------------------
// The walk of an ESTree that the rules which read every node of a file share
// (local/type-placement, local/style-token-values): one spelling of it.
// ---------------------------------------------------------------------------

// Every node below `node`, `node` included.
export const nodesBelow = ({ node }) => [
  node,
  ...Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value?.type === 'string')
    .flatMap((child) => nodesBelow({ node: child }))
]
