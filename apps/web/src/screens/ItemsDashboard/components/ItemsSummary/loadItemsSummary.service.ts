import type { IItemsSummaryViewModel } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.type'
import { getItemsSummary } from '@/screens/ItemsDashboard/services/ItemsSummary'

// ---------------------------------------------------------------------------
// The data loader of the ItemsSummary part. The home route calls it on the
// server and hands its promise to the part, which reads it with use() under
// Suspense. It owns the call to the cached @/screens/ItemsDashboard/services/ItemsSummary domain
// service, so the part never wires a service call straight into JSX
// (code-standards: logic-in-hook / Data Flow).
// ---------------------------------------------------------------------------

export const loadItemsSummary =
  async (): Promise<IItemsSummaryViewModel> => getItemsSummary()
