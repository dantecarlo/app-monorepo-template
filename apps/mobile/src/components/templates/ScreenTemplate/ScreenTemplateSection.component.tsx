import { View } from 'react-native'

import { ScreenSectionStatusEnum } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { SCREEN_TEMPLATE_STYLES as styles } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type { IScreenTemplateSectionProps } from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState.component'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState.component'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.component'

const renderBody = ({ children, state }: IScreenTemplateSectionProps) => {
  switch (state.status) {
    case ScreenSectionStatusEnum.LOADING:
      return <LoadingSkeleton rounded="lg" shape="section" />
    case ScreenSectionStatusEnum.EMPTY:
      return <EmptyState message={state.message} title={state.title} />
    case ScreenSectionStatusEnum.ERROR:
      return <ErrorState code={state.code} onRetry={state.onRetry} />
    case ScreenSectionStatusEnum.READY:
      return children
  }
}

export const ScreenTemplateSection = (
  props: IScreenTemplateSectionProps
) => <View style={styles.section}>{renderBody(props)}</View>
