import type { ITEM_STATUS } from '@/services/Items/items.constant'

// Where an item stands in its life.
export type ItemStatusType = (typeof ITEM_STATUS)[keyof typeof ITEM_STATUS]

// ---------------------------------------------------------------------------
// Raw DTO — shape as returned from the API / Supabase
// ---------------------------------------------------------------------------

export interface IItemDto {
  // ISO-8601
  author_id: string | null
  author_name: string | null
  category: string
  created_at: string
  description: string
  id: string
  status: ItemStatusType
  title: string
  // ISO-8601
  updated_at: string
}

// The unit an item's age is told in; each value is the leaf of its message
// under items.age in the catalogs ("{count}h ago").
export enum ItemAgeUnitEnum {
  DAYS = 'days',
  HOURS = 'hours',
  JUST_NOW = 'justNow',
  MINUTES = 'minutes'
}

// ---------------------------------------------------------------------------
// View model — what the UI consumes
// ---------------------------------------------------------------------------

/** How old an item is: a unit and a whole count of it, 0 for just now. */
export interface IItemAge {
  count: number
  unit: ItemAgeUnitEnum
}

export interface IItemViewModel {
  /** The item's age, which the card tells in the active language */
  age: IItemAge
  /** Initials for the avatar, e.g. "AB" */
  authorInitials: string
  /** Author display, e.g. "Alice B." — empty string if none */
  authorLabel: string
  category: string
  createdAt: Date
  description: string
  id: string
  status: ItemStatusType
  title: string
}

// ---------------------------------------------------------------------------
// Service parameters
// ---------------------------------------------------------------------------

export interface IGetItemsParams {
  limit?: number
  search?: string
}

export interface IGetItemParams {
  itemId: string
}

// ---------------------------------------------------------------------------
// In-memory source — the mock items, before their timestamps are made
// ---------------------------------------------------------------------------

/** A mock item whose timestamps are told as hours before the source loads. */
export interface IItemSeed extends Omit<
  IItemDto,
  'created_at' | 'updated_at'
> {
  createdHoursAgo: number
  updatedHoursAgo: number
}

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

export interface IItemsListKeyParams {
  limit: number
  search?: string
}

export interface IItemsDetailKeyParams {
  id: string
}
