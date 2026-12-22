import { View } from 'react-native'
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop
} from 'react-native-svg'

import {
  DEFAULT_LOGO_SIZE,
  LOGO_GRADIENT_FROM,
  LOGO_GRADIENT_TO,
  LOGO_MARK_COLOR,
  LOGO_MARK_PATH,
  LOGO_MARK_STROKE_WIDTH,
  LOGO_RADIUS,
  LOGO_VIEW_BOX
} from '@/components/ui/Logo/Logo.constant'
import {
  LOGO_GRADIENT_AXIS,
  LOGO_GRADIENT_END,
  LOGO_GRADIENT_ID,
  LOGO_GRADIENT_START,
  LOGO_MARK_FRAME,
  LOGO_TILE_FILL
} from '@/components/ui/Logo/Logo.constant'
import { logoStyles as styles } from '@/components/ui/Logo/Logo.style'
import type { ILogoProps } from '@/components/ui/Logo/Logo.type'
import { useLogo } from '@/components/ui/Logo/useLogo.hook'
import { Text } from '@/components/ui/Text/Text.component'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

/**
 * Generic brand mark: renders the per-project SVG asset placeholder when
 * present and falls back to a brandLabel wordmark when the slot is empty.
 */
export const Logo = ({
  brandLabel,
  hasAsset = true,
  size = DEFAULT_LOGO_SIZE
}: ILogoProps) => {
  const { t } = useAppTranslator()
  const { showWordmark } = useLogo({ hasAsset })
  const altLabel = t({
    key: 'auth.logo.label',
    params: { name: brandLabel }
  })

  if (showWordmark) {
    return (
      <View
        accessibilityLabel={altLabel}
        accessibilityRole="image"
        style={[
          styles.wordmark,
          { backgroundColor: LOGO_GRADIENT_TO, height: size }
        ]}
      >
        <Text style={[styles.wordmarkText, { color: LOGO_MARK_COLOR }]}>
          {brandLabel}
        </Text>
      </View>
    )
  }

  return (
    <Svg
      accessibilityLabel={altLabel}
      accessibilityRole="image"
      height={size}
      viewBox={LOGO_VIEW_BOX}
      width={size}
    >
      <Defs>
        <LinearGradient
          id={LOGO_GRADIENT_ID}
          x1={LOGO_GRADIENT_AXIS.x1}
          x2={LOGO_GRADIENT_AXIS.x2}
          y1={LOGO_GRADIENT_AXIS.y1}
          y2={LOGO_GRADIENT_AXIS.y2}
        >
          <Stop
            offset={LOGO_GRADIENT_START}
            stopColor={LOGO_GRADIENT_FROM}
          />
          <Stop offset={LOGO_GRADIENT_END} stopColor={LOGO_GRADIENT_TO} />
        </LinearGradient>
      </Defs>
      <Rect
        fill={LOGO_TILE_FILL}
        height={size}
        rx={LOGO_RADIUS}
        width={size}
      />
      <Path
        d={LOGO_MARK_PATH}
        fill={LOGO_MARK_FRAME.FILL}
        stroke={LOGO_MARK_COLOR}
        strokeLinecap={LOGO_MARK_FRAME.LINE_CAP}
        strokeLinejoin={LOGO_MARK_FRAME.LINE_JOIN}
        strokeWidth={LOGO_MARK_STROKE_WIDTH}
      />
    </Svg>
  )
}
