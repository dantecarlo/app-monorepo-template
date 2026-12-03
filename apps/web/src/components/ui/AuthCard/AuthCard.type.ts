import type { ReactNode } from 'react'

export interface IAuthCardProps {
  brandLabel: string
  children: ReactNode
  logo?: ReactNode
  subtitle?: string
  title: string
}
