import type { JSX } from 'react'

import { screenFooterVariants } from '@/components/ui/ScreenFooter/ScreenFooter.style'
import type { IScreenFooterProps } from '@/components/ui/ScreenFooter/ScreenFooter.type'

export const ScreenFooter = ({
  children
}: IScreenFooterProps): JSX.Element => (
  <footer className={screenFooterVariants()}>{children}</footer>
)
