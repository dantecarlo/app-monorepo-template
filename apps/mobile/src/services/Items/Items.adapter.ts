import { EMPTY_TEXT } from '@app/core'

import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import {
  HOURS_PER_DAY,
  MINUTES_PER_HOUR,
  MS_PER_MINUTE,
  UNKNOWN_AUTHOR_INITIALS
} from '@/services/Items/items.constant'
import {
  type IItemAge,
  type IItemDto,
  type IItemViewModel,
  ItemAgeUnitEnum
} from '@/services/Items/items.type'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const toInitials = ({ name }: { name: string }): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? EMPTY_TEXT)
    .join(EMPTY_TEXT)

// The age is a unit and a count, never a sentence: the card words it in the
// active language through the items.age messages.
const toItemAge = ({ isoString }: { isoString: string }): IItemAge => {
  const diffMs = Date.now() - new Date(isoString).getTime()
  const diffMins = Math.floor(diffMs / MS_PER_MINUTE)

  if (diffMins < 1) return { count: 0, unit: ItemAgeUnitEnum.JUST_NOW }
  if (diffMins < MINUTES_PER_HOUR) {
    return { count: diffMins, unit: ItemAgeUnitEnum.MINUTES }
  }

  const diffHours = Math.floor(diffMins / MINUTES_PER_HOUR)
  if (diffHours < HOURS_PER_DAY) {
    return { count: diffHours, unit: ItemAgeUnitEnum.HOURS }
  }

  return {
    count: Math.floor(diffHours / HOURS_PER_DAY),
    unit: ItemAgeUnitEnum.DAYS
  }
}

// ---------------------------------------------------------------------------
// Adapter — maps IItemDto → IItemViewModel
// ---------------------------------------------------------------------------

export const adaptItem = ({
  dto
}: IAppQueryAdapterParams<IItemDto>): IItemViewModel => ({
  age: toItemAge({ isoString: dto.created_at }),
  authorInitials: dto.author_name
    ? toInitials({ name: dto.author_name })
    : UNKNOWN_AUTHOR_INITIALS,
  authorLabel: dto.author_name ?? EMPTY_TEXT,
  category: dto.category,
  createdAt: new Date(dto.created_at),
  description: dto.description,
  id: dto.id,
  status: dto.status,
  title: dto.title
})

/** Adapts the list a query returns: the adapter useItems hands useAppQuery. */
export const adaptItems = ({
  dto
}: IAppQueryAdapterParams<IItemDto[]>): IItemViewModel[] =>
  dto.map((item) => adaptItem({ dto: item }))
