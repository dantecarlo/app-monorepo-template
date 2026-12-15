import type { AVATAR_SIZES } from '@/components/ui/Avatar/Avatar.constant'
import type { avatarVariantColors } from '@/components/ui/Avatar/Avatar.style'

export type AvatarSizeType = (typeof AVATAR_SIZES)[number]

export type AvatarVariantType = keyof (typeof avatarVariantColors)['dark']

export interface IAvatarProps {
  initials: string
  size?: AvatarSizeType
  variant?: AvatarVariantType
}
