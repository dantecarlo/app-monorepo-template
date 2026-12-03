import type { IItemsSummaryViewModel } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.type'
import { getItemsSummary } from '@/services/ItemsSummary'

// ---------------------------------------------------------------------------
// The data loader of the ItemsSummary block, a React Server Component that
// cannot use a client hook. It owns the async call to the cached
// @/services/ItemsSummary domain service, so the block body stays an
// await-and-render, never a service call wired straight into JSX
// (code-standards: logic-in-hook / Data Flow).
// ---------------------------------------------------------------------------

export const loadItemsSummary =
  async (): Promise<IItemsSummaryViewModel> => getItemsSummary()
