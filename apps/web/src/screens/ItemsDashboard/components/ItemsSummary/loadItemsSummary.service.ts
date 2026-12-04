import type { IItemsSummaryViewModel } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.type'
import { getItemsSummary } from '@/services/Items/itemsSummary.service'

// ---------------------------------------------------------------------------
// The data loader of the ItemsSummary part. The home route calls it on the
// server and hands its promise to the part, which reads it with use() under
// Suspense. It owns the call to the cached summary service of the Items
// domain, so the part never wires a service call straight into JSX
// (code-standards: logic-in-hook / Data Flow). The service is imported from
// its own file: the Items barrel is what the client hooks import, and the
// server-only 'use cache' read stays out of that module graph.
// ---------------------------------------------------------------------------

export const loadItemsSummary =
  async (): Promise<IItemsSummaryViewModel> => getItemsSummary()
