import { Platform } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import {
  DEFAULT_ICON_SIZE,
  ICON_FRAME,
  ICON_PATHS,
  NATIVE_PLATFORMS,
  STROKE_WIDTH
} from '@/components/ui/Icon/Icon.constant'
import type { IIconProps } from '@/components/ui/Icon/Icon.type'
import { useThemeTokens } from '@/lib/theme/useThemeTokens.hook'

export type { IconNameType } from '@/components/ui/Icon/Icon.type'

export const Icon = ({
  color,
  decorative = true,
  label,
  name,
  size = DEFAULT_ICON_SIZE
}: IIconProps) => {
  const { colors: palette } = useThemeTokens()
  const path = ICON_PATHS[name]

  const isNative = NATIVE_PLATFORMS.includes(Platform.OS)
  const isLabelled = isNative && !decorative

  return (
    <Svg
      accessibilityLabel={isLabelled ? label : undefined}
      accessibilityRole={isLabelled ? 'image' : undefined}
      accessible={isNative ? !decorative : undefined}
      fill={ICON_FRAME.FILL}
      height={size}
      stroke={color ?? palette.text.primary}
      strokeLinecap={ICON_FRAME.LINE_CAP}
      strokeLinejoin={ICON_FRAME.LINE_JOIN}
      strokeWidth={STROKE_WIDTH}
      viewBox={ICON_FRAME.VIEW_BOX}
      width={size}
    >
      <Path d={path} />
    </Svg>
  )
}
