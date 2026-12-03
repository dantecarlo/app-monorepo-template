import { screenVariants } from '@/components/ui/Screen/Screen.style'
import type { IScreenProps } from '@/components/ui/Screen/Screen.type'

export const Screen = ({
  children,
  className,
  safeArea
}: IScreenProps) => (
  <div className={screenVariants({ class: className, safeArea })}>
    {children}
  </div>
)
