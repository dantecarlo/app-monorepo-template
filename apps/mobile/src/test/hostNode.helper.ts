import type { IHostNode } from '@/test/hostNode.type'

/** Views a rendered element as the part of a host node the tests read. */
export const host = ({ node }: { node: unknown }): IHostNode =>
  node as IHostNode
