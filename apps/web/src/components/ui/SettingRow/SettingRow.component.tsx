import type { JSX } from 'react'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { SETTING_ROW_CHEVRON_SIZE } from '@/components/ui/SettingRow/SettingRow.constant'
import {
  SETTING_ROW_BODY,
  SETTING_ROW_LABEL,
  SETTING_ROW_LEADING,
  SETTING_ROW_SUBTITLE,
  SETTING_ROW_TRAILING,
  SETTING_ROW_VALUE,
  settingRowVariants
} from '@/components/ui/SettingRow/SettingRow.style'
import type { ISettingRowProps } from '@/components/ui/SettingRow/SettingRow.type'

/**
 * Settings list row: leading slot + label/subtitle + trailing value/control
 * or chevron when the row is interactive. Pass `control` to override the
 * value/chevron area with a custom element (e.g. Toggle, StatusBadge).
 */
export const SettingRow = ({
  control,
  isFirst = false,
  label,
  leading,
  onClick,
  subtitle,
  value
}: ISettingRowProps): JSX.Element => {
  const rootClass = settingRowVariants({
    first: isFirst,
    interactive: onClick !== undefined
  })

  const trailing = (() => {
    if (control !== undefined) return control
    if (value !== undefined)
      return <span className={SETTING_ROW_VALUE}>{value}</span>
    if (onClick !== undefined)
      return (
        <Icon
          decorative
          name={ICON_NAME.CHEVRON_RIGHT}
          size={SETTING_ROW_CHEVRON_SIZE}
        />
      )
    return null
  })()

  const inner = (
    <>
      {leading !== undefined && (
        <div className={SETTING_ROW_LEADING}>{leading}</div>
      )}
      <div className={SETTING_ROW_BODY}>
        <p className={SETTING_ROW_LABEL}>{label}</p>
        {subtitle !== undefined && (
          <p className={SETTING_ROW_SUBTITLE}>{subtitle}</p>
        )}
      </div>
      {trailing !== null && (
        <div className={SETTING_ROW_TRAILING}>{trailing}</div>
      )}
    </>
  )

  if (onClick !== undefined) {
    return (
      <button className={rootClass} onClick={onClick} type="button">
        {inner}
      </button>
    )
  }

  return <div className={rootClass}>{inner}</div>
}
