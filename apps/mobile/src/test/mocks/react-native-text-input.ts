import { createElement } from 'react'

import type { ITextInputProps } from '@/test/mocks/react-native.type'

// An input keeps its accessibility label, its masking, its value and its
// change handler, so a test can find it by name and read whether it is masked.
export const TextInput = ({
  accessibilityLabel,
  onChangeText,
  placeholder,
  secureTextEntry,
  value
}: ITextInputProps) =>
  createElement('input', {
    'aria-label': accessibilityLabel,
    onChange: (event: { target: { value: string } }) =>
      onChangeText?.(event.target.value),
    placeholder,
    type: secureTextEntry === true ? 'password' : 'text',
    value
  })
