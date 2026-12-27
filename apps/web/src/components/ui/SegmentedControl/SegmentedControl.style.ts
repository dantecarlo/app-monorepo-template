import { tv } from '@/components/ui/variants.helper'

export const SEGMENTED_CONTROL_TRACK =
  'glass-card inline-flex rounded-full p-1 gap-1'

// A segment, the active one tinted.
export const segmentVariants = tv({
  base: 'px-3 py-1.5 rounded-full text-label font-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
  variants: {
    active: {
      false: 'text-text-secondary hover:text-text-primary',
      true: 'bg-accent-tint text-accent-text'
    }
  }
})
