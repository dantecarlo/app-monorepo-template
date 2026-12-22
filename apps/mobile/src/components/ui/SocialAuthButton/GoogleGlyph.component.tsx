import Svg, { Path } from 'react-native-svg'

import {
  GOOGLE_GLYPH_DEFAULT_SIZE,
  GOOGLE_GLYPH_PATHS,
  GOOGLE_GLYPH_VIEW_BOX
} from '@/components/ui/SocialAuthButton/GoogleGlyph.constant'
import type { IGoogleGlyphProps } from '@/components/ui/SocialAuthButton/SocialAuthButton.type'

/** SVG replica of the Google 'G' brand mark. Colors from GoogleGlyph.constant.ts. */
export const GoogleGlyph = ({
  size = GOOGLE_GLYPH_DEFAULT_SIZE
}: IGoogleGlyphProps) => (
  <Svg
    accessible={false}
    height={size}
    viewBox={GOOGLE_GLYPH_VIEW_BOX}
    width={size}
  >
    {GOOGLE_GLYPH_PATHS.map(({ d, fill }) => (
      <Path d={d} fill={fill} key={d} />
    ))}
  </Svg>
)
