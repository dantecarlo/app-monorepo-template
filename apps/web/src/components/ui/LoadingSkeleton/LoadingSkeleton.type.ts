import type { CSSProperties } from 'react'

import type {
  LOADING_SKELETON_ROUNDED,
  LOADING_SKELETON_SHAPE
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'

export type LoadingSkeletonRoundedType =
  (typeof LOADING_SKELETON_ROUNDED)[keyof typeof LOADING_SKELETON_ROUNDED]

export type LoadingSkeletonShapeType =
  (typeof LOADING_SKELETON_SHAPE)[keyof typeof LOADING_SKELETON_SHAPE]

export interface ILoadingSkeletonProps {
  className?: string
  height?: CSSProperties['height']
  rounded?: LoadingSkeletonRoundedType
  shape?: LoadingSkeletonShapeType
  width?: CSSProperties['width']
}
