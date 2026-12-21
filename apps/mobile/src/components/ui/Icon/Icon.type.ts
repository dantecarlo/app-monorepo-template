export type IconNameType =
  | 'alert-circle'
  | 'arrow-left'
  | 'arrow-right'
  | 'bell'
  | 'check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'edit'
  | 'eye'
  | 'eye-off'
  | 'filter'
  | 'home'
  | 'info'
  | 'logout'
  | 'search'
  | 'settings'
  | 'user'

export interface IIconProps {
  color?: string
  decorative?: boolean
  label?: string
  name: IconNameType
  size?: number
}
