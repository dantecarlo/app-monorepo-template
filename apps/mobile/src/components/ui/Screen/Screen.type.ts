import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

export interface IScreenProps {
  children: ReactNode
  /** Pads the surface clear of the device's notch and home indicator. */
  safeArea?: boolean
  /** Positioning only, such as centring the content. */
  style?: StyleProp<ViewStyle>
}
