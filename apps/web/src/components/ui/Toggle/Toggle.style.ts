import { tv } from '@/components/ui/variants.helper'

// The track and the knob of the switch, each on or off.
export const toggleTrackVariants = tv({
  base: 'relative inline-flex h-5.75 w-10 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50',
  variants: {
    checked: {
      false: 'bg-neutral-tint',
      true: 'bg-accent shadow-accent-glow'
    }
  }
})

export const toggleKnobVariants = tv({
  base: 'pointer-events-none absolute top-knob-inset inline-block size-4.5 rounded-full shadow-card transition-transform',
  variants: {
    checked: {
      false: 'translate-x-knob-inset bg-knob-off',
      true: 'translate-x-4.25 bg-knob-on'
    }
  }
})
