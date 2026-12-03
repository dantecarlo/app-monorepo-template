import { ScreenContentVariantEnum } from '@app/ui-contracts'
import type { JSX } from 'react'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { STATUS_TEMPLATE_MESSAGE_TONE } from '@/components/templates/StatusTemplate/StatusTemplate.constant'
import { STATUS_TEMPLATE } from '@/components/templates/StatusTemplate/StatusTemplate.style'
import type { StatusTemplatePropsType } from '@/components/templates/StatusTemplate/StatusTemplate.type'
import { Button } from '@/components/ui/Button'
import { StatusMessage } from '@/components/ui/StatusMessage'

// No header: a status screen offers its actions, and a wall no way back.
export const StatusTemplate = ({
  illustration,
  message,
  primaryAction,
  secondaryAction,
  title,
  tone
}: StatusTemplatePropsType): JSX.Element => (
  <ScreenTemplate.Root>
    <ScreenTemplate.Content variant={ScreenContentVariantEnum.STATIC}>
      <div className={STATUS_TEMPLATE.BODY}>
        <StatusMessage
          illustration={illustration}
          message={message}
          title={title}
          tone={STATUS_TEMPLATE_MESSAGE_TONE[tone]}
        />
      </div>
    </ScreenTemplate.Content>
    <ScreenTemplate.Footer>
      <div className={STATUS_TEMPLATE.ACTIONS}>
        <Button fullWidth onClick={primaryAction.onPress}>
          {primaryAction.label}
        </Button>
        {secondaryAction === undefined ? null : (
          <Button
            fullWidth
            onClick={secondaryAction.onPress}
            variant="ghost"
          >
            {secondaryAction.label}
          </Button>
        )}
      </div>
    </ScreenTemplate.Footer>
  </ScreenTemplate.Root>
)
