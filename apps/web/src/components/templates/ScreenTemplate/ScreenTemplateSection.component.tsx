import type { JSX } from 'react'

import { ScreenSectionStatusEnum } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { SCREEN_TEMPLATE } from '@/components/templates/ScreenTemplate/ScreenTemplate.style'
import type {
  IScreenTemplateSectionProps,
  ScreenSectionStateType
} from '@/components/templates/ScreenTemplate/ScreenTemplate.type'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState.component'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState.component'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.component'

const renderBody = ({
  children,
  state
}: IScreenTemplateSectionProps): JSX.Element => {
  const current: ScreenSectionStateType = state

  switch (current.status) {
    case ScreenSectionStatusEnum.LOADING:
      return <LoadingSkeleton rounded="lg" shape="section" />
    case ScreenSectionStatusEnum.EMPTY:
      return <EmptyState message={current.message} title={current.title} />
    case ScreenSectionStatusEnum.ERROR:
      return <ErrorState code={current.code} onRetry={current.onRetry} />
    case ScreenSectionStatusEnum.READY:
      return <>{children}</>
  }
}

export const ScreenTemplateSection = (
  props: IScreenTemplateSectionProps
): JSX.Element => (
  <section className={SCREEN_TEMPLATE.SECTION}>
    {renderBody(props)}
  </section>
)
