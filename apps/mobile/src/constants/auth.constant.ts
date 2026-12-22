// Where the session stands: being read, signed in or signed out.
export const AUTH_STATUS = {
  AUTHENTICATED: 'authenticated',
  LOADING: 'loading',
  UNAUTHENTICATED: 'unauthenticated'
} as const
