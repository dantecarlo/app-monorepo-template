import { THEME, type ThemeEnumType } from '@app/tokens'
import type { BlurTint } from 'expo-blur'

import type {
  GlassCardPaddingType,
  GlassCardRadiusType
} from '@/components/ui/GlassCard/GlassCard.type'

export const GLASS_CARD_BLUR_INTENSITY = 60

// The blur's tint under each theme: the glass surfaces read it.
export const BLUR_TINT_BY_THEME = {
  [THEME.DARK]: 'dark',
  [THEME.LIGHT]: 'light'
} as const satisfies Record<ThemeEnumType, BlurTint>

// The options of the block's padding and radius, by name: a call site passes a
// member, and each is one of its style map's keys.
export const GLASS_CARD_PADDING = {
  LG: 'lg',
  MD: 'md',
  NONE: 'none'
} as const satisfies Record<string, GlassCardPaddingType>

export const GLASS_CARD_RADIUS = {
  LG: 'lg',
  XL: 'xl'
} as const satisfies Record<string, GlassCardRadiusType>
