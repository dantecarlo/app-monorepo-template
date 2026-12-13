import { ScreenContentVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { StatusMessage } from '@/components/ui/StatusMessage'
import * as ScreenTemplate from '@/templates/ScreenTemplate'
import { STATUS_TEMPLATE_MESSAGE_TONE } from '@/templates/StatusTemplate/StatusTemplate.constant'
import { STATUS_TEMPLATE_STYLES as styles } from '@/templates/StatusTemplate/StatusTemplate.style'
import type { StatusTemplatePropsType } from '@/templates/StatusTemplate/StatusTemplate.type'

// No header: a status screen offers its actions, and a wall no way back.
export const StatusTemplate = ({
  illustration,
  message,
  primaryAction,
  secondaryAction,
  title,
  tone
}: StatusTemplatePropsType) => (
  <ScreenTemplate.Root safeArea>
    <ScreenTemplate.Content variant={ScreenContentVariantEnum.STATIC}>
      <View style={styles.body}>
        <StatusMessage
          illustration={illustration}
          message={message}
          title={title}
          tone={STATUS_TEMPLATE_MESSAGE_TONE[tone]}
        />
      </View>
    </ScreenTemplate.Content>
    <ScreenTemplate.Footer>
      <View style={styles.actions}>
        <Button
          fullWidth
          onPress={primaryAction.onPress}
          variant="primary"
        >
          {primaryAction.label}
        </Button>
        {secondaryAction === undefined ? null : (
          <Button
            fullWidth
            onPress={secondaryAction.onPress}
            variant="ghost"
          >
            {secondaryAction.label}
          </Button>
        )}
      </View>
    </ScreenTemplate.Footer>
  </ScreenTemplate.Root>
)
