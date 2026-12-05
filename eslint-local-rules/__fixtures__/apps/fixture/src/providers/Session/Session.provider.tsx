import { useEffect } from 'react'

interface ISessionProps {
  readonly children: React.ReactNode
}

export const SessionProvider = ({ children }: ISessionProps) => {
  useEffect(() => undefined, [])
  return children
}
