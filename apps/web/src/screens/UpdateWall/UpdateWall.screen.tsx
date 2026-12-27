'use client'

import { StatusTemplateToneEnum } from '@app/ui-contracts'

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useUpdateWall } from '@/screens/UpdateWall/hooks/useUpdateWall.hook'
import { StatusTemplate } from '@/templates/StatusTemplate'

export const UpdateWallScreen = () => {
  const { t } = useAppTranslator()
  const { onUpdate } = useUpdateWall()

  return (
    <StatusTemplate
      message={t({ key: 'update.message' })}
      primaryAction={{
        label: t({ key: 'update.cta' }),
        onPress: onUpdate
      }}
      title={t({ key: 'update.title' })}
      tone={StatusTemplateToneEnum.WALL}
    />
  )
}
