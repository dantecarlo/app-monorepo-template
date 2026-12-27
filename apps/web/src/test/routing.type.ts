import type { IAppRouter } from '@/lib/routing'

export interface ICreateRoutingDoubleParams {
  /** The spies a test asserts on; every method left out is a fresh spy. */
  router?: Partial<IAppRouter>
}
