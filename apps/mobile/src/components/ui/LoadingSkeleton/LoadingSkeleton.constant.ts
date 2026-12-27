import type { SkeletonRoundedType } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.type'

// The options of the block's variants, by name: a call site passes a member.
export const LOADING_SKELETON_ROUNDED = {
  FULL: 'full',
  LG: 'lg',
  MD: 'md',
  SM: 'sm'
} as const satisfies Record<string, SkeletonRoundedType>

export const LOADING_SKELETON_SHAPE = {
  BAR: 'bar',
  SECTION: 'section'
} as const
