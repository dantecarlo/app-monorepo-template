import { RADIUS } from '@app/tokens'
import { StyleSheet } from 'react-native'

import {
  createThemedStyles,
  createThemedValues
} from '@/lib/theme/createThemedStyles.helper'

export const SKELETON_SHIMMER_START = 'transparent'
export const SKELETON_SHIMMER_END = 'transparent'

// The highlight that sweeps across the placeholder, per theme.
export const skeletonShimmerMid = createThemedValues({
  build: ({ palette }) => palette.glass.stroke
})

export const SHIMMER_DURATION = 1200
export const SHIMMER_TRANSLATE_RANGE = 200
export const SHIMMER_START_VALUE = -1
export const SHIMMER_REPEAT_FOREVER = -1

export const ROUNDED_BY_VARIANT = {
  full: RADIUS.full,
  lg: RADIUS.lg,
  md: RADIUS.md,
  sm: RADIUS.sm
} as const

// A bar is sized by its props; a section fills its section's width.
export const SKELETON_SECTION_HEIGHT = 160

export const loadingSkeletonStyles = createThemedStyles({
  build: ({ palette }) => ({
    root: {
      backgroundColor: palette.glass.fill,
      overflow: 'hidden'
    }
  })
})

export const skeletonShimmerStyles = StyleSheet.create({
  shimmer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0
  }
})

// A bar fills the width of its row unless its caller sets one.
export const SKELETON_DEFAULT_WIDTH = '100%'
