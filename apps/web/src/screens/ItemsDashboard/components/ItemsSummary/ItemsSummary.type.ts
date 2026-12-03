import type { IItemsSummaryViewModel } from '@/screens/ItemsDashboard/services/ItemsSummary/itemsSummary.type'

// The view model of the summary, re-exported from the service layer so the
// block imports it from its own type file.
export type { IItemsSummaryViewModel }

export interface IItemsSummaryProps {
  /** The summary the route starts loading on the server and streams in. */
  summary: Promise<IItemsSummaryViewModel>
}
