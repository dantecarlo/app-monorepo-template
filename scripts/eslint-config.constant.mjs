// The folders whose children are the workspace's packages.
export const WORKSPACE_GROUPS = Object.freeze(['apps', 'packages'])

export const MANIFEST_FILE = 'package.json'

export const APPS_GROUP = 'apps'

export const WORKSPACE_MANIFEST_DEPTH = 3

// The frameworks an app may declare, each with its own block in the config.
export const FRAMEWORK = Object.freeze({
  EXPO: 'expo',
  NEXT: 'next',
  REACT: 'react'
})

// The frameworks whose block an app alone takes: their file names belong to
// an app's router. React is every workspace's.
export const APP_ONLY_FRAMEWORKS = new Set([FRAMEWORK.EXPO, FRAMEWORK.NEXT])
