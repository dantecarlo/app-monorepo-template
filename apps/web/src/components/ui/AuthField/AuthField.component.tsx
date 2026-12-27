import type { JSX } from 'react'

import { AUTH_FIELD_ICON_SIZE } from '@/components/ui/AuthField/AuthField.constant'
import {
  AUTH_FIELD_ERROR_CLASS,
  AUTH_FIELD_HELPER_CLASS,
  AUTH_FIELD_INPUT_CLASS,
  AUTH_FIELD_LABEL_CLASS,
  AUTH_FIELD_REVEAL_BUTTON_CLASS,
  AUTH_FIELD_ROOT_CLASS
} from '@/components/ui/AuthField/AuthField.style'
import type { IAuthFieldProps } from '@/components/ui/AuthField/AuthField.type'
import { useAuthField } from '@/components/ui/AuthField/useAuthField.hook'
import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'

/**
 * Glass labeled text field. Password reveal toggle is i18n-decoupled via props.
 * The input type is always the one the hook resolves, so a password stays
 * masked whatever type a caller hands it. The block also tells assistive
 * technology about its error and its helper text: no caller has to.
 */
export const AuthField = ({
  autoComplete,
  helperText,
  hidePasswordLabel,
  id,
  isError = false,
  isPassword = false,
  label,
  onChange,
  placeholder,
  showPasswordLabel,
  type,
  value
}: IAuthFieldProps): JSX.Element => {
  const {
    helperId,
    inputType,
    labelId,
    onTogglePassword,
    showPassword,
    wrapperClass
  } = useAuthField({
    hasHelper: helperText !== undefined,
    hasLabel: label !== undefined,
    id,
    isError,
    isPassword,
    type
  })

  return (
    <div className={AUTH_FIELD_ROOT_CLASS}>
      {label !== undefined && (
        <label
          className={AUTH_FIELD_LABEL_CLASS}
          htmlFor={id}
          id={labelId}
        >
          {label}
        </label>
      )}
      <div className={wrapperClass}>
        <input
          aria-describedby={helperId}
          aria-invalid={isError}
          aria-labelledby={labelId}
          autoComplete={autoComplete}
          className={AUTH_FIELD_INPUT_CLASS}
          id={id}
          onChange={onChange}
          placeholder={placeholder}
          type={inputType}
          value={value}
        />
        {isPassword === true && (
          <button
            aria-label={
              showPassword ? hidePasswordLabel : showPasswordLabel
            }
            className={AUTH_FIELD_REVEAL_BUTTON_CLASS}
            onClick={onTogglePassword}
            type="button"
          >
            <Icon
              decorative
              name={showPassword ? ICON_NAME.EYE_OFF : ICON_NAME.EYE}
              size={AUTH_FIELD_ICON_SIZE}
            />
          </button>
        )}
      </div>
      {helperText !== undefined && (
        <p
          className={
            isError ? AUTH_FIELD_ERROR_CLASS : AUTH_FIELD_HELPER_CLASS
          }
          id={helperId}
        >
          {helperText}
        </p>
      )}
    </div>
  )
}
