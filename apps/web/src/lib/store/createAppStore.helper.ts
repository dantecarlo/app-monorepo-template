import { create, type StateCreator, useStore } from 'zustand'
import { persist } from 'zustand/middleware'
import { useShallow as useShallowSelector } from 'zustand/react/shallow'

import type {
  IAppStore,
  IAppStoreSelectParams,
  ICreateAppStoreParams
} from '@/lib/store/createAppStore.type'

/**
 * A typed store, and the only file of this app that imports zustand: every
 * store under src/stores is created here, so a swap of the state library
 * rewrites this file and nothing else. A persisted store keeps the fields
 * its partialize names in local storage, under its name.
 */
export const createAppStore = <TState>({
  initializer,
  persist: persistOptions
}: ICreateAppStoreParams<TState>): IAppStore<TState> => {
  // zustand calls a state creator with set, get and the store as three
  // arguments: the initializer takes the first two as one object.
  const stateCreator: StateCreator<TState> = (...[set, get]) =>
    initializer({ get, set: ({ ...patch }) => set(patch) })

  const store = persistOptions
    ? create<TState>()(
        persist(stateCreator, {
          name: persistOptions.name,
          // zustand hands partialize the state alone: the options read it as
          // one object.
          partialize: (state) =>
            persistOptions.partialize
              ? persistOptions.partialize({ state })
              : state
        })
      )
    : create<TState>()(stateCreator)

  // zustand hands a selector the state alone: the selectors of the app read
  // it as one object.
  const useAppStore = <TSelected>({
    select
  }: IAppStoreSelectParams<TState, TSelected>): TSelected =>
    useStore(store, (state) => select({ state }))

  return Object.assign(useAppStore, {
    getInitialState: store.getInitialState,
    getState: store.getState,
    setState: store.setState,
    useShallow: <TSelected>({
      select
    }: IAppStoreSelectParams<TState, TSelected>): TSelected =>
      useStore(
        store,
        useShallowSelector((state: TState) => select({ state }))
      )
  })
}
