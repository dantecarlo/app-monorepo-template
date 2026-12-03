'use client'

import { useCallback } from 'react'

/**
 * The update wall's action: a web build updates by loading the page again,
 * which fetches the deployed bundle.
 */
export const useUpdateWall = () => {
  const onUpdate = useCallback(() => window.location.reload(), [])

  return { onUpdate }
}
