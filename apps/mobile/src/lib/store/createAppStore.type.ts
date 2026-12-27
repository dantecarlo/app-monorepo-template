// Twin of apps/web/src/lib/store/createAppStore.type.ts:
// both apps share one store API, so a change to one type lands in both.

/** A change to a store: some of its fields, or a function of the state that returns them. */
export type AppStoreUpdateType<TState> =
  | Partial<TState>
  | ((state: TState) => Partial<TState>)

/** What an initializer reads and changes the state through. */
export interface IAppStoreAccess<TState> {
  get: () => TState
  /** Merges the fields into the state; read the state first with `get`. */
  set: (patch: Partial<TState>) => void
}

/** What a selector is handed: the state it reads from. */
export interface IAppStoreSelectorParams<TState> {
  state: TState
}

/** Reads a value from the state of a store. */
export type AppStoreSelectorType<TState, TSelected> = (
  params: IAppStoreSelectorParams<TState>
) => TSelected

/** The selector a hook of a store reads through. */
export interface IAppStoreSelectParams<TState, TSelected> {
  select: AppStoreSelectorType<TState, TSelected>
}

/** A store that survives a new launch of the app. */
export interface IAppStorePersistOptions<TState> {
  /** The storage key. */
  name: string
  /** The fields that survive: every field when absent. */
  partialize?: (params: IAppStoreSelectorParams<TState>) => Partial<TState>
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
  <TSelected>(params: IAppStoreSelectParams<TState, TSelected>): TSelected
  getInitialState: () => TState
  getState: () => TState
  setState: (update: AppStoreUpdateType<TState>) => void
  /**
   * A hook for an object or an array built from the state: the same
   * reference while each of its entries is unchanged, so it settles.
   */
  useShallow: <TSelected>(
    params: IAppStoreSelectParams<TState, TSelected>
  ) => TSelected
}
