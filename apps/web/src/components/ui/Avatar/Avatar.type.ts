import type {
  AVATAR_SIZES,
  AVATAR_VARIANT
} from '@/components/ui/Avatar/Avatar.constant'

export type AvatarSizeType = (typeof AVATAR_SIZES)[number]

export type AvatarVariantType =
  (typeof AVATAR_VARIANT)[keyof typeof AVATAR_VARIANT]

export interface IAvatarProps {
  className?: string
  initials: string
  size?: AvatarSizeType
  variant?: AvatarVariantType
}
