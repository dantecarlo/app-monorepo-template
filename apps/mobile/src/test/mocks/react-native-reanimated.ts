// Test mock for react-native-reanimated. The real package starts its native
// worklet runtime on import, which vitest cannot load; tests only need an
// animated view that renders its children and the hooks that build a style.

import type { ReactNode } from 'react'

const passThrough = ({ children }: { children?: ReactNode }) =>
  children ?? null

export default { View: passThrough }

export const useSharedValue = <TValue>(value: TValue) => ({ value })

export const useAnimatedStyle = <TStyle>(build: () => TStyle) => build()

export const withRepeat = <TValue>(value: TValue) => value

export const withTiming = <TValue>(value: TValue) => value
