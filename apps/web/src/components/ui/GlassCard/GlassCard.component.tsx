import { glassCardVariants } from '@/components/ui/GlassCard/GlassCard.style'
import type { IGlassCardProps } from '@/components/ui/GlassCard/GlassCard.type'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const GlassCard = ({
  'aria-label': ariaLabel,
  children,
  className,
  padding,
  radius
}: IGlassCardProps) => {
  return (
    <div
      aria-label={ariaLabel}
      className={glassCardVariants({ class: className, padding, radius })}
    >
      {children}
    </div>
  )
}
