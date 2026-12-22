import { THEME, type ThemeEnumType } from '@app/tokens'
import type { BlurTint } from 'expo-blur'

export const GLASS_CARD_BLUR_INTENSITY = 60

// The blur's tint under each theme: the glass surfaces read it.
export const BLUR_TINT_BY_THEME = {
  [THEME.DARK]: 'dark',
  [THEME.LIGHT]: 'light'
} as const satisfies Record<ThemeEnumType, BlurTint>
