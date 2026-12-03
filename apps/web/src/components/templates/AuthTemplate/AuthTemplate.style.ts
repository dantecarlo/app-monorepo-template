import { LAYOUT } from '@/helpers/layout.style'

export const AUTH_TEMPLATE = {
  BODY: 'flex flex-1 flex-col items-center justify-center py-8',
  CONTROLS: `${LAYOUT.SCREEN_PADDING} flex items-center justify-end gap-2 pt-4`,
  DIVIDER: 'my-6',
  FORM: 'flex flex-col gap-4'
} as const
