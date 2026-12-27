import type { JSX } from 'react'

import { ICON_FRAME } from '@/components/ui/Icon/Icon.constant'
import {
  GOOGLE_GLYPH_DEFAULT_SIZE,
  GOOGLE_GLYPH_PATHS,
  GOOGLE_GLYPH_VIEW_BOX
} from '@/components/ui/SocialAuthButton/GoogleGlyph.constant'
import type { IGoogleGlyphProps } from '@/components/ui/SocialAuthButton/SocialAuthButton.type'

/** SVG replica of the Google 'G' brand mark. Colors from GoogleGlyph.constant.ts. */
export const GoogleGlyph = ({
  size = GOOGLE_GLYPH_DEFAULT_SIZE
}: IGoogleGlyphProps): JSX.Element => (
  <svg
    aria-hidden="true"
    height={size}
    viewBox={GOOGLE_GLYPH_VIEW_BOX}
    width={size}
    xmlns={ICON_FRAME.XMLNS}
  >
    {GOOGLE_GLYPH_PATHS.map(({ d, fill }) => (
      <path d={d} fill={fill} key={d} />
    ))}
  </svg>
)
