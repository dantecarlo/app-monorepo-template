import { useCallback } from 'react'
import { Linking } from 'react-native'

import { updateWallStoreUrl } from '@/screens/UpdateWall/UpdateWall.constant'

/** The update wall's action: a native build updates from its store page. */
export const useUpdateWall = () => {
  const onUpdate = useCallback(() => {
    void Linking.openURL(updateWallStoreUrl)
  }, [])

  return { onUpdate }
}
