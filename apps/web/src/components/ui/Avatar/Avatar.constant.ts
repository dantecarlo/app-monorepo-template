import type { AvatarSizeType } from '@/components/ui/Avatar/Avatar.type'

export const AVATAR_DEFAULT_SIZE: AvatarSizeType = 36

export const AVATAR_SIZES = [28, 36, 44] as const

// The option names of the avatar's variant; the type file derives the props'
// union from them, and a test holds them and the sizes to its tv config.
export const AVATAR_VARIANT = {
  ACCENT: 'accent',
  GLASS: 'glass',
  NEUTRAL: 'neutral'
} as const
