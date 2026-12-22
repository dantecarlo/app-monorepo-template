// A preference cookie: one name and value, for every path, for its lifetime.
export const preferenceCookie = ({
  maxAgeSeconds,
  name,
  value
}: {
  maxAgeSeconds: number
  name: string
  value: string
}): string =>
  `${name}=${value};path=/;max-age=${maxAgeSeconds};samesite=lax`
