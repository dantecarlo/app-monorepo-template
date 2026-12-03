import type { ScreenTemplateHeaderPropsType } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { useScreenTemplateScroll } from '@/components/templates/ScreenTemplate/useScreenTemplateScroll.hook'
import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'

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
