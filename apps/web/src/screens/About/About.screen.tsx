'use client'

import { useAbout } from '@/screens/About/hooks/useAbout.hook'
import { InfoTemplate } from '@/templates/InfoTemplate'

export const AboutScreen = () => {
  const about = useAbout()

  return (
    <InfoTemplate
      backLabel={about.backLabel}
      footer={about.footer}
      hero={about.hero}
      onBack={about.onBack}
      sections={about.sections}
      title={about.title}
    />
  )
}
