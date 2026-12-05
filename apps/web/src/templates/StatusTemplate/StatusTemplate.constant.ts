import { StatusTemplateToneEnum } from '@app/ui-contracts'

import type { StatusMessageToneType } from '@/components/ui/StatusMessage/StatusMessage.constant'

// The tone of the status message each tone of the template renders.
export const STATUS_TEMPLATE_MESSAGE_TONE = {
  [StatusTemplateToneEnum.INFO]: 'info',
  [StatusTemplateToneEnum.SUCCESS]: 'success',
  [StatusTemplateToneEnum.WALL]: 'wall'
} as const satisfies Record<StatusTemplateToneEnum, StatusMessageToneType>
