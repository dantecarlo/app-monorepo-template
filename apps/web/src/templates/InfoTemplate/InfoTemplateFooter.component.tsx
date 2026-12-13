import type { IInfoTemplateFooterContract } from '@app/ui-contracts'
import type { JSX } from 'react'

import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { INFO_TEMPLATE } from '@/templates/InfoTemplate/InfoTemplate.style'
import * as ScreenTemplate from '@/templates/ScreenTemplate'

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
