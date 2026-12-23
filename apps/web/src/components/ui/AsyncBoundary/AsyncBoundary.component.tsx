'use client'

import { DataStatusEnum } from '@app/ui-contracts'
import type { JSX, ReactNode } from 'react'
import { Suspense } from 'react'
import { ErrorBoundary } from 'react-error-boundary'

import type {
  IAsyncBoundaryProps,
  IRenderStateParams
} from '@/components/ui/AsyncBoundary/AsyncBoundary.type'
import { Button } from '@/components/ui/Button/Button.component'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState.component'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState.component'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.component'
import {
  LOADING_SKELETON_ROUNDED,
  LOADING_SKELETON_SHAPE
} from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'

const projectLoading = (): JSX.Element => (
  <LoadingSkeleton
    rounded={LOADING_SKELETON_ROUNDED.LG}
    shape={LOADING_SKELETON_SHAPE.SECTION}
  />
)

// The children while the data is ready or refreshing; otherwise the block's
// own fallback for the state, or the project's.
const renderState = ({
  children,
  fallbacks,
  state
}: IRenderStateParams): ReactNode => {
  switch (state.status) {
    case DataStatusEnum.LOADING:
      return fallbacks?.loading ?? projectLoading()
    case DataStatusEnum.EMPTY:
      return (
        fallbacks?.empty ?? (
          <EmptyState
            cta={
              state.cta === undefined ? undefined : (
                <Button
                  onClick={state.cta.onPress}
                  variant={BUTTON_VARIANT.PRIMARY}
                >
                  {state.cta.label}
                </Button>
              )
            }
            message={state.message}
            title={state.title}
          />
        )
      )
    case DataStatusEnum.ERROR:
      return (
        fallbacks?.error ?? (
          <ErrorState
            code={state.code}
            message={state.message}
            onRetry={state.onRetry}
            title={state.title}
          />
        )
      )
    case DataStatusEnum.READY:
    case DataStatusEnum.REFRESHING:
      return children
  }
}

// The one renderer of a data state (decision 0004). With a `state`, it draws
// that state; without one, it is a Suspense and error boundary for data that
// streams in. Either way an error thrown while rendering shows ErrorState.
export const AsyncBoundary = ({
  children,
  fallbacks,
  state
}: IAsyncBoundaryProps): JSX.Element => (
  <ErrorBoundary
    fallbackRender={({ resetErrorBoundary }) =>
      fallbacks?.error ?? (
        <ErrorState resetErrorBoundary={resetErrorBoundary} />
      )
    }
  >
    <Suspense fallback={fallbacks?.loading ?? projectLoading()}>
      {state === undefined
        ? children
        : renderState({ children, fallbacks, state })}
    </Suspense>
  </ErrorBoundary>
)
