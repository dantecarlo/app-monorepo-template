import { Suspense } from 'react'

import { ItemsDashboardScreen } from '@/screens/ItemsDashboard'
import { ItemsSummary } from '@/screens/ItemsDashboard/components/ItemsSummary'
import { loadItemsSummary } from '@/screens/ItemsDashboard/components/ItemsSummary/loadItemsSummary.service'

const HomePage = () => (
  <ItemsDashboardScreen
    summary={
      <Suspense>
        <ItemsSummary summary={loadItemsSummary()} />
      </Suspense>
    }
  />
)

export default HomePage
