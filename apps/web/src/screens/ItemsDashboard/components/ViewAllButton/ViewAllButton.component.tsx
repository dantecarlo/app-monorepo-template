import { Button } from '@/components/ui/Button'
import type { IViewAllButtonProps } from '@/screens/ItemsDashboard/components/ViewAllButton/ViewAllButton.type'

export const ViewAllButton = ({ label }: IViewAllButtonProps) => (
  <Button fullWidth variant="primary">
    {label}
  </Button>
)
