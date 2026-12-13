import { useState } from 'react'

import { authFieldStyles } from '@/components/ui/AuthField/AuthField.style'
import type {
  IUseAuthFieldParams,
  IUseAuthFieldResult
} from '@/components/ui/AuthField/AuthField.type'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Owns the AuthField's focus + password-reveal state and the derived wrapper
 * style + secureTextEntry flag. Keeps the component render-only (code-standards:
 * logic-in-hook).
 */
export const useAuthField = ({
  isError,
  isPassword
}: IUseAuthFieldParams): IUseAuthFieldResult => {
  const styles = useThemedStyles({ styles: authFieldStyles })

  const [showPassword, setShowPassword] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  const wrapperStyle = [
    styles.wrapper,
    isFocused && !isError ? styles.wrapperFocused : undefined,
    isError ? styles.wrapperError : undefined
  ]

  const secureEntry = isPassword ? !showPassword : false

  const onBlur = () => setIsFocused(false)
  const onFocus = () => setIsFocused(true)
  const onTogglePassword = () => setShowPassword(!showPassword)

  return {
    onBlur,
    onFocus,
    onTogglePassword,
    secureEntry,
    showPassword,
    wrapperStyle
  }
}
