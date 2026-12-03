import { tv } from '@/components/ui/variants.helper'

// The surface a screen renders on: it fills the viewport and paints the base
// background, which flips with the theme. safeArea pads it clear of the
// device's notch and home indicator.
export const screenVariants = tv({
  base: 'relative min-h-screen bg-bg-base',
  variants: {
    safeArea: {
      true: 'safe-area'
    }
  }
})
