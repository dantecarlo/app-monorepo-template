import { tv } from '@/components/ui/variants.helper'

// The equal-width slots keep the title centred whichever side has a control.
export const screenHeaderVariants = tv({
  slots: {
    root: 'flex items-center justify-between px-4 py-3',
    slot: 'flex w-10 flex-none items-center',
    title:
      'flex-1 truncate text-center font-display text-heading font-semibold text-text-primary'
  },
  variants: {
    elevated: {
      true: { root: 'bg-bg-raised shadow-card' }
    }
  }
})
