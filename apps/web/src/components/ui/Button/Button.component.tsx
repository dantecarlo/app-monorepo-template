import {
  BUTTON_LOADING_LABEL,
  BUTTON_SPINNER,
  buttonVariants
} from '@/components/ui/Button/Button.style'
import type { IButtonProps } from '@/components/ui/Button/Button.type'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const Button = ({
  'aria-controls': ariaControls,
  'aria-describedby': ariaDescribedBy,
  'aria-expanded': ariaExpanded,
  'aria-haspopup': ariaHasPopup,
  'aria-pressed': ariaPressed,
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
      aria-controls={ariaControls}
      aria-describedby={ariaDescribedBy}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHasPopup}
      aria-pressed={ariaPressed}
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
          <span aria-hidden="true" className={BUTTON_SPINNER} />
          <span className={BUTTON_LOADING_LABEL}>
            {t({ key: 'common.loading' })}
          </span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
