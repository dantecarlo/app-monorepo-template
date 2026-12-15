import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'

export const structuralQueryKeySegments: ReadonlySet<string> = new Set(
  Object.values(QueryKeySegmentEnum)
)
