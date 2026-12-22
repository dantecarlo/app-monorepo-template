import { describe, expect, expectTypeOf, test } from 'vitest'

import {
  LOADING_SKELETON_ROUNDED,
  LOADING_SKELETON_SHAPE
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'
import { loadingSkeletonVariants } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.style'
import type {
  ILoadingSkeletonProps,
  LoadingSkeletonRoundedType,
  LoadingSkeletonShapeType
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('LoadingSkeleton constants', () => {
  test('its variant unions are the variants of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof loadingSkeletonVariants>
    >().toEqualTypeOf<{
      rounded: LoadingSkeletonRoundedType
      shape: LoadingSkeletonShapeType
    }>()
    expectTypeOf<ILoadingSkeletonProps['rounded']>().toEqualTypeOf<
      LoadingSkeletonRoundedType | undefined
    >()
    expect(Object.values(LOADING_SKELETON_ROUNDED)).toEqual(
      Object.keys(loadingSkeletonVariants.variants.rounded)
    )
    expect(Object.values(LOADING_SKELETON_SHAPE)).toEqual(
      Object.keys(loadingSkeletonVariants.variants.shape)
    )
  })
})
