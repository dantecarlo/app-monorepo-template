import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'

// The values of QueryKeySegmentEnum: the segments an error report keeps.
export const structuralQueryKeySegments: ReadonlySet<string> = new Set(
  Object.values(QueryKeySegmentEnum)
)
