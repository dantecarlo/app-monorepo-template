// Test mock for NativeWind. The real package ships untransformed TS that the
// vitest transformer cannot parse; tests only need the color-scheme surface.
// Defaults to the dark scheme so theme-aware components render the dark canon.

const schemeState: { current: 'dark' | 'light' } = { current: 'dark' }

const noop = () => undefined

export const colorScheme = {
  get: () => schemeState.current,
  set: (scheme: 'dark' | 'light') => {
    schemeState.current = scheme
  },
  toggle: noop
}

export const useColorScheme = () => ({
  colorScheme: schemeState.current,
  setColorScheme: (scheme: 'dark' | 'light') => {
    schemeState.current = scheme
  },
  toggleColorScheme: noop
})

// NativeWind's web vars(): the style that declares CSS variables for every
// descendant, as a map of `--name` to value.
export const vars = (
  variables: Record<string, string | number>
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(variables).map(([key, value]) => [
      key.startsWith('--') ? key : `--${key}`,
      String(value)
    ])
  )
