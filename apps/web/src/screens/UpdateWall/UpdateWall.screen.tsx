'use client'

import { StatusTemplateToneEnum } from '@app/ui-contracts'

import { StatusTemplate } from '@/components/templates/StatusTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useUpdateWall } from '@/screens/UpdateWall/hooks/useUpdateWall.hook'

export const UpdateWallScreen = () => {
  const { t } = useAppTranslator()
  const { onUpdate } = useUpdateWall()

  return (
    <StatusTemplate
      message={t('update.message')}
      primaryAction={{ label: t('update.cta'), onPress: onUpdate }}
      title={t('update.title')}
      tone={StatusTemplateToneEnum.WALL}
    />
  )
}
