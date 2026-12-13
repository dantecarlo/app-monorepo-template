import { chipVariants } from '@/components/ui/Chip/Chip.style'
import type { IChipProps } from '@/components/ui/Chip/Chip.type'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const Chip = ({ children, variant, withDot }: IChipProps) => {
  return (
    <span className={chipVariants({ variant })}>
      {withDot === true && (
        <span
          aria-hidden="true"
          className="size-1.75 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  )
}
