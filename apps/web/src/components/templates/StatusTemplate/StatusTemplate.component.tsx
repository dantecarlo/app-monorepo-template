import type { JSX } from 'react'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import type { IStatusTemplateProps } from '@/components/templates/StatusTemplate/StatusTemplate.type'
import { Button } from '@/components/ui/Button'
import { StatusMessage } from '@/components/ui/StatusMessage'

export const StatusTemplate = ({
  illustration,
  message,
  primaryAction,
  secondaryAction,
  title,
  tone
}: IStatusTemplateProps): JSX.Element => (
  <ScreenTemplate.Root>
    <ScreenTemplate.Content>
      <StatusMessage
        illustration={illustration}
        message={message}
        primaryAction={
          <Button fullWidth onClick={primaryAction.onPress}>
            {primaryAction.label}
          </Button>
        }
        secondaryAction={
          secondaryAction === undefined ? undefined : (
            <Button
              fullWidth
              onClick={secondaryAction.onPress}
              variant="ghost"
            >
              {secondaryAction.label}
            </Button>
          )
        }
        title={title}
        tone={tone}
      />
    </ScreenTemplate.Content>
  </ScreenTemplate.Root>
)
