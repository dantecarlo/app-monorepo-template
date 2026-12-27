import {
  MOCK_HOURS_AGO,
  MS_PER_HOUR
} from '@/services/Items/items.constant'
import type { IItemDto } from '@/services/Items/items.type'

const now = new Date()
const t = ({ hoursAgo }: { hoursAgo: number }) =>
  new Date(now.getTime() - hoursAgo * MS_PER_HOUR).toISOString()

export const MOCK_ITEMS: IItemDto[] = [
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'UX',
    created_at: t({ hoursAgo: MOCK_HOURS_AGO.ONE }),
    description:
      'Streamline the first-run experience with a step-by-step wizard.',
    id: 'item_001',
    status: 'active',
    title: 'Improve onboarding flow',
    updated_at: t({ hoursAgo: MOCK_HOURS_AGO.HALF })
  },
  {
    author_id: 'usr_2',
    author_name: 'Bob Carter',
    category: 'Frontend',
    created_at: t({ hoursAgo: MOCK_HOURS_AGO.THREE }),
    description:
      'Implement a system-aware theme toggle using CSS variables.',
    id: 'item_002',
    status: 'active',
    title: 'Add dark mode support',
    updated_at: t({ hoursAgo: MOCK_HOURS_AGO.TWO })
  },
  {
    author_id: 'usr_1',
    author_name: 'Alice Brown',
    category: 'DevOps',
    created_at: t({ hoursAgo: MOCK_HOURS_AGO.EIGHT }),
    description:
      'GitHub Actions workflow for automated tests and deploys.',
    id: 'item_003',
    status: 'active',
    title: 'Set up CI/CD pipeline',
    updated_at: t({ hoursAgo: MOCK_HOURS_AGO.SIX })
  },
  {
    author_id: null,
    author_name: null,
    category: 'Architecture',
    created_at: t({ hoursAgo: MOCK_HOURS_AGO.TWO_DAYS }),
    description: 'Move from Pages Router to Next.js App Router with RSC.',
    id: 'item_004',
    status: 'archived',
    title: 'Migrate to App Router',
    updated_at: t({ hoursAgo: MOCK_HOURS_AGO.ONE_DAY })
  },
  {
    author_id: 'usr_3',
    author_name: 'Carol Davis',
    category: 'Docs',
    created_at: t({ hoursAgo: MOCK_HOURS_AGO.THREE_DAYS }),
    description: 'Document all public endpoints with OpenAPI 3.1 spec.',
    id: 'item_005',
    status: 'draft',
    title: 'Write API documentation',
    updated_at: t({ hoursAgo: MOCK_HOURS_AGO.THREE_DAYS })
  }
]
