import { APP_NAME } from '@app/i18n'
import type { Viewport } from 'next'

// The origin Open Graph and Twitter URLs resolve against outside a deployment,
// which points it at its own URL.
export const LOCAL_SITE_URL = 'http://localhost:3000'

// A page's title, followed by the app's name.
export const TITLE_TEMPLATE = `%s · ${APP_NAME}`

// The UA draws form controls and scrollbars for either theme.
export const COLOR_SCHEME = 'dark light' satisfies Viewport['colorScheme']
