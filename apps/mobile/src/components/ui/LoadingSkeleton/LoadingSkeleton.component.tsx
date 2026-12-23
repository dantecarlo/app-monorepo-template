import { View } from 'react-native'
import Animated from 'react-native-reanimated'

import { Gradient } from '@/components/ui/Gradient/Gradient.component'
import {
  LOADING_SKELETON_ROUNDED,
  LOADING_SKELETON_SHAPE
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'
import {
  loadingSkeletonStyles,
  ROUNDED_BY_VARIANT,
  SKELETON_DEFAULT_WIDTH,
  SKELETON_SECTION_HEIGHT,
  SKELETON_SHIMMER_END,
  SKELETON_SHIMMER_START,
  skeletonShimmerMid,
  skeletonShimmerStyles
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.style'
import type { ILoadingSkeletonProps } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.type'
import { useShimmer } from '@/components/ui/LoadingSkeleton/useShimmer.hook'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const LoadingSkeleton = ({
  height,
  rounded = LOADING_SKELETON_ROUNDED.MD,
  shape = LOADING_SKELETON_SHAPE.BAR,
  width = SKELETON_DEFAULT_WIDTH
}: ILoadingSkeletonProps) => {
  const { t } = useAppTranslator()
  const { animatedStyle } = useShimmer()
  const styles = useThemedStyles({ styles: loadingSkeletonStyles })
  const shimmerMid = useThemedStyles({ styles: skeletonShimmerMid })

  return (
    <View
      accessibilityLabel={t({ key: 'common.loading' })}
      accessible
      style={[
        styles.root,
        {
          borderRadius: ROUNDED_BY_VARIANT[rounded],
          height:
            shape === LOADING_SKELETON_SHAPE.SECTION
              ? SKELETON_SECTION_HEIGHT
              : height,
          width
        }
      ]}
    >
      <Animated.View
        style={[skeletonShimmerStyles.shimmer, animatedStyle]}
      >
        <Gradient
          colors={[
            SKELETON_SHIMMER_START,
            shimmerMid,
            SKELETON_SHIMMER_END
          ]}
          end={{ x: 1, y: 0 }}
          start={{ x: 0, y: 0 }}
          style={skeletonShimmerStyles.shimmer}
        />
      </Animated.View>
    </View>
  )
}
