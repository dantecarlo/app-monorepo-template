import { ScreenList } from '@/components/ui/ScreenList/ScreenList.component'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateListProps } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateFooter } from '@/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { useScreenTemplateScroll } from '@/templates/ScreenTemplate/useScreenTemplateScroll.hook'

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
