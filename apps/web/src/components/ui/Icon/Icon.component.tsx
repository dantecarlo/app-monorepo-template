import type { JSX } from 'react'

import {
  DEFAULT_ICON_SIZE,
  ICON_FRAME,
  ICON_PATHS,
  STROKE_WIDTH
} from '@/components/ui/Icon/Icon.constant'
import type { IIconProps } from '@/components/ui/Icon/Icon.type'

export type { IconNameType } from '@/components/ui/Icon/Icon.type'

export const Icon = ({
  color = ICON_FRAME.COLOR,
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
      fill={ICON_FRAME.FILL}
      height={size}
      role={decorative ? undefined : 'img'}
      stroke={color}
      strokeLinecap={ICON_FRAME.LINE_CAP}
      strokeLinejoin={ICON_FRAME.LINE_JOIN}
      strokeWidth={STROKE_WIDTH}
      viewBox={ICON_FRAME.VIEW_BOX}
      width={size}
      xmlns={ICON_FRAME.XMLNS}
    >
      <path d={path} />
    </svg>
  )
}
