// Twin of apps/web/src/lib/store/createAppStore.type.ts:
// both apps share one store API, so a change to one type lands in both.

/** The state a selector, a partialize or an update reads, as one object. */
export interface IAppStoreStateParams<TState> {
  state: TState
}

/** The state of the counter store the createAppStore test builds. */
export interface ICounterState {
  count: number
  double: () => void
  increment: () => void
  label: string
  step: number
}

/** What a store hook is handed: the selector that reads its value. */
export interface IAppStoreSelectParams<TState, TSelected> {
  select: ({ state }: IAppStoreStateParams<TState>) => TSelected
}

/** A change to a store: some of its fields, read from get() when they depend on the state. */
export type AppStoreUpdateType<TState> = Partial<TState>

/** What an initializer reads and changes the state through. */
export interface IAppStoreAccess<TState> {
  get: () => TState
  set: (update: AppStoreUpdateType<TState>) => void
}

/** A store that survives a new launch of the app. */
export interface IAppStorePersistOptions<TState> {
  /** The storage key. */
  name: string
  /** The fields that survive: every field when absent. */
  partialize?: ({ state }: IAppStoreStateParams<TState>) => Partial<TState>
}

export interface ICreateAppStoreParams<TState> {
  /** The initial state, actions included, built over get and set. */
  initializer: (access: IAppStoreAccess<TState>) => TState
  persist?: IAppStorePersistOptions<TState>
}

/**
 * A store: a hook that returns the value its selector reads, and renders
 * again when that value changes.
 */
export interface IAppStore<TState> {
  <TSelected>({
    select
  }: IAppStoreSelectParams<TState, TSelected>): TSelected
  getInitialState: () => TState
  getState: () => TState
  setState: (update: AppStoreUpdateType<TState>) => void
  /**
   * A hook for an object or an array built from the state: the same
   * reference while each of its entries is unchanged, so it settles.
   */
  useShallow: <TSelected>({
    select
  }: IAppStoreSelectParams<TState, TSelected>) => TSelected
}
