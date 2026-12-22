export const SKELETON_ROW_COUNT = 3

// The placeholders of a loading row: the avatar, the two lines and the trailing
// value.
export const SKELETON_ROW_SIZE = {
  AVATAR: 36,
  SUBTITLE: { HEIGHT: 12, WIDTH: 96 },
  TITLE: { HEIGHT: 14, WIDTH: 160 },
  VALUE: { HEIGHT: 16, WIDTH: 48 }
} as const

export const ITEMS_LIST_CARD = {
  COUNT_LABEL: 'font-body text-caption text-text-tertiary',
  HEADER: 'flex items-center justify-between',
  LIST_BODY: 'px-5 pb-2',
  SKELETON_LINES: 'flex-1 space-y-2',
  SKELETON_ROW:
    'flex items-center gap-3 py-3 border-t border-divider first:border-t-0',
  TOP: 'flex flex-col gap-3 p-5'
} as const
