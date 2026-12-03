export interface IGoogleGlyphProps {
  size?: number
}

export interface ISocialAuthButtonProps {
  disabled?: boolean
  isLoading?: boolean
  label: string
  /** Shown in place of the label while the sign-in runs. */
  loadingLabel: string
  onPress?: () => void
}
