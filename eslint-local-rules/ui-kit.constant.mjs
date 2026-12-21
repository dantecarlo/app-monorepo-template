export const UI_KIT_PACKAGES = Object.freeze([
  // Web component kits, headless primitives and their class helpers.
  '@ark-ui/*',
  '@chakra-ui/*',
  '@emotion/*',
  '@headlessui/*',
  '@mantine/*',
  '@mui/*',
  '@radix-ui/*',
  'antd',
  'class-variance-authority',
  'clsx',
  'cmdk',
  'lucide-react',
  'react-aria',
  'react-aria-components',
  'sonner',
  'tailwind-merge',
  'tailwind-variants',
  'vaul',
  // React Native component kits and the drawing primitives the ui blocks wrap.
  '@gluestack-ui/*',
  '@rneui/*',
  '@shopify/restyle',
  '@tamagui/*',
  'expo-blur',
  'expo-linear-gradient',
  'react-native-paper',
  'react-native-svg',
  'tamagui'
])

export const APP_SOURCE_RE = /(?:^|\/)(apps\/[^/]+\/src\/.+)$/

export const TEST_PATH_RE =
  /(?:^|\/)(?:__tests__|__mocks__)\/|\.(?:test|spec)\.[cm]?[jt]sx?$|^apps\/[^/]+\/src\/test\//

export const UI_BLOCK_RE = /^apps\/[^/]+\/src\/components\/ui\//
