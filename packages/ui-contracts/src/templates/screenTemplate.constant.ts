// How ScreenTemplate's Content holds its children: a region that scrolls,
// or one that stays put (a form, a status).
export enum ScreenContentVariantEnum {
  SCROLL = 'scroll',
  STATIC = 'static'
}

// Where ScreenTemplate's Footer sits: docked under the content, above the
// keyboard on mobile, or floating over the content, which leaves room for it.
export enum ScreenFooterVariantEnum {
  DOCKED = 'docked',
  FLOATING = 'floating'
}
