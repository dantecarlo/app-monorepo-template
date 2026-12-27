import type { DimensionValue } from 'react-native'
import type { ViewStyle } from 'react-native'
import { useAnimatedStyle } from 'react-native-reanimated'

import type { LOADING_SKELETON_SHAPE } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'
import type { ROUNDED_BY_VARIANT } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.style'

export type SkeletonRoundedType = keyof typeof ROUNDED_BY_VARIANT

export type SkeletonShapeType =
  (typeof LOADING_SKELETON_SHAPE)[keyof typeof LOADING_SKELETON_SHAPE]

export interface ILoadingSkeletonProps {
  height?: DimensionValue
  rounded?: SkeletonRoundedType
  shape?: SkeletonShapeType
  width?: DimensionValue
}

export interface IUseShimmerResult {
  animatedStyle: ReturnType<typeof useAnimatedStyle<ViewStyle>>
}
