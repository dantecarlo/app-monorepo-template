import type { ComponentProps } from 'react'

import type { Providers } from '@/app/providers'

export type IAuthProvidersPropsType = Omit<
  ComponentProps<typeof Providers>,
  'gateway'
>
