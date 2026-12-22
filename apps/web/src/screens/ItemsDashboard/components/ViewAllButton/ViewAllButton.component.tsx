import { Button } from '@/components/ui/Button'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'
import type { IViewAllButtonProps } from '@/screens/ItemsDashboard/components/ViewAllButton/ViewAllButton.type'

export const ViewAllButton = ({ label }: IViewAllButtonProps) => (
  <Button fullWidth variant={BUTTON_VARIANT.PRIMARY}>
    {label}
  </Button>
)
