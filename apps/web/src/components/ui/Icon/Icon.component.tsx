import type { JSX } from 'react'

import {
  DEFAULT_ICON_SIZE,
  ICON_PATHS,
  STROKE_WIDTH
} from '@/components/ui/Icon/Icon.constant'
import type { IIconProps } from '@/components/ui/Icon/Icon.type'

export type { IconNameType } from '@/components/ui/Icon/Icon.constant'

export const Icon = ({
  color = 'currentColor',
  decorative = true,
  label,
  name,
  size = DEFAULT_ICON_SIZE
}: IIconProps): JSX.Element => {
  const path = ICON_PATHS[name]

  return (
    <svg
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : label}
      fill="none"
      height={size}
      role={decorative ? undefined : 'img'}
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={STROKE_WIDTH}
      viewBox="0 0 24 24"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={path} />
    </svg>
  )
}
