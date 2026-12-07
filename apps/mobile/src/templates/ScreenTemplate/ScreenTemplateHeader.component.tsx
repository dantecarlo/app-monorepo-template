import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'
import type { ScreenTemplateHeaderPropsType } from '@/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateScroll } from '@/templates/ScreenTemplate/useScreenTemplateScroll.hook'

export const ScreenTemplateHeader = ({
  actionLabel,
  actionName,
  backLabel,
  onAction,
  onBack,
  title
}: ScreenTemplateHeaderPropsType) => {
  const { isScrolled } = useScreenTemplateScroll()

  return (
    <ScreenHeader
      actionLabel={actionLabel}
      actionName={actionName}
      backLabel={backLabel}
      elevated={isScrolled}
      onAction={onAction}
      onBack={onBack}
      title={title}
    />
  )
}
