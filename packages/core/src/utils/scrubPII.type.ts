export interface IScrubValueParams {
  copies: WeakMap<object, unknown>
  value: unknown
}

export interface IScrubPIIParams<T> {
  input: T
}

export interface IKeyParams {
  key: string
}
