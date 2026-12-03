import { tv } from '@/components/ui/variants.helper'

export const statusMessageVariants = tv({
  slots: {
    actions: 'mt-2 flex flex-col items-center gap-3',
    container:
      'glass-card flex flex-col items-center gap-4 rounded-xl p-8 text-center',
    illustration:
      'flex h-16 w-16 items-center justify-center rounded-full',
    message: 'text-body font-body text-text-secondary',
    title: 'text-heading font-display text-text-primary'
  },
  variants: {
    tone: {
      empty: { illustration: 'bg-neutral-tint text-text-secondary' },
      error: { illustration: 'bg-danger-tint text-danger-text' },
      info: { illustration: 'bg-accent-tint text-accent-text' },
      success: { illustration: 'bg-success-tint text-success-text' },
      wall: { illustration: 'bg-warning-tint text-warning-text' }
    }
  }
})
