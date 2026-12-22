import { DASHBOARD_NAV_ID } from '@/screens/ItemsDashboard/ItemsDashboard.constant'
import type { IItemViewModel } from '@/services/Items/items.type'

export const DEFAULT_ITEMS_LIMIT = 50

export const ACTIVE_STATUS = 'active' as const

export const EMPTY_ITEMS: IItemViewModel[] = []

export const DEFAULT_NAV_ID = DASHBOARD_NAV_ID.HOME
