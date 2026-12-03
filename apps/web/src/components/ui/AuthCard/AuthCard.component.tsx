import type { JSX } from 'react'

import {
  AUTH_CARD_BRAND_LABEL_CLASS,
  AUTH_CARD_FORM_CLASS,
  AUTH_CARD_HEADER_CLASS,
  AUTH_CARD_ROOT_CLASS,
  AUTH_CARD_SUBTITLE_CLASS,
  AUTH_CARD_TITLE_CLASS
} from '@/components/ui/AuthCard/AuthCard.style'
import type { IAuthCardProps } from '@/components/ui/AuthCard/AuthCard.type'
import { GlassCard } from '@/components/ui/GlassCard/GlassCard.component'
import { Logo } from '@/components/ui/Logo/Logo.component'

/**
 * The look of a sign-in screen: the project name and logo mark, a title and
 * subtitle, and the glass card that holds the form. The `logo` slot overrides
 * the default brandLabel-driven Logo when a project supplies a custom mark.
 * AuthTemplate positions it on the screen.
 */
export const AuthCard = ({
  brandLabel,
  children,
  logo,
  subtitle,
  title
}: IAuthCardProps): JSX.Element => (
  <div className={AUTH_CARD_ROOT_CLASS}>
    <div className={AUTH_CARD_HEADER_CLASS}>
      {logo ?? <Logo brandLabel={brandLabel} />}
      <p className={AUTH_CARD_BRAND_LABEL_CLASS}>{brandLabel}</p>
      <h1 className={AUTH_CARD_TITLE_CLASS}>{title}</h1>
      {subtitle !== undefined && (
        <p className={AUTH_CARD_SUBTITLE_CLASS}>{subtitle}</p>
      )}
    </div>

    <GlassCard className={AUTH_CARD_FORM_CLASS}>{children}</GlassCard>
  </div>
)
