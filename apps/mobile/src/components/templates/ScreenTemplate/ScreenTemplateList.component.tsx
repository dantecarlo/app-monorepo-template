import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateListProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateFooter } from '@/components/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { useScreenTemplateScroll } from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'
import { ScreenList } from '@/components/ui/ScreenList/ScreenList.component'

/** The content of a screen that is one list: its header stays whatever the data state. */
export const ScreenTemplateList = <TItem,>({
  header,
  items,
  keyOf,
  onRefresh,
  renderItem,
  state
}: IScreenTemplateListProps<TItem>) => {
  const { setIsScrolled } = useScreenTemplateScroll()
  const { hasFloatingFooter } = useScreenTemplateFooter()

  return (
    <ScreenList
      contentStyle={[
        styles.content,
        hasFloatingFooter ? styles.contentClearance : undefined
      ]}
      header={header}
      items={items}
      keyOf={keyOf}
      onRefresh={onRefresh}
      onScrolledChange={setIsScrolled}
      renderItem={renderItem}
      state={state}
    />
  )
}
