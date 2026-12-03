import type { JSX } from 'react'

import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { ScreenTemplateListPropsType } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { ScreenList } from '@/components/ui/ScreenList/ScreenList.component'

/** The content of a screen that is one list: its header stays whatever the data state. */
export const ScreenTemplateList = <TItem,>({
  header,
  items,
  keyOf,
  renderItem,
  state
}: ScreenTemplateListPropsType<TItem>): JSX.Element => (
  <main className={SCREEN_TEMPLATE.CONTENT}>
    <ScreenList
      header={header}
      items={items}
      keyOf={keyOf}
      renderItem={renderItem}
      state={state}
    />
  </main>
)
