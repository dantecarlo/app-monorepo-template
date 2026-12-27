import { ScreenContentVariantEnum } from '@app/ui-contracts'
import { View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'
import { StatusMessage } from '@/components/ui/StatusMessage'
import * as ScreenTemplate from '@/templates/ScreenTemplate'
import { STATUS_TEMPLATE_MESSAGE_TONE } from '@/templates/StatusTemplate/StatusTemplate.constant'
import { statusTemplateStyles as styles } from '@/templates/StatusTemplate/StatusTemplate.style'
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
          variant={BUTTON_VARIANT.PRIMARY}
        >
          {primaryAction.label}
        </Button>
        {secondaryAction === undefined ? null : (
          <Button
            fullWidth
            onPress={secondaryAction.onPress}
            variant={BUTTON_VARIANT.GHOST}
          >
            {secondaryAction.label}
          </Button>
        )}
      </View>
    </ScreenTemplate.Footer>
  </ScreenTemplate.Root>
)
