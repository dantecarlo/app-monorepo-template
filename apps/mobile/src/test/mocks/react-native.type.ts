import type { ReactNode } from 'react'

export interface ITextInputProps {
  accessibilityLabel?: string
  onChangeText?: (text: string) => void
  placeholder?: string
  secureTextEntry?: boolean
  value?: string
}

export interface IHostProps {
  accessibilityLabel?: string
  accessibilityRole?: string
  children?: ReactNode
  contentContainerStyle?: unknown
  onPress?: () => void
  onScroll?: (event: {
    nativeEvent: { contentOffset: { y: number } }
  }) => void
  refreshControl?: ReactNode
  style?: unknown
}
