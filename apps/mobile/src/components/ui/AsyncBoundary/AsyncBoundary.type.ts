import type { DataStateType } from '@app/ui-contracts'
import type { ReactNode } from 'react'

// What a block draws in place of the project's own block for a state.
export interface IAsyncBoundaryFallbacks {
  empty?: ReactNode
  error?: ReactNode
  loading?: ReactNode
}

export interface IAsyncBoundaryProps {
  children: ReactNode
  fallbacks?: IAsyncBoundaryFallbacks
  /** The data state of the block; without it, a Suspense and error boundary. */
  state?: DataStateType
}

// What renderState draws from: the boundary's props, with a state.
export interface IRenderStateParams extends IAsyncBoundaryProps {
  state: DataStateType
}
