import { Suspense } from 'react'

import { ItemsDashboardScreen } from '@/screens/ItemsDashboard'
import { ItemsSummary } from '@/screens/ItemsDashboard/components/ItemsSummary'
// From its own file, not the Items barrel: the client hooks import the barrel,
// and this server-only 'use cache' read stays out of their module graph.
import { getItemsSummary } from '@/services/Items/itemsSummary.service'

const HomePage = () => (
  <ItemsDashboardScreen
    summary={
      <Suspense>
        <ItemsSummary summary={getItemsSummary()} />
      </Suspense>
    }
  />
)

export default HomePage
