import { LAYOUT } from '@/helpers/layout.style'

export const SCREEN_TEMPLATE = {
  CONTENT: `${LAYOUT.MAX_WIDTH} ${LAYOUT.SCREEN_PADDING} flex w-full flex-1 flex-col gap-4 py-4`,
  // A docked footer sticks to the bottom of the viewport under the content.
  FOOTER_DOCKED: 'sticky bottom-0 z-10',
  // A floating footer is in the flow after the content, so the content leaves
  // room for it by itself, and sticks above the bottom edge while the page
  // scrolls under it. Only its own child takes the pointer.
  FOOTER_FLOATING:
    'pointer-events-none sticky bottom-6 z-10 mb-6 flex justify-center',
  FOOTER_FLOATING_ITEM: 'pointer-events-auto',
  HEADER: 'sticky top-0 z-10',
  ROOT: 'flex flex-col'
} as const
