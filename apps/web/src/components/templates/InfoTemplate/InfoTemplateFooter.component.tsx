import type { IInfoTemplateFooterContract } from '@app/ui-contracts'
import type { JSX } from 'react'

import { INFO_TEMPLATE } from '@/components/templates/InfoTemplate/InfoTemplate.style'
import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'

// The docked footer: the primary action over the meta line.
export const InfoTemplateFooter = ({
  meta,
  primaryAction
}: IInfoTemplateFooterContract): JSX.Element => (
  <ScreenTemplate.Footer>
    <div className={INFO_TEMPLATE.FOOTER}>
      {primaryAction === undefined ? null : (
        <Button fullWidth onClick={primaryAction.onPress}>
          {primaryAction.label}
        </Button>
      )}
      {meta === undefined ? null : (
        <Text tone="tertiary" variant="caption">
          {meta}
        </Text>
      )}
    </div>
  </ScreenTemplate.Footer>
)
