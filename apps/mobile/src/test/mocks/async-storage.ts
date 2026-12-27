// Test mock for @react-native-async-storage/async-storage. The real package is
// a native module unavailable under the vitest happy-dom environment; tests
// only need an in-memory key/value surface.

import type { AsyncStorageStatic } from '@react-native-async-storage/async-storage'

const store = new Map<string, string>()

const AsyncStorageMock: Pick<
  AsyncStorageStatic,
  'clear' | 'getItem' | 'removeItem' | 'setItem'
> = {
  clear: async () => {
    store.clear()
  },
  getItem: async (key) => store.get(key) ?? null,
  removeItem: async (key) => {
    store.delete(key)
  },
  setItem: async (key, value) => {
    store.set(key, value)
  }
}

export default AsyncStorageMock
