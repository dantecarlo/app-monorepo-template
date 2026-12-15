import type { CSSProperties } from 'react'

import type {
  LOADING_SKELETON_ROUNDED_VARIANTS,
  LOADING_SKELETON_SHAPE_VARIANTS
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'

export type LoadingSkeletonRoundedType =
  (typeof LOADING_SKELETON_ROUNDED_VARIANTS)[number]

export type LoadingSkeletonShapeType =
  (typeof LOADING_SKELETON_SHAPE_VARIANTS)[number]

export interface ILoadingSkeletonProps {
  className?: string
  height?: CSSProperties['height']
  rounded?: LoadingSkeletonRoundedType
  shape?: LoadingSkeletonShapeType
  width?: CSSProperties['width']
}
