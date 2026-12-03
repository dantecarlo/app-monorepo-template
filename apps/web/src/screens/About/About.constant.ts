import type { AppRouteType } from '@/lib/routing/appRouter.type'

/** The id of each section, which its heading labels it by. */
export const ABOUT_SECTION_ID = {
  APP: 'about-app',
  INSIDE: 'about-inside',
  MORE: 'about-more'
} as const

/** The id of the home link in the links section. */
export const ABOUT_HOME_LINK_ID = 'home'

/** Where the back control and the home link lead. */
export const ABOUT_HOME_PATH: AppRouteType = '/'
