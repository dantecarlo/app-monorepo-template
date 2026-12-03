import { createElement, type ReactNode } from 'react'

// The FlatList of the react-native mock: it renders its refresh control, its
// header, then each item, or its empty component when it has none.
export const FlatList = <TItem>({
  ListEmptyComponent,
  ListHeaderComponent,
  data,
  keyExtractor,
  refreshControl,
  renderItem
}: {
  ListEmptyComponent?: ReactNode
  ListHeaderComponent?: ReactNode
  data: TItem[]
  keyExtractor: (item: TItem) => string
  refreshControl?: ReactNode
  renderItem: (info: { item: TItem }) => ReactNode
}) =>
  createElement(
    'div',
    null,
    refreshControl,
    ListHeaderComponent,
    data.length === 0
      ? ListEmptyComponent
      : data.map((item) =>
          createElement(
            'div',
            { key: keyExtractor(item) },
            renderItem({ item })
          )
        )
  )
