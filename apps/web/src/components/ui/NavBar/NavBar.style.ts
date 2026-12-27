import { tv } from '@/components/ui/variants.helper'

export const NAV_BAR_PILL =
  'glass-card flex items-center gap-1 px-3 py-2 rounded-full'

// An item of the bar, the active one tinted.
export const navBarItemVariants = tv({
  base: 'flex flex-col items-center gap-0.5 px-3 py-2 rounded-full transition-colors',
  variants: {
    active: {
      false: 'text-text-tertiary hover:text-text-secondary',
      true: 'text-accent-text bg-accent-tint'
    }
  }
})

export const NAV_BAR_ICON = 'text-nav-icon leading-none'

export const NAV_BAR_LABEL = 'text-caption font-body leading-none'
