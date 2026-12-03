import { tv } from '@/components/ui/variants.helper'

export const loadingSkeletonVariants = tv({
  defaultVariants: {
    rounded: 'md',
    shape: 'bar'
  },
  slots: {
    root: 'relative overflow-hidden bg-neutral-tint',
    shimmer: 'absolute inset-0 animate-shimmer'
  },
  variants: {
    rounded: {
      full: { root: 'rounded-full' },
      lg: { root: 'rounded-lg' },
      md: { root: 'rounded-md' },
      sm: { root: 'rounded-sm' }
    },
    shape: {
      bar: {},
      section: { root: 'h-40 w-full' }
    }
  }
})
