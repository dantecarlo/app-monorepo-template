import type { JSX } from 'react'

import { GlassCard } from '@/components/ui/GlassCard'
import { ListRow } from '@/components/ui/ListRow'
import { Text } from '@/components/ui/Text'
import { ABOUT_LINKS } from '@/screens/About/components/AboutLinks/AboutLinks.style'
import type { IAboutLinksProps } from '@/screens/About/components/AboutLinks/AboutLinks.type'

export const AboutLinks = ({
  homeLabel,
  onHome,
  title
}: IAboutLinksProps): JSX.Element => (
  <nav aria-label={title} className={ABOUT_LINKS.ROOT}>
    <Text as="h2" tone="secondary" variant="label">
      {title}
    </Text>
    <GlassCard padding="none">
      <ListRow onClick={onHome} title={homeLabel} />
    </GlassCard>
  </nav>
)
