import type { IScreenTemplateFooterProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'

export const ScreenTemplateFooter = ({
  children
}: IScreenTemplateFooterProps) => <ScreenFooter>{children}</ScreenFooter>
