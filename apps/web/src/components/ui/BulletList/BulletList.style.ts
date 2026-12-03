import { tv } from '@/components/ui/variants.helper'

// Short statements in one list, each behind the accent's disc.
export const bulletListVariants = tv({
  slots: {
    item: 'text-body font-body text-text-primary',
    root: 'flex list-outside list-disc flex-col gap-2 pl-5 marker:text-accent-text'
  }
})
