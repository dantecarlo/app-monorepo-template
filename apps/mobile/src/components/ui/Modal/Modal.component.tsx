import { Modal as RNModal, Pressable, View } from 'react-native'

import {
  MODAL_ANIMATION,
  MODAL_CLOSE_GLYPH
} from '@/components/ui/Modal/Modal.constant'
import { modalStyles } from '@/components/ui/Modal/Modal.style'
import type { IModalProps } from '@/components/ui/Modal/Modal.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const Modal = ({
  children,
  isOpen,
  onClose,
  title
}: IModalProps) => {
  const styles = useThemedStyles({ styles: modalStyles })

  const { t } = useAppTranslator()

  return (
    <RNModal
      animationType={MODAL_ANIMATION}
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={isOpen}
    >
      <View style={styles.viewport}>
        <Pressable onPress={onClose} style={styles.scrim} />
        <Pressable onPress={() => undefined} style={styles.panel}>
          <View style={styles.grabber} />
          <View style={styles.header}>
            {title !== undefined && (
              <Text style={styles.title}>{title}</Text>
            )}
            <Pressable
              accessibilityLabel={t({ key: 'components.modal.close' })}
              accessibilityRole="button"
              onPress={onClose}
              style={styles.closePressable}
            >
              <Text style={styles.closeGlyph}>{MODAL_CLOSE_GLYPH}</Text>
            </Pressable>
          </View>
          {children}
        </Pressable>
      </View>
    </RNModal>
  )
}
