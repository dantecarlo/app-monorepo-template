import type {
  AVATAR_SIZES,
  AVATAR_VARIANT_VARIANTS
} from '@/components/ui/Avatar/Avatar.constant'

export type AvatarSizeType = (typeof AVATAR_SIZES)[number]

export type AvatarVariantType = (typeof AVATAR_VARIANT_VARIANTS)[number]

export interface IAvatarProps {
  className?: string
  initials: string
  size?: AvatarSizeType
  variant?: AvatarVariantType
}
