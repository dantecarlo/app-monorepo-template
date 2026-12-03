import { LAYOUT } from '@/helpers/layout.style'

export const SCREEN_TEMPLATE = {
  CONTENT: `${LAYOUT.MAX_WIDTH} ${LAYOUT.SCREEN_PADDING} flex w-full flex-1 flex-col gap-4 py-4`,
  // Room under the content for a nav docked over the bottom of the screen.
  CONTENT_DOCKED: `${LAYOUT.MAX_WIDTH} ${LAYOUT.SCREEN_PADDING} flex w-full flex-1 flex-col gap-4 pb-32 pt-4`,
  FOOTER: 'sticky bottom-0 z-10',
  HEADER: 'sticky top-0 z-10',
  ROOT: 'flex flex-col',
  SECTION: 'flex flex-col gap-3'
} as const
