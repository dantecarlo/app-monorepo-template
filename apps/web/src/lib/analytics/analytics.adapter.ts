import type { IAnalyticsPort } from '@app/core'

import { createPostHogAnalytics } from '@/lib/analytics/createPostHogAnalytics.adapter'

// The ONE analytics seam every call site imports. docs/analytics.md is the
// standard an event follows before it is added to the closed list.
export const analytics: IAnalyticsPort = createPostHogAnalytics()
