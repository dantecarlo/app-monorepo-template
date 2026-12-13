import type {
  ICreateConsoleObservabilityParams,
  IScrubErrorParams
} from '#src/ports/observability/createConsoleObservability.type'
import type {
  IAddBreadcrumbParams,
  ICaptureErrorParams,
  ICaptureMessageParams,
  IObservabilityPort,
  ISetUserParams
} from '#src/ports/observability/IObservabilityPort.type'
import { OBSERVABILITY_LEVEL_ENUM } from '#src/ports/observability/observabilityLevel.constant'
import { hostConsole } from '#src/utils/hostConsole.helper'
import { scrubPII } from '#src/utils/scrubPII.helper'

const scrubError = ({
  error
}: IScrubErrorParams): Record<string, unknown> => {
  if (error instanceof Error) {
    return scrubPII({
      input: { message: error.message, name: error.name }
    })
  }
  return scrubPII({ input: { message: String(error) } })
}

export const createConsoleObservability = ({
  isEnabled = true
}: ICreateConsoleObservabilityParams = {}): IObservabilityPort => ({
  addBreadcrumb: ({
    category,
    data,
    level = OBSERVABILITY_LEVEL_ENUM.INFO,
    message
  }: IAddBreadcrumbParams): void => {
    if (!isEnabled) return
    const scrubbed = {
      category,
      data: data ? scrubPII({ input: data }) : undefined,
      level,
      message
    }
    hostConsole.warn('[observability] addBreadcrumb', scrubbed)
  },

  captureError: ({ context, error }: ICaptureErrorParams): void => {
    if (!isEnabled) return
    const scrubbed = {
      context: context ? scrubPII({ input: context }) : undefined,
      error: scrubError({ error })
    }
    hostConsole.error('[observability] captureError', scrubbed)
  },

  captureMessage: ({
    context,
    level = OBSERVABILITY_LEVEL_ENUM.INFO,
    message
  }: ICaptureMessageParams): void => {
    if (!isEnabled) return
    const scrubbed = {
      context: context ? scrubPII({ input: context }) : undefined,
      level,
      message
    }
    if (
      level === OBSERVABILITY_LEVEL_ENUM.ERROR ||
      level === OBSERVABILITY_LEVEL_ENUM.FATAL
    ) {
      hostConsole.error('[observability] captureMessage', scrubbed)
    } else {
      hostConsole.warn('[observability] captureMessage', scrubbed)
    }
  },

  setUser: ({ user }: ISetUserParams): void => {
    if (!isEnabled) return
    const scrubbed = user ? scrubPII({ input: user }) : null
    hostConsole.warn('[observability] setUser', scrubbed)
  }
})
