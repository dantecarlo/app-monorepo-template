import { tv } from '@/components/ui/variants.helper'

export const listRowVariants = tv({
  base: 'flex items-center gap-3 px-4 py-3 border-t border-divider first:border-t-0'
})

export const LIST_ROW_SLOT = 'flex-none'

export const LIST_ROW_BODY = 'flex-1 min-w-0'

export const LIST_ROW_TITLE =
  'text-body font-body text-text-primary truncate'

export const LIST_ROW_SUBTITLE =
  'text-caption font-body text-text-secondary truncate mt-0.5'

export const listRowInteractiveVariants = tv({
  base: 'w-full text-left cursor-pointer hover:bg-neutral-tint transition-colors'
})
