import { tv } from '@/components/ui/variants.helper'

// The row, without its top rule when it is the first, and with a hover when
// it is pressable.
export const settingRowVariants = tv({
  base: 'flex items-center gap-3 px-4 py-3 border-t border-divider',
  variants: {
    first: { false: '', true: 'border-t-0' },
    interactive: {
      false: '',
      true: 'w-full text-left cursor-pointer hover:bg-neutral-tint transition-colors'
    }
  }
})

export const SETTING_ROW_LEADING = 'flex-none'

export const SETTING_ROW_BODY = 'flex-1 min-w-0'

export const SETTING_ROW_TRAILING = 'flex-none flex items-center'

export const SETTING_ROW_LABEL = 'text-body font-body text-text-primary'

export const SETTING_ROW_SUBTITLE =
  'text-caption font-body text-text-secondary mt-0.5'

export const SETTING_ROW_VALUE = 'text-body font-body text-text-secondary'
