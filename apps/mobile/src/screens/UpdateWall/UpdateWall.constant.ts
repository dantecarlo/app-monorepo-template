import { Platform } from 'react-native'

// The store page the update wall opens. A project sets its own app's page
// here once it is published; until then the store's front page stands in.
export const updateWallStoreUrl = Platform.select({
  android: 'https://play.google.com/store/apps',
  default: 'https://apps.apple.com'
})
