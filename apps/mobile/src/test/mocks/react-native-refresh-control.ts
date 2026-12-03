import { createElement } from 'react'

import { REFRESH_CONTROL_LABEL } from '@/test/mocks/react-native.constant'

// The RefreshControl of the react-native mock: a pull-to-refresh is a button a
// test presses in place of the pull.
export const RefreshControl = ({
  onRefresh,
  refreshing
}: {
  onRefresh?: () => void
  refreshing?: boolean
}) =>
  createElement('button', {
    'aria-busy': refreshing === true,
    'aria-label': REFRESH_CONTROL_LABEL,
    onClick: onRefresh
  })
