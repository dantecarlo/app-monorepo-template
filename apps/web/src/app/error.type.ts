export interface IRouteErrorProps {
  error: Error & { digest?: string }
  reset: () => void
  unstable_retry: () => void
}
