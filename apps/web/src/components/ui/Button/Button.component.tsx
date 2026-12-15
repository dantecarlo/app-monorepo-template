import { buttonVariants } from '@/components/ui/Button/Button.style'
import type { IButtonProps } from '@/components/ui/Button/Button.type'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const Button = ({
  children,
  disabled,
  fullWidth,
  isLoading,
  onClick,
  size,
  type,
  variant
}: IButtonProps) => {
  const { t } = useAppTranslator()

  return (
    <button
      aria-busy={isLoading}
      className={buttonVariants({
        fullWidth,
        size,
        variant
      })}
      disabled={disabled ?? isLoading}
      onClick={onClick}
      type={type}
    >
      {isLoading ? (
        <>
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
          <span className="sr-only">{t({ key: 'common.loading' })}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
