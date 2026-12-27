'use client'

import type { JSX } from 'react'

import { EMPTY_STATE_ICON_PATHS } from '@/components/ui/EmptyState/EmptyState.constant'
import { ICON_FRAME } from '@/components/ui/Icon/Icon.constant'
import {
  STATUS_ICON_SIZE,
  STATUS_ICON_STROKE_WIDTH
} from '@/components/ui/StatusMessage/StatusMessage.constant'

export const EmptyStateIcon = (): JSX.Element => (
  <svg
    aria-hidden="true"
    fill={ICON_FRAME.FILL}
    height={STATUS_ICON_SIZE}
    stroke={ICON_FRAME.COLOR}
    strokeLinecap={ICON_FRAME.LINE_CAP}
    strokeLinejoin={ICON_FRAME.LINE_JOIN}
    strokeWidth={STATUS_ICON_STROKE_WIDTH}
    viewBox={ICON_FRAME.VIEW_BOX}
    width={STATUS_ICON_SIZE}
  >
    {EMPTY_STATE_ICON_PATHS.map((path) => (
      <path d={path} key={path} />
    ))}
  </svg>
)
