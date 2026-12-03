import { ScreenFooterVariantEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateFooterPropsType } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'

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
