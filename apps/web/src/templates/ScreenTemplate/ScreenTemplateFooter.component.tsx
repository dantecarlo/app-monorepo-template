import { ScreenFooterVariantEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'
import { SCREEN_TEMPLATE } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateFooterPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'

export const ScreenTemplateFooter = ({
  children,
  variant = ScreenFooterVariantEnum.DOCKED
}: ScreenTemplateFooterPropsType): JSX.Element =>
  variant === ScreenFooterVariantEnum.FLOATING ? (
    <div className={SCREEN_TEMPLATE.FOOTER_FLOATING}>
      <div className={SCREEN_TEMPLATE.FOOTER_FLOATING_ITEM}>
        {children}
      </div>
    </div>
  ) : (
    <div className={SCREEN_TEMPLATE.FOOTER_DOCKED}>
      <ScreenFooter>{children}</ScreenFooter>
    </div>
  )
