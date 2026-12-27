import type { ModalProps } from 'react-native'

export const MODAL_GRABBER_WIDTH = 40
export const MODAL_GRABBER_HEIGHT = 4
export const MODAL_CLOSE_ICON_SIZE = 16

// The sheet slides up from the bottom.
export const MODAL_ANIMATION =
  'slide' satisfies ModalProps['animationType']

// The glyph of the close button, whose name is its accessibility label.
export const MODAL_CLOSE_GLYPH = '✕'
