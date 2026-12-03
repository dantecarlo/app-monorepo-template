import type { CSSProperties } from 'react'

import type {
  LoadingSkeletonRoundedType,
  LoadingSkeletonShapeType
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'

export interface ILoadingSkeletonProps {
  className?: string
  height?: CSSProperties['height']
  rounded?: LoadingSkeletonRoundedType
  shape?: LoadingSkeletonShapeType
  width?: CSSProperties['width']
}
