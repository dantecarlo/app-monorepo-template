import type {
  AvatarSizeType,
  AvatarVariantType
} from '@/components/ui/Avatar/Avatar.type'

export const AVATAR_DEFAULT_SIZE: AvatarSizeType = 36

export const AVATAR_SIZES = [28, 36, 44] as const

export const AVATAR_FONT_SIZES: Record<AvatarSizeType, number> = {
  28: 10,
  36: 13,
  44: 16
}

// The options of the block's variant, by name: a call site passes a member.
export const AVATAR_VARIANT = {
  ACCENT: 'accent',
  GLASS: 'glass',
  NEUTRAL: 'neutral'
} as const satisfies Record<string, AvatarVariantType>
